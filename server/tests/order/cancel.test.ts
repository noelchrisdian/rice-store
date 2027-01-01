import { Types } from 'mongoose'
import { describe, expect, it } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import {
  CreateCart,
  CreateInventory,
  CreateOrder,
  CreateProduct,
  CreateUser
} from '../support/data.ts'
import { CreateReservedOrder, Notify } from './support.ts'
import { events } from '../support/events.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans, MidtransFailure } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { Request } from '../support/request.ts'

const ONLY_UNPAID = 'Hanya pesanan yang belum dibayar yang dapat dibatalkan'
const ON_PROGRESS = { status: 406, body: { error_messages: ['Transaction is on progress'] } }

describe('POST /customers/orders/:id/cancel-order', () => {
  it('closes the payment page and returns the stock to each batch', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const depleted = await CreateInventory(product, { quantity: 12, remaining: 0 })
    const partial = await CreateInventory(product, { quantity: 10, remaining: 2 })
    const order = await CreateOrder(user, product, {
      reservedStocks: [
        { inventory: depleted._id, quantity: 12 },
        { inventory: partial._id, quantity: 8 }
      ]
    })
    const path = `/customers/orders/${order._id}/cancel-order`

    const { status, body } = await Request('POST', path, { user })

    expect(status).toBe(200)
    expect(body.message).toBe('Order has been cancelled')
    expect(body.data.payment.status).toBe('cancel')
    expect(await Orders.findById(order._id).lean()).toMatchObject({
      reservedStocks: [],
      payment: { status: 'cancel' },
      shipping: { status: 'cancelled' }
    })
    expect(await Inventories.findById(depleted._id).lean()).toMatchObject({
      remaining: 12,
      status: 'available'
    })
    expect((await Inventories.findById(partial._id))!.remaining).toBe(10)
    expect(midtrans.cancelSnap).toHaveBeenCalledExactlyOnceWith(`snap-${order._id}`)
    expect(events).toEqual([
      {
        room: 'admin',
        name: 'orders:event',
        data: { orderID: String(order._id), type: 'CANCELLED' }
      }
    ])
  })

  it('puts the rice back into the cart, next to what is already there', async () => {
    const { user, product, order } = await CreateReservedOrder()
    const other = await CreateProduct()
    await CreateCart(user, [
      { product: other, quantity: 1 },
      { product, quantity: 2 }
    ])

    const { status } = await Request('POST', `/customers/orders/${order._id}/cancel-order`, {
      user
    })

    expect(status).toBe(200)
    expect((await Carts.findOne().lean())!.products).toMatchObject([
      { product: other._id, quantity: 1 },
      { product: product._id, quantity: 3 }
    ])
  })

  it('rejects an unknown order', async () => {
    const path = `/customers/orders/${new Types.ObjectId()}/cancel-order`

    const { status, body } = await Request('POST', path, { user: await CreateUser() })

    expect(status).toBe(404)
    expect(body.message).toBe('ORDER NOT FOUND')
  })

  it('rejects the order of another customer', async () => {
    const { order, inventory } = await CreateReservedOrder()
    const path = `/customers/orders/${order._id}/cancel-order`

    const { status, body } = await Request('POST', path, { user: await CreateUser() })

    expect(status).toBe(403)
    expect(body.message).toBe('USER NOT AUTHORIZED')
    expect(midtrans.cancelSnap).not.toHaveBeenCalled()
    expect((await Orders.findById(order._id))!.payment!.status).toBe('pending')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
  })

  it.each([
    ['settlement', 'processing'],
    ['capture', 'shipped'],
    ['cancel', 'cancelled'],
    ['expire', 'cancelled'],
    ['deny', 'cancelled']
  ])('rejects an order with payment status %s', async (payment, shipping) => {
    const { user, order, inventory } = await CreateReservedOrder({
      payment: { status: payment },
      shipping: { status: shipping }
    })
    const path = `/customers/orders/${order._id}/cancel-order`

    const { status, body } = await Request('POST', path, { user })

    expect(status).toBe(400)
    expect(body.message).toBe(ONLY_UNPAID)
    expect(midtrans.cancelSnap).not.toHaveBeenCalled()
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
  })
})

