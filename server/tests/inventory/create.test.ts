import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { Request } from '../support/request.ts'

const RECEIVED = '2026-06-01T05:00:00.000Z'

let admin: Awaited<ReturnType<typeof CreateUser>>

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-15T05:00:00.000Z') })
  admin = await CreateUser({ role: 'admin' })
})

describe('POST /admin/products/:productId/inventories', () => {
  it('saves the batch and links it to the product after the older batches', async () => {
    const product = await CreateProduct()
    const other = await CreateProduct()
    const older = await CreateInventory(product)

    const { status, body } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user: admin,
      body: { quantity: 25, receivedAt: RECEIVED }
    })

    expect(status).toBe(201)
    expect(body).toMatchObject({
      code: 201,
      message: 'New inventory has been created',
      data: {
        product: String(product._id),
        quantity: 25,
        remaining: 25,
        receivedAt: RECEIVED,
        expiredAt: '2027-06-01T05:00:00.000Z',
        status: 'available'
      }
    })
    const saved = await Inventories.findById(body.data._id).lean()
    expect(saved).toMatchObject({
      product: product._id,
      quantity: 25,
      remaining: 25,
      receivedAt: new Date(RECEIVED),
      expiredAt: new Date('2027-06-01T05:00:00.000Z'),
      status: 'available'
    })
    expect((await Products.findById(product._id))!.inventories.map(String)).toEqual([
      String(older._id),
      body.data._id
    ])
    expect((await Products.findById(other._id))!.inventories).toHaveLength(0)
  })

  it.each([
    ['on 29 February', '2024-02-29T05:00:00.000Z', '2025-02-28T05:00:00.000Z'],
    ['less than a year before 29 February', '2023-06-01T05:00:00.000Z', '2024-06-01T05:00:00.000Z']
  ])('sets the expiry date one year after a receipt %s', async (_name, receivedAt, expiredAt) => {
    const product = await CreateProduct()

    const { body } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user: admin,
      body: { quantity: 25, receivedAt }
    })

    expect(body.data.expiredAt).toBe(expiredAt)
  })

  it.each([
    ['one second less than a year ago', '2025-06-15T05:00:01.000Z', 'available'],
    ['one second more than a year ago', '2025-06-15T04:59:59.000Z', 'expired'],
    ['in the last second of today in WIB', '2026-06-15T16:59:59.999Z', 'available']
  ])('accepts a batch received %s', async (_name, receivedAt, expected) => {
    const product = await CreateProduct()

    const { status, body } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user: admin,
      body: { quantity: 25, receivedAt }
    })

    expect(status).toBe(201)
    expect(await Inventories.findById(body.data._id).lean()).toMatchObject({
      receivedAt: new Date(receivedAt),
      status: expected
    })
  })

  it.each([
    ['the smallest quantity', 1, RECEIVED, 1, RECEIVED],
    ['a quantity sent as text', '25', RECEIVED, 25, RECEIVED],
    ['a date without a time', 25, '2026-06-01', 25, '2026-06-01T00:00:00.000Z'],
    ['a date in WIB', 25, '2026-06-01T00:00:00+07:00', 25, '2026-05-31T17:00:00.000Z']
  ])('accepts %s', async (_name, quantity, receivedAt, savedQuantity, savedDate) => {
    const product = await CreateProduct()

    const { status, body } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user: admin,
      body: { quantity, receivedAt }
    })

    expect(status).toBe(201)
    expect(await Inventories.findById(body.data._id).lean()).toMatchObject({
      quantity: savedQuantity,
      remaining: savedQuantity,
      receivedAt: new Date(savedDate)
    })
  })

  it.each([
    ['no body', undefined],
    ['a missing quantity', { receivedAt: RECEIVED }],
    ['quantity 0', { quantity: 0, receivedAt: RECEIVED }],
    ['a negative quantity', { quantity: -1, receivedAt: RECEIVED }],
    ['a decimal quantity', { quantity: 10.5, receivedAt: RECEIVED }],
    ['a decimal quantity sent as text', { quantity: '10.5', receivedAt: RECEIVED }],
    ['an empty quantity', { quantity: '', receivedAt: RECEIVED }],
    ['a quantity of only spaces', { quantity: '  ', receivedAt: RECEIVED }],
    ['a null quantity', { quantity: null, receivedAt: RECEIVED }],
    ['a false quantity', { quantity: false, receivedAt: RECEIVED }],
    ['a true quantity', { quantity: true, receivedAt: RECEIVED }],
    ['a quantity that is not a number', { quantity: 'abc', receivedAt: RECEIVED }],
    ['an infinite quantity', { quantity: 'Infinity', receivedAt: RECEIVED }],
    ['a missing date', { quantity: 25 }],
    ['an empty date', { quantity: 25, receivedAt: '' }],
    ['a date of only spaces', { quantity: 25, receivedAt: '  ' }],
    ['a null date', { quantity: 25, receivedAt: null }],
    ['a false date', { quantity: 25, receivedAt: false }],
    ['a date that is not a date', { quantity: 25, receivedAt: 'yesterday' }],
    ['a date with month 13', { quantity: 25, receivedAt: '2026-13-01' }],
    ['the start of tomorrow in WIB', { quantity: 25, receivedAt: '2026-06-15T17:00:00.000Z' }],
    ['a value for remaining', { quantity: 25, receivedAt: RECEIVED, remaining: 5 }],
    ['a value for expiredAt', { quantity: 25, receivedAt: RECEIVED, expiredAt: RECEIVED }]
  ])('rejects %s and saves nothing', async (_name, data) => {
    const product = await CreateProduct()

    const { status, body } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user: admin,
      body: data
    })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Inventories.countDocuments()).toBe(0)
    expect((await Products.findById(product._id))!.inventories).toHaveLength(0)
  })

  it('replies with 404 to an unknown product and saves nothing', async () => {
    const { status, body } = await Request(
      'POST',
      `/admin/products/${'a'.repeat(24)}/inventories`,
      { user: admin, body: { quantity: 25, receivedAt: RECEIVED } }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
    expect(await Inventories.countDocuments()).toBe(0)
  })

  it('leaves no batch and no link when the product cannot be saved', async () => {
    const product = await CreateProduct()
    const save = vi
      .spyOn(Products.prototype, 'save')
      .mockRejectedValueOnce(new Error('database failure'))

    const { status } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user: admin,
      body: { quantity: 25, receivedAt: RECEIVED }
    })

    expect(save).toHaveBeenCalledOnce()
    expect(status).toBe(500)
    expect(await Inventories.countDocuments()).toBe(0)
    expect((await Products.findById(product._id))!.inventories).toHaveLength(0)
  })

  it('saves and links all batches that are created at the same time', async () => {
    const product = await CreateProduct()
    const quantities = [1, 2, 3, 4, 5, 6, 7, 8]

    const responses = await Promise.all(
      quantities.map((quantity) =>
        Request('POST', `/admin/products/${product._id}/inventories`, {
          user: admin,
          body: { quantity, receivedAt: RECEIVED }
        })
      )
    )

    expect(responses.map(({ status }) => status)).toEqual(quantities.map(() => 201))
    const batches = await Inventories.find({ product: product._id }).sort({ quantity: 1 }).lean()
    expect(batches.map(({ quantity }) => quantity)).toEqual(quantities)
    expect((await Products.findById(product._id))!.inventories.map(String).sort()).toEqual(
      batches.map(({ _id }) => String(_id)).sort()
    )
  })

  it('leaves no batch when the product is deleted at the same time', async () => {
    const product = await CreateProduct()
    let deletion = 0
    const { save } = Products.prototype
    vi.spyOn(Products.prototype, 'save').mockImplementationOnce(async function (
      this: typeof product,
      options
    ) {
      deletion = (await Request('DELETE', `/admin/products/${product._id}`, { user: admin })).status
      return await save.call(this, options)
    })

    const { status, body } = await Request('POST', `/admin/products/${product._id}/inventories`, {
      user: admin,
      body: { quantity: 25, receivedAt: RECEIVED }
    })

    expect(deletion).toBe(200)
    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
    expect(await Inventories.countDocuments()).toBe(0)
  })
})
