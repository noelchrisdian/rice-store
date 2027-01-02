import { describe, expect, it, vi } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { Checkout } from './support.ts'
import {
  CreateAddress,
  CreateCart,
  CreateInventory,
  CreateProduct,
  CreateUser
} from '../support/data.ts'
import { ErrorLogModel as ErrorLogs } from '../../src/shared/service/error_log.service.ts'
import { events } from '../support/events.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans, MidtransFailure } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { Request } from '../support/request.ts'

describe('the payment request to Midtrans', () => {
  it('has the order ID, an amount equal to the lines with the shipping fee, and the customer', async () => {
    const user = await CreateUser({ name: 'Budi', email: 'budi@example.com' })
    const first = await CreateProduct({ name: 'A'.repeat(51), price: 50_000 })
    const second = await CreateProduct({ name: 'B'.repeat(50), price: 72_500, weightPerUnit: 10 })
    await CreateInventory(first)
    await CreateInventory(second)
    await CreateCart(user, [
      { product: first, quantity: 2 },
      { product: second, quantity: 3 }
    ])

    const address = await CreateAddress(user, {
      recipientName: 'Siti',
      phoneNumber: '+6289876543210',
      fullAddress: 'Jalan Penerima 2'
    })

    const { body } = await Request('POST', '/customers/orders', {
      user,
      body: { address: String(address._id), paymentMethod: 'qris', total: 322_500 }
    })

    expect(midtrans.create).toHaveBeenCalledOnce()
    const [parameter] = midtrans.create.mock.calls[0]!
    expect(parameter.transaction_details).toEqual({
      order_id: body.data.orderID,
      gross_amount: 322_500
    })
    expect(
      parameter.item_details.map(({ id, name, quantity, price }: Record<string, unknown>) => ({
        id: String(id),
        name,
        quantity,
        price
      }))
    ).toEqual([
      { id: `${first._id}-5`, name: `${'A'.repeat(45)} 5 kg`, quantity: 2, price: 50_000 },
      { id: `${second._id}-10`, name: `${'B'.repeat(44)} 10 kg`, quantity: 3, price: 72_500 },
      { id: 'shipping', name: 'Ongkos kirim', quantity: 1, price: 5_000 }
    ])
    const account = { first_name: 'Budi', email: 'budi@example.com', phone: user.phoneNumber }
    expect(parameter.customer_details).toEqual({
      ...account,
      billing_address: { ...account, address: 'Jalan Penerima 2' },
      shipping_address: {
        first_name: 'Siti',
        phone: '+6289876543210',
        email: 'budi@example.com',
        address: 'Jalan Penerima 2'
      }
    })
  })

  it.each([
    ['qris', 'other_qris'],
    ['gopay', 'gopay'],
    ['shopeepay', 'shopeepay'],
    ['bca', 'bca_va'],
    ['bri', 'bri_va'],
    ['bni', 'bni_va'],
    ['mandiri', 'echannel']
  ])('has only the method that the buyer chose: %s', async (paymentMethod, code) => {
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])

    const { status, body } = await Checkout(user, { paymentMethod })

    expect(status).toBe(201)
    const result = `http://client.test/pesanan/konfirmasi?order_id=${body.data.orderID}`
    const [parameter] = midtrans.create.mock.calls[0]!
    expect(parameter.enabled_payments).toEqual([code])
    expect(parameter.gopay).toEqual(
      paymentMethod === 'gopay' ? { enable_callback: true, callback_url: result } : undefined
    )
    expect(parameter.shopeepay).toEqual(
      paymentMethod === 'shopeepay' ? { callback_url: result } : undefined
    )
    expect((await Orders.findOne().lean())!.payment!.method).toBe(paymentMethod)
  })

  it('links to the payment result page of the client', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])

    const { body } = await Checkout(user)

    const result = `http://client.test/pesanan/konfirmasi?order_id=${body.data.orderID}`
    const [parameter] = midtrans.create.mock.calls[0]!
    expect(parameter.callbacks.finish).toBe(result)
  })

  it('stays within the limits of Midtrans: names of 30 characters, no product link', async () => {
    const user = await CreateUser({ name: 'A'.repeat(31) })
    const product = await CreateProduct()
    await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])
    const address = await CreateAddress(user, { recipientName: 'B'.repeat(31) })

    const body = {
      address: String(address._id),
      paymentMethod: 'bca',
      total: product.sizes[0]!.price + 5_000
    }
    expect((await Request('POST', '/customers/orders', { user, body })).status).toBe(201)

    const [{ customer_details, item_details }] = midtrans.create.mock.calls[0]!
    expect(customer_details.first_name).toBe('A'.repeat(30))
    expect(customer_details.billing_address.first_name).toBe('A'.repeat(30))
    expect(customer_details.shipping_address.first_name).toBe('B'.repeat(30))
    expect(item_details[0]).not.toHaveProperty('url')
  })

  it('closes the payment page after 24 hours, with a start time in WIB', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T18:30:15Z') })
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])

    await Checkout(user)

    expect(midtrans.create.mock.calls[0]![0]).toMatchObject({
      expiry: { start_time: '2026-03-11 01:30:15 +0700', unit: 'minutes', duration: 1440 },
      page_expiry: { unit: 'minutes', duration: 1440 }
    })
  })
})

