import type { ClientSession } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { ActivityModel as Activities } from '../../src/api/activity/activity.model.ts'
import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { Checkout, CreateReservedOrder } from './support.ts'
import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { events } from '../support/events.ts'
import { ExpireOrdersHelper } from '../../src/api/order/order.helper.ts'
import { Form, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'

const UNFINISHED = 'Selesaikan pesanan COD Anda sebelumnya dulu, atau pilih metode pembayaran lain'
const ONLY_NOT_SHIPPED = 'Hanya pesanan COD yang belum dikirim yang dapat dibatalkan'
const ONLY_UNFINISHED = 'ONLY UNFINISHED COD ORDERS CAN BE CANCELLED'
const SHIPPING = {
  deliveryMethod: 'self-delivery',
  fee: '0',
  shippedAt: '2026-03-10T05:00:00.000Z'
}
const COURIER = {
  ...SHIPPING,
  deliveryMethod: 'courier',
  courier: 'JNE',
  trackingNumber: 'JNE-12345'
}

const CreateCodOrder = async (shipping = 'processing', payment: Record<string, unknown> = {}) =>
  await CreateReservedOrder({
    payment: {
      method: 'cod',
      expiryTime: undefined,
      midtransOrderID: undefined,
      midtransTransactionID: undefined,
      ...payment
    },
    shipping: { status: shipping, fee: 5_000, shippedAt: new Date('2026-03-10') }
  })

const CreateShopper = async () => {
  const user = await CreateUser()
  const product = await CreateProduct({ weightPerUnit: 5, price: 50_000 })
  const inventory = await CreateInventory(product)
  await CreateCart(user, [{ product, quantity: 2 }])
  return { user, product, inventory }
}

describe('a COD order', () => {
  it('is confirmed at once, without Midtrans and without a deadline', async () => {
    const { user, inventory } = await CreateShopper()

    const { status, body } = await Checkout(user, { paymentMethod: 'cod' })

    const order = (await Orders.findOne().lean())!
    expect(status).toBe(201)
    expect(body.data).toEqual({ orderID: String(order._id) })
    expect(order).toMatchObject({
      totalPrice: 100_000,
      shipping: { status: 'processing', fee: 5_000 }
    })
    expect(order.payment).toEqual({ method: 'cod', status: 'pending', history: [] })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(90)
    expect((await Carts.findOne())!.products).toHaveLength(0)
    expect(midtrans.create).not.toHaveBeenCalled()
    expect(events.map(({ data }) => data.type)).toEqual(['CREATED'])
  })

  it('is not closed by the expiry job', async () => {
    const { order } = await CreateCodOrder()

    await ExpireOrdersHelper()

    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it.each(['processing', 'shipped'])('blocks a second one while it is %s', async (shipping) => {
    const { user, product } = await CreateCodOrder(shipping)
    await CreateCart(user, [{ product, quantity: 1 }])

    const { status, body } = await Checkout(user, { paymentMethod: 'cod' })

    expect(status).toBe(400)
    expect(body.message).toBe(UNFINISHED)
    expect((await Carts.findOne())!.products).toHaveLength(1)
    expect(await Orders.countDocuments()).toBe(1)
  })

  it('does not block an online payment, or the COD order of another buyer', async () => {
    const { user, product } = await CreateCodOrder()
    const other = await CreateUser()
    await CreateCart(user, [{ product, quantity: 1 }])
    await CreateCart(other, [{ product, quantity: 1 }])

    expect((await Checkout(user)).status).toBe(201)
    expect((await Checkout(other, { paymentMethod: 'cod' })).status).toBe(201)
  })

  it.each([
    ['delivered', 'settlement'],
    ['cancelled', 'cancel']
  ])('permits the next one after it is %s', async (shipping, payment) => {
    const { user, product } = await CreateCodOrder(shipping, { status: payment })
    await CreateCart(user, [{ product, quantity: 1 }])

    expect((await Checkout(user, { paymentMethod: 'cod' })).status).toBe(201)
  })

  it.each(['processing', 'shipped', 'delivered'])(
    'is in the list "%s" and not in "pending"',
    async (shipping) => {
      const { user, order } = await CreateCodOrder(shipping, {
        status: shipping === 'delivered' ? 'settlement' : 'pending'
      })

      const own = await Request('GET', `/customers/orders?status=${shipping}`, { user })
      const unpaid = await Request('GET', '/customers/orders?status=pending', { user })

      expect(own.body.data.orders).toMatchObject([{ _id: String(order._id) }])
      expect(unpaid.body.data.orders).toEqual([])
    }
  )
})

describe('the delivery of a COD order', () => {
  it.each([
    ['shipped', 'processing', () => Form(COURIER)],
    ['edit-shipping', 'shipped', () => COURIER]
  ])('refuses a courier: %s', async (action, state, Body) => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateCodOrder(state)
    const path = `/admin/orders/${order._id}/${action}`

    const { status, body } = await Request('PATCH', path, { user, body: Body() })

    expect(status).toBe(400)
    expect(body.message).toBe('COD ORDERS NEED SELF DELIVERY')
    expect(images.upload).not.toHaveBeenCalled()
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it('is paid when it is delivered, and counts as income of that day without the fee', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-12T05:00:00Z') })
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateCodOrder()
    const path = `/admin/orders/${order._id}`

    await Request('PATCH', `${path}/shipped`, { user, body: Form(SHIPPING) })
    expect((await Request('GET', '/admin/today-orders', { user })).body.data.income).toBe(0)
    const body = Form({ deliveredAt: '2026-03-12T04:00:00.000Z' })
    const { status } = await Request('PATCH', `${path}/delivered`, { user, body })

    expect(status).toBe(200)
    expect((await Orders.findById(order._id).lean())!.payment).toMatchObject({
      status: 'settlement',
      paidAt: new Date('2026-03-12T05:00:00Z')
    })
    const today = await Request('GET', '/admin/today-orders', { user })
    expect(today.body.data).toEqual({ income: 50_000, orders: 1 })
  })
})

describe('a COD order that the buyer cancels', () => {
  it('returns the stock and the rice in the cart, without Midtrans', async () => {
    const { user, product, order, inventory } = await CreateCodOrder()

    const { status, body } = await Request('POST', `/customers/orders/${order._id}/cancel-order`, {
      user
    })

    expect(status).toBe(200)
    expect(body.data).toMatchObject({
      payment: { status: 'cancel' },
      shipping: { status: 'cancelled' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect((await Carts.findOne({ user: user._id }).lean())!.products).toMatchObject([
      { product: product._id, quantity: 1 }
    ])
    expect(midtrans.status).not.toHaveBeenCalled()
    expect(events.map(({ data }) => data.type)).toEqual(['CANCELLED'])
  })

  it.each([
    ['shipped', 'pending'],
    ['delivered', 'settlement'],
    ['cancelled', 'cancel']
  ])('is refused when it is %s', async (shipping, payment) => {
    const { user, order } = await CreateCodOrder(shipping, { status: payment })

    const { status, body } = await Request('POST', `/customers/orders/${order._id}/cancel-order`, {
      user
    })

    expect(status).toBe(400)
    expect(body.message).toBe(ONLY_NOT_SHIPPED)
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it('is refused when the admin ships it at the same moment', async () => {
    const { user, order, inventory } = await CreateCodOrder()
    const find = Orders.findById.bind(Orders) as (...values: unknown[]) => any
    let calls = 0
    vi.spyOn(Orders, 'findById').mockImplementation(((...values: unknown[]) => {
      calls += 1
      if (calls !== 2) return find(...values)
      return {
        session: async (session: ClientSession) => {
          await Orders.updateOne({ _id: order._id }, { 'shipping.status': 'shipped' })
          return await find(...values).session(session)
        }
      }
    }) as never)

    const { status, body } = await Request('POST', `/customers/orders/${order._id}/cancel-order`, {
      user
    })

    expect(status).toBe(400)
    expect(body.message).toBe(ONLY_NOT_SHIPPED)
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(await Carts.countDocuments()).toBe(0)
  })
})

describe('POST /admin/orders/:id/cancel-order', () => {
  it.each(['processing', 'shipped'])('cancels a COD order that is %s', async (shipping) => {
    const user = await CreateUser({ role: 'admin', name: 'Noel' })
    const { order, inventory } = await CreateCodOrder(shipping)

    const { status, body } = await Request('POST', `/admin/orders/${order._id}/cancel-order`, {
      user
    })

    expect(status).toBe(200)
    expect(body.message).toBe('Order has been cancelled')
    expect(await Orders.findById(order._id).lean()).toMatchObject({
      reservedStocks: [],
      payment: { status: 'cancel' },
      shipping: { status: 'cancelled' }
    })
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(await Carts.countDocuments()).toBe(0)
    expect(await Activities.find().lean()).toMatchObject([
      {
        admin: { name: 'Noel' },
        type: 'order',
        action: 'cancelled',
        item: { id: order._id },
        changes: [{ field: 'status', from: shipping, to: 'cancelled' }]
      }
    ])
  })

  it.each([
    ['an online payment', { method: 'qris', status: 'pending' }, 'pending'],
    ['a paid online order', { method: 'qris', status: 'settlement' }, 'processing'],
    ['a delivered COD order', { status: 'settlement' }, 'delivered'],
    ['a cancelled COD order', { status: 'cancel' }, 'cancelled']
  ])('refuses %s', async (_name, payment, shipping) => {
    const user = await CreateUser({ role: 'admin' })
    const { order, inventory } = await CreateCodOrder(shipping, payment)

    const { status, body } = await Request('POST', `/admin/orders/${order._id}/cancel-order`, {
      user
    })

    expect(status).toBe(400)
    expect(body.message).toBe(ONLY_UNFINISHED)
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
    expect(await Activities.countDocuments()).toBe(0)
  })

  it('refuses an unknown order', async () => {
    const user = await CreateUser({ role: 'admin' })
    const path = `/admin/orders/${'a'.repeat(24)}/cancel-order`

    const { status, body } = await Request('POST', path, { user })

    expect(status).toBe(404)
    expect(body.message).toBe('ORDER NOT FOUND')
  })

  it('restores the stock once when two admins cancel', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order, inventory } = await CreateCodOrder()
    const path = `/admin/orders/${order._id}/cancel-order`

    const replies = await Promise.all([
      Request('POST', path, { user }),
      Request('POST', path, { user })
    ])

    expect(replies.map(({ status }) => status).sort()).toEqual([200, 400])
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
  })
})
