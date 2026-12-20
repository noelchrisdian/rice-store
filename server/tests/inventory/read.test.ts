import { beforeEach, describe, expect, it } from 'vitest'

import { CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

const ID = 'a'.repeat(24)

let admin: Awaited<ReturnType<typeof CreateUser>>

beforeEach(async () => {
  admin = await CreateUser({ role: 'admin' })
})

describe('GET /admin/products/:productId/inventories', () => {
  it('shows only the batches of the product, with the oldest receipt date first', async () => {
    const product = await CreateProduct()
    await CreateInventory(product, { quantity: 3, receivedAt: new Date('2026-03-03') })
    await CreateInventory(product, { quantity: 1, receivedAt: new Date('2026-03-01') })
    await CreateInventory(product, { quantity: 2, receivedAt: new Date('2026-03-02') })
    await CreateInventory(await CreateProduct(), {
      quantity: 9,
      receivedAt: new Date('2026-03-02')
    })

    const { status, body } = await Request('GET', `/admin/products/${product._id}/inventories`, {
      user: admin
    })

    expect(status).toBe(200)
    expect(body.message).toBe('Inventories fetched successfully')
    expect(body.data.inventories.map(({ quantity }: { quantity: number }) => quantity)).toEqual([
      1, 2, 3
    ])
    expect(body.data.inventories[0]).toMatchObject({
      product: String(product._id),
      remaining: 1,
      receivedAt: '2026-03-01T00:00:00.000Z',
      status: 'available'
    })
    expect(body.data.meta).toEqual({ total: 3, page: 1, limit: 10, totalPages: 1 })
  })

  it.each([
    [1, [1, 2]],
    [2, [3, 4]],
    [3, [5]],
    [4, []]
  ])('shows the correct batches on page %i of 3', async (page, expected) => {
    const product = await CreateProduct()
    for (const day of [4, 2, 5, 1, 3]) {
      await CreateInventory(product, {
        quantity: day,
        receivedAt: new Date(Date.UTC(2026, 2, day))
      })
    }

    const { status, body } = await Request(
      'GET',
      `/admin/products/${product._id}/inventories?limit=2&page=${page}`,
      { user: admin }
    )

    expect(status).toBe(200)
    expect(body.data.inventories.map(({ quantity }: { quantity: number }) => quantity)).toEqual(
      expected
    )
    expect(body.data.meta).toEqual({ total: 5, page, limit: 2, totalPages: 3 })
  })

  it('shows an empty list for a product without batches', async () => {
    const product = await CreateProduct()

    const { status, body } = await Request('GET', `/admin/products/${product._id}/inventories`, {
      user: admin
    })

    expect(status).toBe(200)
    expect(body.data).toEqual({
      inventories: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 }
    })
  })

  it('replies with 404 to an unknown product', async () => {
    const { status, body } = await Request('GET', `/admin/products/${ID}/inventories`, {
      user: admin
    })

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
  })

  it('rejects a limit above 100', async () => {
    const product = await CreateProduct()

    const { status } = await Request(
      'GET',
      `/admin/products/${product._id}/inventories?limit=101`,
      { user: admin }
    )

    expect(status).toBe(400)
  })
})

describe('GET /admin/products/:productId/inventories/:inventoryId', () => {
  it('shows the batch', async () => {
    const product = await CreateProduct()
    await CreateInventory(product)
    const inventory = await CreateInventory(product, {
      quantity: 50,
      remaining: 20,
      receivedAt: new Date('2026-03-01')
    })

    const { status, body } = await Request(
      'GET',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin }
    )

    expect(status).toBe(200)
    expect(body.message).toBe('Inventory fetched successfully')
    expect(body.data).toMatchObject({
      _id: String(inventory._id),
      product: String(product._id),
      quantity: 50,
      remaining: 20,
      receivedAt: '2026-03-01T00:00:00.000Z',
      expiredAt: inventory.expiredAt.toISOString(),
      status: 'available'
    })
  })

  it('replies with 404 to an unknown product', async () => {
    const inventory = await CreateInventory(await CreateProduct())

    const { status, body } = await Request(
      'GET',
      `/admin/products/${ID}/inventories/${inventory._id}`,
      { user: admin }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
  })

  it('replies with 404 to an unknown batch', async () => {
    const product = await CreateProduct()

    const { status, body } = await Request(
      'GET',
      `/admin/products/${product._id}/inventories/${ID}`,
      { user: admin }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('INVENTORY NOT FOUND')
  })

  it('replies with 404 to a batch of another product', async () => {
    const product = await CreateProduct()
    const inventory = await CreateInventory(await CreateProduct())

    const { status, body } = await Request(
      'GET',
      `/admin/products/${product._id}/inventories/${inventory._id}`,
      { user: admin }
    )

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'INVENTORY NOT FOUND' })
  })
})

describe('IDs in the inventory routes', () => {
  it.each([
    ['GET', '/admin/products/123/inventories'],
    ['POST', '/admin/products/123/inventories'],
    ['GET', `/admin/products/123/inventories/${ID}`],
    ['GET', `/admin/products/${ID}/inventories/123`],
    ['PUT', `/admin/products/123/inventories/${ID}`],
    ['PUT', `/admin/products/${ID}/inventories/123`]
  ])('rejects a malformed ID in %s %s', async (method, path) => {
    const { status, body } = await Request(method, path, {
      user: admin,
      ...(method !== 'GET' && { body: { quantity: 25, receivedAt: '2026-03-01' } })
    })

    expect(status).toBe(400)
    expect(body.errors).toEqual(['Invalid ID format'])
  })
})