describe('a failed payment request', () => {
  it.each([
    ['rejects the request', MidtransFailure(400, 'Bad request')],
    ['does not answer', new Error('timeout of 10000ms exceeded')]
  ])('cancels the order and restores stock and cart when Midtrans %s', async (_name, error) => {
    const user = await CreateUser()
    const first = await CreateProduct({ weightPerUnit: 5 })
    const second = await CreateProduct({ weightPerUnit: 5 })
    const depleted = await CreateInventory(first, { quantity: 10 })
    const partial = await CreateInventory(second, { quantity: 50 })
    await CreateCart(user, [
      { product: first, quantity: 2 },
      { product: second, quantity: 3 }
    ])
    midtrans.create.mockRejectedValue(error)

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe('Pembayaran gagal diproses. Silakan coba lagi')
    expect(await Inventories.findById(depleted._id).lean()).toMatchObject({
      remaining: 10,
      status: 'available'
    })
    expect((await Inventories.findById(partial._id))!.remaining).toBe(50)
    expect((await Carts.findOne().lean())!.products).toMatchObject([
      { product: first._id, quantity: 2 },
      { product: second._id, quantity: 3 }
    ])
    const orders = await Orders.find().lean()
    expect(orders).toMatchObject([
      { reservedStocks: [], payment: { status: 'cancel' }, shipping: { status: 'cancelled' } }
    ])
    expect(events).toEqual([])
    expect(body).not.toHaveProperty('errorID')
    await vi.waitFor(async () =>
      expect(await ErrorLogs.find({ reference: String(orders[0]!._id) }).lean()).toMatchObject([
        { source: 'PAYMENT CREATION', message: error.message }
      ])
    )
  })

  it('logs an undo that fails, and keeps the reply about the payment', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])
    midtrans.create.mockImplementation(async () => {
      vi.spyOn(Orders, 'findById').mockImplementationOnce(() => {
        throw new Error('undo failed')
      })
      throw new Error('timeout')
    })

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe('Pembayaran gagal diproses. Silakan coba lagi')
    const order = await Orders.findOne().orFail()
    await vi.waitFor(async () =>
      expect(await ErrorLogs.distinct('source', { reference: String(order._id) })).toEqual([
        'ORDER UNDO',
        'PAYMENT CREATION'
      ])
    )
  })

  it('logs a payment page that cannot be closed after the customer cancelled', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])
    midtrans.create.mockImplementation(async ({ transaction_details }) => {
      const path = `/customers/orders/${transaction_details.order_id}/cancel-order`
      await Request('POST', path, { user })
      return { token: 'late-token', redirect_url: 'http://snap.test/late' }
    })
    midtrans.cancelSnap.mockRejectedValue(new Error('fetch failed'))

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe('Pesanan sudah tidak menunggu pembayaran')
    const order = await Orders.findOne().orFail()
    await vi.waitFor(async () =>
      expect(await ErrorLogs.find({ reference: String(order._id) }).lean()).toMatchObject([
        { source: 'SNAP CANCEL', message: expect.stringContaining('fetch failed') }
      ])
    )
  })

  it('adds the items to what the customer put in the cart meanwhile', async () => {
    const user = await CreateUser()
    const ordered = await CreateProduct()
    const added = await CreateProduct()
    await CreateInventory(ordered)
    await CreateInventory(added)
    await CreateCart(user, [{ product: ordered, quantity: 2 }])
    let cartStatus = 0
    midtrans.create.mockImplementation(async () => {
      const products = [
        { product: String(added._id), weightPerUnit: 5, quantity: 4 },
        { product: String(ordered._id), weightPerUnit: 5, quantity: 1 }
      ]
      cartStatus = (await Request('POST', '/customers/cart', { user, body: { products } })).status
      throw new Error('timeout')
    })

    const { status } = await Checkout(user)

    expect([cartStatus, status]).toEqual([200, 400])
    expect((await Carts.findOne().lean())!.products).toMatchObject([
      { product: added._id, quantity: 4 },
      { product: ordered._id, quantity: 3 }
    ])
  })

  it('closes the new payment page when the customer cancelled the order meanwhile', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const inventory = await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])
    midtrans.create.mockImplementation(async ({ transaction_details }) => {
      const path = `/customers/orders/${transaction_details.order_id}/cancel-order`
      await Request('POST', path, { user })
      return { token: 'late-token', redirect_url: 'http://snap.test/late' }
    })

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe('Pesanan sudah tidak menunggu pembayaran')
    expect(midtrans.cancelSnap).toHaveBeenCalledExactlyOnceWith('late-token')
    expect((await Orders.findOne())!.payment!.status).toBe('cancel')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(events.map(({ data }) => data.type)).toEqual(['CANCELLED'])
  })
})
