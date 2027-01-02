import dayjs from 'dayjs'
import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { Request } from '../support/request.ts'

const NOW = new Date('2026-03-10T05:00:00.000Z')

const ROUTES: [string, (product: { _id: unknown; slug: string }) => string, (data: any) => any][] =
  [
    ['GET /admin/products', () => '/admin/products', (data) => data[0]],
    ['GET /admin/products/:id', ({ _id }) => `/admin/products/${_id}`, (data) => data],
    ['GET /products', () => '/products', (data) => data[0]],
    ['GET /products/:slug', ({ slug }) => `/products/${slug}`, (data) => data]
  ]

describe('stock in kilograms and packages', () => {
  it.each(ROUTES)('%s adds the remaining kilograms of valid batches', async (_name, path, read) => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ weightPerUnit: 5 })
    await CreateInventory(product, { quantity: 100, remaining: 8 })
    await CreateInventory(product, { quantity: 7, expiredAt: dayjs(NOW).add(1, 'ms').toDate() })
    await CreateInventory(product, { quantity: 100, expiredAt: NOW })
    await CreateInventory(product, {
      quantity: 100,
      expiredAt: dayjs(NOW).subtract(1, 'ms').toDate()
    })

    const { status, body } = await Request('GET', path(product), { user })

    expect(status).toBe(200)
    expect(read(body.data)).toMatchObject({ stockKg: 15, sizes: [{ stock: 3 }] })
  })

  it.each(ROUTES)('%s shows 0 for a product without batches', async (_name, path, read) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()

    const { body } = await Request('GET', path(product), { user })

    expect(read(body.data)).toMatchObject({
      name: product.name,
      stockKg: 0,
      sizes: [{ stock: 0 }]
    })
  })

  it.each([
    [0, 0],
    [4, 0],
    [5, 1],
    [9, 1],
    [10, 2]
  ])('counts %i kg as %i packages of 5 kg', async (remaining, stock) => {
    const product = await CreateProduct({ weightPerUnit: 5 })
    await CreateInventory(product, { quantity: 100, remaining })

    const { body } = await Request('GET', `/products/${product.slug}`)

    expect(body.data.sizes[0].stock).toBe(stock)
  })

  it('does not count the batches of another product', async () => {
    const product = await CreateProduct({ weightPerUnit: 5 })
    await CreateInventory(product, { quantity: 10 })
    await CreateInventory(await CreateProduct(), { quantity: 50 })

    const { body } = await Request('GET', `/products/${product.slug}`)

    expect(body.data.stockKg).toBe(10)
  })
})

describe('GET /admin/products', () => {
  it('lists every product with its details', async () => {
    const user = await CreateUser({ role: 'admin' })
    const products = [
      await CreateProduct({ name: 'Beras Merah', price: 70_000, description: 'Pulen' }),
      await CreateProduct({ name: 'Beras Putih', price: 60_000, weightPerUnit: 10 })
    ]

    const { status, body } = await Request('GET', '/admin/products', { user })

    expect(status).toBe(200)
    expect(body.message).toBe('Products fetched successfully')
    expect(body.data).toHaveLength(2)
    expect(body.data).toEqual(
      expect.arrayContaining(
        products.map(({ _id, name, sizes }) =>
          expect.objectContaining({
            _id: String(_id),
            name,
            sizes: [{ weightPerUnit: sizes[0]!.weightPerUnit, price: sizes[0]!.price, stock: 0 }],
            unit: 'package'
          })
        )
      )
    )
  })

  it('gives an empty list when there are no products', async () => {
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('GET', '/admin/products', { user })

    expect(status).toBe(200)
    expect(body.data).toEqual([])
  })
})

describe('GET /admin/products/:id', () => {
  it('shows the product with its batches, including expired batches', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ name: 'Beras Merah' })
    const expired = await CreateInventory(product, {
      quantity: 40,
      remaining: 15,
      expiredAt: new Date('2020-01-01')
    })
    await CreateProduct()

    const { status, body } = await Request('GET', `/admin/products/${product._id}`, { user })

    expect(status).toBe(200)
    expect(body.message).toBe('Beras Merah fetched successfully')
    expect(body.data).toMatchObject({
      _id: String(product._id),
      name: 'Beras Merah',
      inventories: [
        {
          _id: String(expired._id),
          product: String(product._id),
          quantity: 40,
          remaining: 15,
          receivedAt: expired.receivedAt.toISOString(),
          expiredAt: '2020-01-01T00:00:00.000Z'
        }
      ]
    })
  })
})

describe('the public product routes', () => {
  it('GET /products sorts the products by name', async () => {
    await CreateProduct({ name: 'Beras Merah' })
    await CreateProduct({ name: 'Beras Putih' })
    await CreateProduct({ name: 'Beras Hitam' })

    const { status, body } = await Request('GET', '/products')

    expect(status).toBe(200)
    expect(body.message).toBe('Products fetched successfully')
    expect(body.data.map(({ name }: { name: string }) => name)).toEqual([
      'Beras Hitam',
      'Beras Merah',
      'Beras Putih'
    ])
  })

  it.each(ROUTES.slice(2))('%s shows only the public fields', async (_name, path, read) => {
    const product = await CreateProduct({ name: 'Beras Merah', description: 'Pulen' })
    await CreateInventory(product)

    const { body } = await Request('GET', path(product))

    const shown = read(body.data)
    expect(shown).toMatchObject({
      _id: String(product._id),
      name: 'Beras Merah',
      slug: 'beras-merah',
      description: 'Pulen',
      sizes: [{ weightPerUnit: 5, price: 50_000 }],
      images: [{ imageURL: 'http://images.test/product.png' }]
    })
    for (const field of ['unit', 'createdAt', 'updatedAt', '__v']) {
      expect(shown).not.toHaveProperty(field)
    }
    expect(shown.inventories).toHaveLength(1)
    for (const field of ['product', 'quantity', 'receivedAt', 'status', 'createdAt']) {
      expect(shown.inventories[0]).not.toHaveProperty(field)
    }
  })
})

describe('the product slug in the public paths', () => {
  it.each(['', '/reviews'])('GET /products/:slug%s gives a 404 for other text', async (path) => {
    const product = await CreateProduct()

    for (const slug of ['unknown', product._id]) {
      const { status, body } = await Request('GET', `/products/${slug}${path}`)

      expect(status).toBe(404)
      expect(body).toEqual({ data: null, code: 404, message: 'PRODUCT NOT FOUND' })
    }
  })
})

describe('the product ID in the path', () => {
  const fields = { name: 'Beras Merah', sizes: '[{"weightPerUnit":5,"price":50000}]' }
  const requests: [string, string, object | undefined][] = [
    ['GET', '/admin/products', undefined],
    ['PUT', '/admin/products', fields],
    ['DELETE', '/admin/products', undefined]
  ]

  it.each(requests)('%s %s/:id gives a 404 for an unknown product', async (method, path, body) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()

    const reply = await Request(method, `${path}/${new Types.ObjectId()}`, { user, body })

    expect(reply.status).toBe(404)
    expect(reply.body).toEqual({ data: null, code: 404, message: 'PRODUCT NOT FOUND' })
    expect(await Products.find().lean()).toEqual([product.toObject({ virtuals: false })])
  })

  it.each(requests)('%s %s/:id rejects a malformed ID', async (method, path, body) => {
    const user = await CreateUser({ role: 'admin' })

    const reply = await Request(method, `${path}/123`, { user, body })

    expect(reply.status).toBe(400)
    expect(reply.body.errors).toEqual(['Invalid ID format'])
  })
})
