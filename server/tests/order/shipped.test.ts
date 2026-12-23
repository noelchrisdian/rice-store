import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { CreateReservedOrder, HoldUploads, Notify } from './support.ts'
import { CreateUser } from '../support/data.ts'
import { Form, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'

const FIELDS = {
  courier: 'JNE',
  fee: '15000',
  trackingNumber: 'JNE-12345',
  shippedAt: '2026-03-10T05:00:00.000Z'
}
const PAID = {
  payment: {
    status: 'settlement',
    paidAt: new Date('2026-03-09'),
    midtransTransactionID: 'transaction-1'
  },
  shipping: { status: 'processing' }
}
const ONLY_PROCESSING = 'ONLY ORDERS WITH STATUS PROCESSING CAN BE MARKED AS SHIPPED'

describe('PATCH /admin/orders/:id/shipped', () => {
  it('saves the shipping details and the image, and keeps the fee out of the total', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(PAID)
    const path = `/admin/orders/${order._id}/shipped`

    const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(200)
    expect(body.message).toBe('Order updated successfully')
    expect(body.data.shipping.status).toBe('shipped')
    expect(await Orders.findById(order._id).lean()).toEqual({
      ...order.toObject(),
      updatedAt: expect.any(Date),
      shipping: {
        address: order.toObject().shipping!.address,
        status: 'shipped',
        courier: 'JNE',
        fee: 15_000,
        trackingNumber: 'JNE-12345',
        shippedAt: new Date(FIELDS.shippedAt),
        proofImage: {
          imageURL: 'http://images.test/rice-store/deliveries/1.png',
          imagePublicID: 'rice-store/deliveries/1'
        }
      }
    })
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it.each([
    ['a fee of 0', { fee: '0' }, { fee: 0 }],
    ['a tracking number of 5 characters', { trackingNumber: '12345' }, { trackingNumber: '12345' }]
  ])('accepts %s', async (_name, fields, saved) => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(PAID)

    const { status } = await Request('PATCH', `/admin/orders/${order._id}/shipped`, {
      user,
      body: Form({ ...FIELDS, ...fields })
    })

    expect(status).toBe(200)
    expect((await Orders.findById(order._id).lean())!.shipping).toMatchObject(saved)
  })

  it.each<[string, Record<string, string>]>([
    ['a negative fee', { ...FIELDS, fee: '-1' }],
    ['an empty fee', { ...FIELDS, fee: '' }],
    ['a fee that is not a number', { ...FIELDS, fee: 'abc' }],
    ['a tracking number of 4 characters', { ...FIELDS, trackingNumber: '1234' }],
    ['an empty date', { ...FIELDS, shippedAt: '' }],
    ['an incorrect date', { ...FIELDS, shippedAt: 'yesterday' }],
    ['a missing courier', { fee: '1', trackingNumber: '12345', shippedAt: '2026-03-10' }],
    ['an extra field', { ...FIELDS, status: 'delivered' }]
  ])('rejects %s', async (_name, fields) => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(PAID)
    const path = `/admin/orders/${order._id}/shipped`

    const { status, body } = await Request('PATCH', path, { user, body: Form(fields) })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(images.upload).not.toHaveBeenCalled()
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it('rejects a request without an image', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(PAID)
    const path = `/admin/orders/${order._id}/shipped`

    const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS, null) })

    expect(status).toBe(400)
    expect(body.message).toBe('IMAGE IS REQUIRED')
    expect((await Orders.findById(order._id))!.shipping!.status).toBe('processing')
  })

  it('rejects an unknown order and uploads nothing', async () => {
    const user = await CreateUser({ role: 'admin' })
    const path = `/admin/orders/${new Types.ObjectId()}/shipped`

    const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(404)
    expect(body.message).toBe('ORDER NOT FOUND')
    expect(images.upload).not.toHaveBeenCalled()
  })

  it.each(['pending', 'cancelled', 'shipped', 'delivered'])(
    'rejects an order with shipping status %s',
    async (state) => {
      const user = await CreateUser({ role: 'admin' })
      const { order } = await CreateReservedOrder({ shipping: { status: state } })
      const path = `/admin/orders/${order._id}/shipped`

      const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS) })

      expect(status).toBe(400)
      expect(body.message).toBe(ONLY_PROCESSING)
      expect(images.upload).not.toHaveBeenCalled()
      expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    }
  )

  it('changes nothing when the upload fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(PAID)
    images.upload.mockRejectedValue(new Error('upload failed'))
    const path = `/admin/orders/${order._id}/shipped`

    const { status } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(500)
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it('deletes the uploaded image when the save fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(PAID)
    vi.spyOn(Orders, 'findOneAndUpdate').mockRejectedValueOnce(new Error('save failed'))
    const path = `/admin/orders/${order._id}/shipped`

    const { status } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(500)
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('rice-store/deliveries/1')
    expect((await Orders.findById(order._id))!.shipping!.status).toBe('processing')
  })

  it.each([
    ['', () => Promise.resolve({ result: 'ok' })],
    [', also when the image cleanup fails', () => Promise.reject(new Error('cleanup failed'))]
  ])('does not ship when the payment is reversed during the upload%s', async (_name, destroy) => {
    const user = await CreateUser({ role: 'admin' })
    const { order, inventory } = await CreateReservedOrder(PAID)
    images.destroy.mockImplementation(destroy)
    images.upload.mockImplementation(async () => {
      await Notify(order, 'deny')
      return { secure_url: 'http://images.test/new.png', public_id: 'new-image' }
    })
    const path = `/admin/orders/${order._id}/shipped`

    const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(400)
    expect(body.message).toBe(ONLY_PROCESSING)
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('new-image')
    expect((await Orders.findById(order._id))!.shipping!.status).toBe('cancelled')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
  })

  it('lets one of two admins ship the order and deletes the image of the other', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(PAID)
    HoldUploads()

    const replies = await Promise.all(
      ['Admin A', 'Admin B'].map((courier) =>
        Request('PATCH', `/admin/orders/${order._id}/shipped`, {
          user,
          body: Form({ ...FIELDS, courier })
        })
      )
    )

    expect(replies.map(({ status }) => status).sort()).toEqual([200, 400])
    const { shipping } = replies.find(({ status }) => status === 200)!.body.data
    const saved = (await Orders.findById(order._id))!.shipping!
    const kept = saved.proofImage!.imagePublicID
    expect(saved.courier).toBe(shipping.courier)
    expect(kept).toBe(shipping.proofImage.imagePublicID)
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith(
      kept === 'rice-store/deliveries/race-1'
        ? 'rice-store/deliveries/race-2'
        : 'rice-store/deliveries/race-1'
    )
  })
})
