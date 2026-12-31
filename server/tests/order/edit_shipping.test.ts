import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { CreateReservedOrder, SHIPPED } from './support.ts'
import { CreateUser } from '../support/data.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { Request } from '../support/request.ts'

const CHANGES = {
  deliveryMethod: 'courier',
  courier: 'SiCepat',
  fee: 20_000,
  trackingNumber: 'SCP-67890',
  shippedAt: '2026-03-11T05:00:00.000Z'
}

const SELF_DELIVERY = {
  deliveryMethod: 'self-delivery',
  fee: CHANGES.fee,
  shippedAt: CHANGES.shippedAt
}

describe('PATCH /admin/orders/:id/edit-shipping', () => {
  it('changes only the shipping details, and not the fee', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    const path = `/admin/orders/${order._id}/edit-shipping`

    const { status, body } = await Request('PATCH', path, { user, body: CHANGES })

    expect(status).toBe(200)
    expect(body.data.shipping.courier).toBe('SiCepat')
    expect(await Orders.findById(order._id).lean()).toEqual({
      ...order.toObject(),
      updatedAt: expect.any(Date),
      shipping: {
        address: order.toObject().shipping!.address,
        ...SHIPPED.shipping,
        ...CHANGES,
        fee: 15_000,
        shippedAt: new Date(CHANGES.shippedAt)
      }
    })
  })

  it('changes to self delivery and back to a courier', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    const path = `/admin/orders/${order._id}/edit-shipping`

    expect((await Request('PATCH', path, { user, body: SELF_DELIVERY })).status).toBe(200)
    const { shipping } = (await Orders.findById(order._id).lean())!
    expect(shipping).toMatchObject({ deliveryMethod: 'self-delivery', fee: 15_000 })
    expect(shipping).not.toHaveProperty('courier')
    expect(shipping).not.toHaveProperty('trackingNumber')

    expect((await Request('PATCH', path, { user, body: CHANGES })).status).toBe(200)
    expect((await Orders.findById(order._id).lean())!.shipping).toMatchObject({
      ...CHANGES,
      fee: 15_000,
      shippedAt: new Date(CHANGES.shippedAt)
    })
  })

  it.each<[string, Record<string, unknown>]>([
    ['a missing delivery method', { ...CHANGES, deliveryMethod: undefined }],
    ['an unknown delivery method', { ...CHANGES, deliveryMethod: 'drone' }],
    ['a courier without a tracking number', { ...CHANGES, trackingNumber: undefined }],
    ['a courier with a tracking number of only spaces', { ...CHANGES, trackingNumber: '     ' }],
    ['a tracking number without a courier name', { ...CHANGES, courier: undefined }],
    ['a courier name of only spaces', { ...CHANGES, courier: ' ' }],
    ['self delivery with a courier', { ...SELF_DELIVERY, courier: 'JNE' }],
    ['self delivery with a tracking number', { ...SELF_DELIVERY, trackingNumber: 'JNE-12345' }],
    ['a negative fee', { ...CHANGES, fee: -1 }],
    ['null as fee', { ...CHANGES, fee: null }],
    ['null as date', { ...CHANGES, shippedAt: null }],
    ['an extra field', { ...CHANGES, status: 'delivered' }]
  ])('rejects %s', async (_name, fields) => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)

    const { status, body } = await Request('PATCH', `/admin/orders/${order._id}/edit-shipping`, {
      user,
      body: fields
    })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it('rejects an unknown order', async () => {
    const user = await CreateUser({ role: 'admin' })
    const path = `/admin/orders/${new Types.ObjectId()}/edit-shipping`

    const { status, body } = await Request('PATCH', path, { user, body: CHANGES })

    expect(status).toBe(404)
    expect(body.message).toBe('ORDER NOT FOUND')
  })

  it.each(['pending', 'processing', 'cancelled', 'delivered'])(
    'rejects an order with shipping status %s',
    async (state) => {
      const user = await CreateUser({ role: 'admin' })
      const { order } = await CreateReservedOrder({ shipping: { status: state } })
      const path = `/admin/orders/${order._id}/edit-shipping`

      const { status, body } = await Request('PATCH', path, { user, body: CHANGES })

      expect(status).toBe(400)
      expect(body.message).toBe('SHIPPING INFO CAN ONLY BE EDITED FOR SHIPPED ORDERS')
      expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    }
  )

  it('rejects an order that another admin marks as delivered meanwhile', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    const update = Orders.findOneAndUpdate.bind(Orders) as (...values: unknown[]) => unknown
    vi.spyOn(Orders, 'findOneAndUpdate').mockImplementationOnce((async (...values: unknown[]) => {
      await Orders.updateOne({ _id: order._id }, { 'shipping.status': 'delivered' })
      return await update(...values)
    }) as never)
    const path = `/admin/orders/${order._id}/edit-shipping`

    expect((await Request('PATCH', path, { user, body: CHANGES })).status).toBe(400)
  })
})
