import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { CreateReservedOrder, SHIPPED } from './support.ts'
import { CreateUser } from '../support/data.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { Request } from '../support/request.ts'

const CHANGES = {
  courier: 'SiCepat',
  fee: 20_000,
  trackingNumber: 'SCP-67890',
  shippedAt: '2026-03-11T05:00:00.000Z'
}

describe('PATCH /admin/orders/:id/edit-shipping', () => {
  it('changes only the shipping details', async () => {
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
        shippedAt: new Date(CHANGES.shippedAt)
      }
    })
  })

  it.each([
    ['a negative fee', { fee: -1 }],
    ['null as fee', { fee: null }],
    ['null as date', { shippedAt: null }],
    ['an extra field', { status: 'delivered' }]
  ])('rejects %s', async (_name, fields) => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)

    const { status, body } = await Request('PATCH', `/admin/orders/${order._id}/edit-shipping`, {
      user,
      body: { ...CHANGES, ...fields }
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