describe('what Midtrans has for a cancelled order', () => {
  it.each<[string, () => void]>([
    [
      'the payment page is already canceled',
      () =>
        midtrans.cancelSnap.mockResolvedValue({
          status: 406,
          body: { error_messages: ['Already canceled'] }
        })
    ],
    [
      'the payment page is not found',
      () =>
        midtrans.cancelSnap.mockResolvedValue({
          status: 404,
          body: { error_messages: ['Transaction not found'] }
        })
    ],
    [
      'the transaction status is the text "404"',
      () => midtrans.status.mockRejectedValue(MidtransFailure('404' as never, 'Not found'))
    ],
    [
      'the transaction is cancelled',
      () => midtrans.status.mockResolvedValue({ transaction_status: 'cancel' })
    ],
    [
      'the transaction is denied',
      () => midtrans.status.mockResolvedValue({ transaction_status: 'deny' })
    ],
    [
      'the transaction is expired',
      () => midtrans.status.mockResolvedValue({ transaction_status: 'expire' })
    ],
    [
      'the transaction failed',
      () => midtrans.status.mockResolvedValue({ transaction_status: 'failure' })
    ]
  ])('allows the cancellation: %s', async (_name, answer) => {
    const { user, order, inventory } = await CreateReservedOrder()
    answer()

    const path = `/customers/orders/${order._id}/cancel-order`
    expect((await Request('POST', path, { user })).status).toBe(200)

    expect(midtrans.cancel).not.toHaveBeenCalled()
    expect((await Orders.findById(order._id))!.payment!.status).toBe('cancel')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
  })

  it('cancels a payment that is on progress at Midtrans too', async () => {
    const { user, order } = await CreateReservedOrder()
    midtrans.cancelSnap.mockResolvedValue(ON_PROGRESS)
    midtrans.status.mockResolvedValue({ transaction_status: 'pending' })

    const path = `/customers/orders/${order._id}/cancel-order`
    expect((await Request('POST', path, { user })).status).toBe(200)

    expect(midtrans.cancel).toHaveBeenCalledExactlyOnceWith(String(order._id))
    expect((await Orders.findById(order._id))!.payment!.status).toBe('cancel')
  })

  it.each(['settlement', 'capture'])(
    'keeps the order and tells the customer when it is paid: %s',
    async (state) => {
      const { user, order, inventory } = await CreateReservedOrder()
      midtrans.status.mockResolvedValue({
        order_id: String(order._id),
        transaction_id: 'transaction-1',
        transaction_status: state,
        fraud_status: 'accept'
      })
      const path = `/customers/orders/${order._id}/cancel-order`

      const { status, body } = await Request('POST', path, { user })

      expect(status).toBe(400)
      expect(body.message).toBe('Pesanan sudah dibayar')
      expect(await Orders.findById(order._id).lean()).toMatchObject({
        payment: { status: state, midtransTransactionID: 'transaction-1' },
        shipping: { status: 'processing' }
      })
      expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
      expect(events.map(({ data }) => data.type)).toEqual(['PAID'])
    }
  )

  it.each<[string, () => void]>([
    [
      'the payment page gives an error without a message',
      () => midtrans.cancelSnap.mockResolvedValue({ status: 500, body: {} })
    ],
    [
      'the payment page gives an unknown message',
      () =>
        midtrans.cancelSnap.mockResolvedValue({
          status: 401,
          body: { error_messages: ['Access denied'] }
        })
    ],
    [
      'the payment page does not answer',
      () => midtrans.cancelSnap.mockRejectedValue(new Error('fetch failed'))
    ],
    [
      'a payment is on progress, but there is no transaction',
      () => midtrans.cancelSnap.mockResolvedValue(ON_PROGRESS)
    ],
    [
      'the status check gives 500',
      () => midtrans.status.mockRejectedValue(MidtransFailure(500, 'Server error'))
    ],
    [
      'the status check does not answer',
      () => midtrans.status.mockRejectedValue(new Error('timeout'))
    ],
    [
      'a capture is under challenge',
      () =>
        midtrans.status.mockResolvedValue({
          transaction_status: 'capture',
          fraud_status: 'challenge'
        })
    ],
    [
      'the cancel call fails',
      () => {
        midtrans.status.mockResolvedValue({ transaction_status: 'pending' })
        midtrans.cancel.mockRejectedValue(MidtransFailure(412, 'Cannot be modified'))
      }
    ]
  ])('gives 502 and changes nothing when %s', async (_name, fail) => {
    const { user, order, inventory } = await CreateReservedOrder()
    fail()
    const path = `/customers/orders/${order._id}/cancel-order`

    const { status, body } = await Request('POST', path, { user })

    expect(status).toBe(502)
    expect(body.message).toBe('Status pembayaran belum dapat dipastikan. Silakan coba lagi nanti')
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(events).toEqual([])
  })
})

describe('simultaneous changes of the same order', () => {
  it('succeeds when the webhook closes the order first, and fills the cart once', async () => {
    const { user, product, order, inventory } = await CreateReservedOrder()
    midtrans.status.mockResolvedValue({ transaction_status: 'pending' })
    midtrans.cancel.mockImplementation(async () => {
      await Notify(order, 'cancel')
      return { transaction_status: 'cancel' }
    })
    const path = `/customers/orders/${order._id}/cancel-order`

    const { status, body } = await Request('POST', path, { user })

    expect(status).toBe(200)
    expect(body.data.payment).toMatchObject({
      status: 'cancel',
      midtransTransactionID: 'transaction-1'
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect((await Carts.findOne().lean())!.products).toMatchObject([
      { product: product._id, quantity: 1 }
    ])
    expect(events.map(({ data }) => data.type)).toEqual(['CANCELLED'])
  })

  it('keeps a payment that arrives during the cancellation', async () => {
    const { user, order, inventory } = await CreateReservedOrder()
    midtrans.status.mockResolvedValue({ transaction_status: 'pending' })
    midtrans.cancel.mockImplementation(async () => {
      await Notify(order, 'settlement')
      return { transaction_status: 'cancel' }
    })
    const path = `/customers/orders/${order._id}/cancel-order`

    const { status, body } = await Request('POST', path, { user })

    expect(status).toBe(400)
    expect(body.message).toBe(ONLY_UNPAID)
    expect(await Orders.findById(order._id).lean()).toMatchObject({
      payment: { status: 'settlement' },
      shipping: { status: 'processing' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(events.map(({ data }) => data.type)).toEqual(['PAID'])
  })

  it('restores the stock and the cart once when the customer cancels twice', async () => {
    const { user, order, inventory } = await CreateReservedOrder()
    const path = `/customers/orders/${order._id}/cancel-order`
    const { promise, resolve } = Promise.withResolvers<void>()
    midtrans.cancelSnap.mockImplementation(async () => {
      if (midtrans.cancelSnap.mock.calls.length === 2) resolve()
      await promise
      return { status: 200, body: {} }
    })

    const replies = await Promise.all([
      Request('POST', path, { user }),
      Request('POST', path, { user })
    ])

    expect(replies.map(({ status }) => status)).toEqual([200, 200])
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect((await Carts.findOne().lean())!.products).toMatchObject([{ quantity: 1 }])
    expect(events).toHaveLength(1)
  })
})
