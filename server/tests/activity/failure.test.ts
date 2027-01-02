import mongoose from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { ActivityModel as Activities } from '../../src/api/activity/activity.model.ts'
import { CreateInventory, CreateProduct, CreateReview, CreateUser } from '../support/data.ts'
import { CreateReservedOrder } from '../order/support.ts'
import { ErrorLogModel as ErrorLogs } from '../../src/shared/service/error_log.service.ts'
import { Form, ImagesForm, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'

const PRODUCT = { name: 'Beras Merah', sizes: '[{"weightPerUnit":10,"price":70000}]' }
const INVENTORY = { quantity: 500, receivedAt: '2026-01-01' }
const SHIPPING = {
  deliveryMethod: 'courier',
  courier: 'JNE',
  fee: '15000',
  trackingNumber: 'JNE-12345',
  shippedAt: '2026-03-10'
}
const SHIPPED = {
  payment: { status: 'settlement' },
  shipping: { status: 'shipped', shippedAt: new Date('2026-03-10') }
}

const Database = async () =>
  await Promise.all(
    Object.values(mongoose.models)
      .filter((model) => model !== ErrorLogs)
      .map((model) => model.find().sort({ _id: 1 }).lean())
  )

const ACTIONS: [string, number, () => Promise<[string, string, unknown?]>][] = [
  ['create a product', 1, async () => ['POST', '/products', ImagesForm(PRODUCT)]],
  [
    'edit a product',
    1,
    async () => ['PUT', `/products/${(await CreateProduct())._id}`, ImagesForm(PRODUCT)]
  ],
  [
    'delete a product',
    0,
    async () => {
      const product = await CreateProduct()
      await CreateInventory(product)
      await CreateReview(await CreateUser(), product)
      return ['DELETE', `/products/${product._id}`]
    }
  ],
  [
    'create an inventory',
    0,
    async () => ['POST', `/products/${(await CreateProduct())._id}/inventories`, INVENTORY]
  ],
  [
    'edit an inventory',
    0,
    async () => {
      const product = await CreateProduct()
      const inventory = await CreateInventory(product)
      return ['PUT', `/products/${product._id}/inventories/${inventory._id}`, INVENTORY]
    }
  ],
  [
    'ship an order',
    1,
    async () => {
      const { order } = await CreateReservedOrder({
        payment: { status: 'settlement' },
        shipping: { status: 'processing' }
      })
      return ['PATCH', `/orders/${order._id}/shipped`, Form(SHIPPING)]
    }
  ],
  [
    'edit the shipping details',
    0,
    async () => {
      const { order } = await CreateReservedOrder(SHIPPED)
      return ['PATCH', `/orders/${order._id}/edit-shipping`, SHIPPING]
    }
  ],
  [
    'deliver an order',
    1,
    async () => {
      const { order } = await CreateReservedOrder(SHIPPED)
      return ['PATCH', `/orders/${order._id}/delivered`, Form({ deliveredAt: '2026-03-12' })]
    }
  ],
  [
    'hide a review',
    0,
    async () => {
      const product = await CreateProduct()
      const review = await CreateReview(await CreateUser(), product)
      return ['PATCH', `/products/${product._id}/reviews/${review._id}`]
    }
  ]
]

describe('a change whose entry cannot be saved', () => {
  it.each(ACTIONS)('is not saved: %s', async (_name, uploads, prepare) => {
    const user = await CreateUser({ role: 'admin' })
    const [method, path, body] = await prepare()
    const before = await Database()
    vi.spyOn(Activities, 'create').mockRejectedValue(new Error('save failed'))

    const { status } = await Request(method, `/admin${path}`, { user, body })

    expect(status).toBe(500)
    expect(await Database()).toEqual(before)
    expect(images.upload).toHaveBeenCalledTimes(uploads)
    expect(images.destroy).toHaveBeenCalledTimes(uploads)
  })
})

describe('an entry whose change cannot be saved', () => {
  it.each(ACTIONS)('is not saved: %s', async (_name, uploads, prepare) => {
    const user = await CreateUser({ role: 'admin' })
    const [method, path, body] = await prepare()
    const before = await Database()
    vi.spyOn(mongoose.mongo.ClientSession.prototype, 'commitTransaction').mockRejectedValueOnce(
      new Error('commit failed')
    )

    const { status } = await Request(method, `/admin${path}`, { user, body })

    expect(status).toBe(500)
    expect(await Database()).toEqual(before)
    expect(images.destroy).toHaveBeenCalledTimes(uploads)
  })
})

describe('a change by an admin whose account is deleted', () => {
  it.each(ACTIONS)('is not saved: %s', async (_name, uploads, prepare) => {
    const user = await CreateUser({ role: 'admin' })
    const [method, path, body] = await prepare()
    await user.deleteOne()
    const before = await Database()

    const reply = await Request(method, `/admin${path}`, { user, body })

    expect(reply.status).toBe(404)
    expect(reply.body.message).toBe('USER NOT FOUND')
    expect(await Database()).toEqual(before)
    expect(images.destroy).toHaveBeenCalledTimes(uploads)
  })
})
