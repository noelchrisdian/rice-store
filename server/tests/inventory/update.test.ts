import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CreateAddress,
  CreateCart,
  CreateInventory,
  CreateProduct,
  CreateUser
} from '../support/data.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { Request } from '../support/request.ts'

const RECEIVED = '2026-06-01T05:00:00.000Z'
const UNKNOWN_ID = 'a'.repeat(24)

let admin: Awaited<ReturnType<typeof CreateUser>>
let product: Awaited<ReturnType<typeof CreateProduct>>

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-15T05:00:00.000Z') })
  admin = await CreateUser({ role: 'admin' })
  product = await CreateProduct()
})

describe('PUT /admin/products/:productId/inventories/:inventoryId', () => {
  it('changes the quantity and the dates, and keeps the used amount', async () => {
    const inventory = await CreateInventory(product, { quantity: 100, remaining: 70 })
    const other = await CreateInventory(product, { quantity: 100, remaining: 70 })

    const { status, body } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin, body: { quantity: 80, receivedAt: RECEIVED } }
    )

    expect(status).toBe(200)
    expect(body).toMatchObject({
      message: 'Inventory has been updated',
      data: { _id: String(inventory._id), quantity: 80, remaining: 50, receivedAt: RECEIVED }
    })
    expect(await Inventories.findById(inventory._id).lean()).toMatchObject({
      product: product._id,
      quantity: 80,
      remaining: 50,
      receivedAt: new Date(RECEIVED),
      expiredAt: new Date('2027-06-01T05:00:00.000Z'),
      status: 'available'
    })
    expect(await Inventories.findById(other._id).lean()).toEqual(other.toObject())
  })

  it.each([
    ['exactly the used amount', 70, 30, 0, 'depleted'],
    ['one kilogram above the used amount', 70, 31, 1, 'available'],
    ['more than the used amount of a depleted batch', 0, 101, 1, 'available']
  ])('accepts a quantity of %s', async (_name, remaining, quantity, expected, state) => {
    const inventory = await CreateInventory(product, { quantity: 100, remaining })

    const { status, body } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin, body: { quantity, receivedAt: RECEIVED } }
    )

    expect(status).toBe(200)
    expect(body.data).toMatchObject({ quantity, remaining: expected, status: state })
    expect(await Inventories.findById(inventory._id).lean()).toMatchObject({
      quantity,
      remaining: expected,
      status: state
    })
  })

  it('rejects a quantity one kilogram below the used amount and changes nothing', async () => {
    const inventory = await CreateInventory(product, { quantity: 100, remaining: 70 })

    const { status, body } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin, body: { quantity: 29, receivedAt: RECEIVED } }
    )

    expect(status).toBe(400)
    expect(body.message).toBe('REMAINING STOCK SHOULD NOT BE NEGATIVE NUMBER')
    expect(await Inventories.findById(inventory._id).lean()).toEqual(inventory.toObject())
  })

  it.each([
    ['expired', RECEIVED, '2025-06-15T04:59:59.000Z', '2026-06-15T04:59:59.000Z'],
    ['available', '2025-06-01T05:00:00.000Z', RECEIVED, '2027-06-01T05:00:00.000Z']
  ])(
    'makes a batch %s when the new receipt date moves the expiry date',
    async (state, before, receivedAt, expiredAt) => {
      const path = `/admin/products/${product._id}/inventories`
      const created = await Request('POST', path, {
        user: admin,
        body: { quantity: 25, receivedAt: before }
      })
      expect(created.body.data.status).not.toBe(state)

      const { status } = await Request('PUT', `${path}/${created.body.data._id}`, {
        user: admin,
        body: { quantity: 25, receivedAt }
      })

      expect(status).toBe(200)
      expect(await Inventories.findById(created.body.data._id).lean()).toMatchObject({
        receivedAt: new Date(receivedAt),
        expiredAt: new Date(expiredAt),
        status: state
      })
    }
  )

  it.each([
    ['a missing date', { quantity: 50 }],
    ['a null date', { quantity: 50, receivedAt: null }],
    ['the start of tomorrow in WIB', { quantity: 50, receivedAt: '2026-06-15T17:00:00.000Z' }],
    ['a decimal quantity', { quantity: 50.5, receivedAt: RECEIVED }],
    ['quantity 0 for an unused batch', { quantity: 0, receivedAt: RECEIVED }],
    ['a value for remaining', { quantity: 50, receivedAt: RECEIVED, remaining: 50 }]
  ])('rejects %s and changes nothing', async (_name, data) => {
    const inventory = await CreateInventory(product)

    const { status, body } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin, body: data }
    )

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Inventories.findById(inventory._id).lean()).toEqual(inventory.toObject())
  })

  it('replies with 404 to an unknown product and changes nothing', async () => {
    const inventory = await CreateInventory(product)

    const { status, body } = await Request(
      'PUT',
      `/admin/products/${UNKNOWN_ID}/inventories/${inventory._id}`,
      { user: admin, body: { quantity: 50, receivedAt: RECEIVED } }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
    expect(await Inventories.findById(inventory._id).lean()).toEqual(inventory.toObject())
  })

  it('replies with 404 to an unknown batch and creates nothing', async () => {
    const { status, body } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${UNKNOWN_ID}`,
      { user: admin, body: { quantity: 50, receivedAt: RECEIVED } }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('INVENTORY NOT FOUND')
    expect(await Inventories.countDocuments()).toBe(0)
  })

  it('replies with 404 to a batch of another product and changes nothing', async () => {
    const inventory = await CreateInventory(await CreateProduct())

    const { status, body } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin, body: { quantity: 50, receivedAt: RECEIVED } }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('INVENTORY NOT FOUND')
    expect(await Inventories.findById(inventory._id).lean()).toEqual(inventory.toObject())
  })

  it('changes nothing when the status cannot be saved', async () => {
    const inventory = await CreateInventory(product)
    const save = vi
      .spyOn(Inventories.prototype, 'save')
      .mockRejectedValueOnce(new Error('database failure'))

    const { status } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin, body: { quantity: 50, receivedAt: RECEIVED } }
    )

    expect(save).toHaveBeenCalledOnce()
    expect(status).toBe(500)
    expect(await Inventories.findById(inventory._id).lean()).toEqual(inventory.toObject())
  })
})

describe('an update at the same time as a checkout', () => {
  it.each([
    ['keeps the stock that the checkout took', 150, 200, { quantity: 150, remaining: 140 }],
    ['rejects a quantity below what the checkout took', 5, 400, { quantity: 100, remaining: 90 }]
  ])('%s', async (_name, quantity, expectedStatus, expected) => {
    const customer = await CreateUser()
    const inventory = await CreateInventory(product, { quantity: 100 })
    await CreateCart(customer, [{ product, quantity: 2 }])
    const address = String((await CreateAddress(customer))._id)
    let checkout = 0
    vi.spyOn(Inventories, 'findOneAndUpdate').mockImplementationOnce((async (
      ...args: Parameters<typeof Inventories.findOneAndUpdate>
    ) => {
      const options = {
        user: customer,
        body: { address, paymentMethod: 'qris', total: 2 * product.sizes[0]!.price + 5_000 }
      }
      checkout = (await Request('POST', '/customers/orders', options)).status
      return await Inventories.findOneAndUpdate(...args)
    }) as never)

    const { status } = await Request(
      'PUT',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin, body: { quantity, receivedAt: RECEIVED } }
    )

    expect(checkout).toBe(201)
    expect(status).toBe(expectedStatus)
    expect(await Inventories.findById(inventory._id).lean()).toMatchObject(expected)
  })
})
