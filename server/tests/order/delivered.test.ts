import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { ActivityModel as Activities } from '../../src/api/activity/activity.model.ts'
import { CreateReservedOrder, HoldUploads, SHIPPED } from './support.ts'
import { CreateUser } from '../support/data.ts'
import { Form, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { ImageCleanupModel as ImageCleanups } from '../../src/shared/service/image.service.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'

const FIELDS = { deliveredAt: '2026-03-12T05:00:00.000Z' }

const DeliverTwice = async () => {
  const user = await CreateUser({ role: 'admin' })
  const { order } = await CreateReservedOrder(SHIPPED)
  const path = `/admin/orders/${order._id}/delivered`
  HoldUploads()
  const replies = await Promise.all([
    Request('PATCH', path, { user, body: Form(FIELDS) }),
    Request('PATCH', path, { user, body: Form(FIELDS) })
  ])
  const { status, proofImage } = (await Orders.findById(order._id))!.shipping!
  return { replies, status, kept: proofImage!.imagePublicID }
}

describe('PATCH /admin/orders/:id/delivered', () => {
  it('saves the date and the new image, and deletes the shipping image', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    const path = `/admin/orders/${order._id}/delivered`

    const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(200)
    expect(body.data.shipping.status).toBe('delivered')
    expect(await Orders.findById(order._id).lean()).toEqual({
      ...order.toObject(),
      updatedAt: expect.any(Date),
      shipping: {
        address: order.toObject().shipping!.address,
        ...SHIPPED.shipping,
        status: 'delivered',
        deliveredAt: new Date(FIELDS.deliveredAt),
        proofImage: {
          imageURL: 'http://images.test/rice-store/deliveries/1.png',
          imagePublicID: 'rice-store/deliveries/1'
        }
      }
    })
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('old-image')
    expect(await ImageCleanups.countDocuments()).toBe(0)
  })

  it('has the shipping image on the cleanup list before the deletion starts', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    let listed: string[] = []
    images.destroy.mockImplementation(async () => {
      listed = await ImageCleanups.distinct('_id')
      return { result: 'ok' }
    })

    await Request('PATCH', `/admin/orders/${order._id}/delivered`, { user, body: Form(FIELDS) })

    expect(listed).toEqual(['old-image'])
  })

  it('succeeds when the old image cannot be deleted', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    images.destroy.mockRejectedValue(new Error('cleanup failed'))
    const path = `/admin/orders/${order._id}/delivered`

    const { status } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(200)
    expect((await Orders.findById(order._id).lean())!.shipping).toMatchObject({
      status: 'delivered',
      proofImage: { imagePublicID: 'rice-store/deliveries/1' }
    })
    expect(await ImageCleanups.distinct('_id')).toEqual(['old-image'])
  })

  it('keeps the shipping image and deletes the new one when the save fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    vi.spyOn(Orders, 'findOneAndUpdate').mockRejectedValueOnce(new Error('save failed'))
    const path = `/admin/orders/${order._id}/delivered`

    const { status } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(500)
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('rice-store/deliveries/1')
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it('puts only the new image on the cleanup list when the save fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    vi.spyOn(Activities, 'create').mockRejectedValueOnce(new Error('save failed'))
    images.destroy.mockRejectedValue(new Error('cleanup failed'))

    const { status } = await Request('PATCH', `/admin/orders/${order._id}/delivered`, {
      user,
      body: Form(FIELDS)
    })

    expect(status).toBe(500)
    expect(await ImageCleanups.distinct('_id')).toEqual(['rice-store/deliveries/1'])
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it.each<[string, Record<string, string>]>([
    ['an empty date', { deliveredAt: '' }],
    ['an incorrect date', { deliveredAt: 'tomorrow' }],
    ['a missing date', {}],
    ['an extra field', { ...FIELDS, fee: '0' }]
  ])('rejects %s', async (_name, fields) => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    const path = `/admin/orders/${order._id}/delivered`

    const { status, body } = await Request('PATCH', path, { user, body: Form(fields) })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(images.upload).not.toHaveBeenCalled()
    expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
  })

  it('rejects a request without an image', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)
    const path = `/admin/orders/${order._id}/delivered`

    const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS, null) })

    expect(status).toBe(400)
    expect(body.message).toBe('IMAGE IS REQUIRED')
    expect((await Orders.findById(order._id))!.shipping!.status).toBe('shipped')
  })

  it('rejects an unknown order and uploads nothing', async () => {
    const user = await CreateUser({ role: 'admin' })
    const path = `/admin/orders/${new Types.ObjectId()}/delivered`

    const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS) })

    expect(status).toBe(404)
    expect(body.message).toBe('ORDER NOT FOUND')
    expect(images.upload).not.toHaveBeenCalled()
  })

  it.each(['pending', 'processing', 'cancelled', 'delivered'])(
    'rejects an order with shipping status %s',
    async (state) => {
      const user = await CreateUser({ role: 'admin' })
      const { order } = await CreateReservedOrder({ shipping: { status: state } })
      const path = `/admin/orders/${order._id}/delivered`

      const { status, body } = await Request('PATCH', path, { user, body: Form(FIELDS) })

      expect(status).toBe(400)
      expect(body.message).toBe('ONLY ORDERS WITH STATUS SHIPPED CAN BE MARKED AS DELIVERED')
      expect(images.upload).not.toHaveBeenCalled()
      expect(await Orders.findById(order._id).lean()).toEqual(order.toObject())
    }
  )

  it('accepts the shipping day in WIB, also at an earlier time', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)

    const { status } = await Request('PATCH', `/admin/orders/${order._id}/delivered`, {
      user,
      body: Form({ deliveredAt: '2026-03-09T17:00:00.000Z' })
    })

    expect(status).toBe(200)
  })

  it('rejects the day before the shipping day in WIB, and uploads nothing', async () => {
    const user = await CreateUser({ role: 'admin' })
    const { order } = await CreateReservedOrder(SHIPPED)

    const { status, body } = await Request('PATCH', `/admin/orders/${order._id}/delivered`, {
      user,
      body: Form({ deliveredAt: '2026-03-09T16:59:59.999Z' })
    })

    expect(status).toBe(400)
    expect(body.message).toBe('DELIVERY DATE IS BEFORE THE SHIPPING DATE')
    expect(images.upload).not.toHaveBeenCalled()
  })
})

describe('two admins who mark the same order as delivered', () => {
  it('leave the order with an image that still exists', async () => {
    const { status, kept } = await DeliverTwice()

    expect(status).toBe('delivered')
    expect(kept).toMatch(/^rice-store\/deliveries\/race-[12]$/)
    expect(images.destroy).toHaveBeenCalledWith('old-image')
    expect(images.destroy).not.toHaveBeenCalledWith(kept)
  })

  it('get one success and one error', async () => {
    const { replies } = await DeliverTwice()

    expect(replies.map(({ status }) => status).sort()).toEqual([200, 400])
  })

  it('do not leave an unused image behind', async () => {
    const { kept } = await DeliverTwice()

    expect(images.destroy).toHaveBeenCalledWith(
      kept === 'rice-store/deliveries/race-1'
        ? 'rice-store/deliveries/race-2'
        : 'rice-store/deliveries/race-1'
    )
  })
})
