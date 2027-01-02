import dayjs from 'dayjs'
import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { SavedLines } from './lines.ts'

const PATH = '/customers/cart'

const CreateStocked = async (packages: number) => {
  const product = await CreateProduct({ weightPerUnit: 5 })
  await CreateInventory(product, { quantity: packages * 5 })
  return product
}

describe('POST /customers/cart', () => {
  it('creates the cart with the first product', async () => {
    const user = await CreateUser()
    const product = await CreateStocked(10)

    const { status, body } = await Request('POST', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 2 }] }
    })

    expect(status).toBe(200)
    expect(body.message).toBe('Item added to cart')
    expect(body.data).toMatchObject({
      user: String(user._id),
      products: [{ product: String(product._id), weightPerUnit: 5, quantity: 2 }]
    })
    expect(await SavedLines(user)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: 2 }
    ])
  })

  it('adds to the line of a product in the cart and makes a line for a new product', async () => {
    const user = await CreateUser()
    const [present, added, untouched] = [
      await CreateStocked(10),
      await CreateStocked(10),
      await CreateStocked(10)
    ]
    await CreateCart(user, [
      { product: untouched, quantity: 1 },
      { product: present, quantity: 2 }
    ])

    const { status, body } = await Request('POST', PATH, {
      user,
      body: {
        products: [
          { product: present._id, weightPerUnit: 5, quantity: 3 },
          { product: added._id, weightPerUnit: 5, quantity: 4 }
        ]
      }
    })

    const lines = [
      { product: String(untouched._id), weightPerUnit: 5, quantity: 1 },
      { product: String(present._id), weightPerUnit: 5, quantity: 5 },
      { product: String(added._id), weightPerUnit: 5, quantity: 4 }
    ]
    expect(status).toBe(200)
    expect(body.message).toBe('Items added to cart')
    expect(body.data.products).toMatchObject(lines)
    expect(await SavedLines(user)).toEqual(lines)
  })

  it('merges the same product in one request into one line', async () => {
    const user = await CreateUser()
    const product = await CreateStocked(5)

    const { status } = await Request('POST', PATH, {
      user,
      body: {
        products: [
          { product: product._id, weightPerUnit: 5, quantity: 2 },
          { product: product._id, weightPerUnit: 5, quantity: 3 }
        ]
      }
    })

    expect(status).toBe(200)
    expect(await SavedLines(user)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: 5 }
    ])
  })

  it('changes only the cart of the signed-in user', async () => {
    const [user, other] = [await CreateUser(), await CreateUser()]
    const product = await CreateStocked(10)
    await CreateCart(other, [{ product, quantity: 9 }])

    const { status } = await Request('POST', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 2 }] }
    })

    expect(status).toBe(200)
    expect(await SavedLines(user)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: 2 }
    ])
    expect(await SavedLines(other)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: 9 }
    ])
  })
})

describe('stock check when adding to the cart', () => {
  it('accepts a cart quantity plus added quantity of exactly the stock', async () => {
    const user = await CreateUser()
    const product = await CreateStocked(5)
    await CreateCart(user, [{ product, quantity: 3 }])

    const { status } = await Request('POST', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 2 }] }
    })

    expect(status).toBe(200)
    expect(await SavedLines(user)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: 5 }
    ])
  })

  it.each([
    ['in the first request', 0, [6]],
    ['with the quantity in the cart', 3, [3]],
    ['with equal products in one request', 0, [3, 3]]
  ])('rejects one package above the stock %s', async (_name, present, quantities) => {
    const user = await CreateUser()
    const product = await CreateStocked(5)
    if (present > 0) await CreateCart(user, [{ product, quantity: present }])
    const lines = await SavedLines(user)

    const { status, body } = await Request('POST', PATH, {
      user,
      body: {
        products: quantities.map((quantity) => ({
          product: product._id,
          weightPerUnit: 5,
          quantity
        }))
      }
    })

    expect(status).toBe(400)
    expect(body).toEqual({ data: null, code: 400, message: 'INSUFFICIENT STOCK' })
    expect(await SavedLines(user)).toEqual(lines)
  })

  it('compares packages with the kilograms of all batches together', async () => {
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    await CreateInventory(product, { quantity: 7 })
    await CreateInventory(product, { quantity: 12, remaining: 9 })

    const enough = await Request('POST', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 3 }] }
    })
    const above = await Request('POST', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 1 }] }
    })

    expect(enough.status).toBe(200)
    expect(above.status).toBe(400)
    expect(above.body.message).toBe('INSUFFICIENT STOCK')
    expect(await SavedLines(user)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: 3 }
    ])
  })

  it('does not count a batch from its expiry time', async () => {
    const expiredAt = new Date('2026-06-01T05:00:00Z')
    vi.useFakeTimers({ toFake: ['Date'], now: dayjs(expiredAt).subtract(1, 'ms').toDate() })
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    await CreateInventory(product, { quantity: 100, expiredAt })
    await CreateInventory(product, { quantity: 10 })
    const options = {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 3 }] }
    }

    const before = await Request('POST', PATH, options)
    await Carts.deleteMany()
    vi.setSystemTime(expiredAt)
    const after = await Request('POST', PATH, options)

    expect(before.status).toBe(200)
    expect(after.status).toBe(400)
    expect(after.body.message).toBe('INSUFFICIENT STOCK')
    expect(await SavedLines(user)).toEqual([])
  })

  it.each([
    ['no batch', []],
    ['only an empty batch', [{ remaining: 0 }]],
    ['only an expired batch', [{ expiredAt: new Date('2020-01-01T00:00:00Z') }]]
  ])('rejects a product with %s', async (_name, batches) => {
    const user = await CreateUser()
    const product = await CreateProduct()
    for (const batch of batches) await CreateInventory(product, batch)

    const { status, body } = await Request('POST', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 1 }] }
    })

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'STOCK NOT FOUND' })
    expect(await SavedLines(user)).toEqual([])
  })
})

describe('adding several products when one is rejected', () => {
  it.each([
    ['does not exist', 404, 'PRODUCT NOT FOUND', async () => new Types.ObjectId()],
    ['is above the stock', 400, 'INSUFFICIENT STOCK', async () => (await CreateStocked(1))._id]
  ])('adds nothing when one product %s', async (_name, code, message, RejectedID) => {
    const user = await CreateUser()
    const [present, added] = [await CreateStocked(10), await CreateStocked(10)]
    await CreateCart(user, [{ product: present, quantity: 1 }])

    const { status, body } = await Request('POST', PATH, {
      user,
      body: {
        products: [
          { product: present._id, weightPerUnit: 5, quantity: 1 },
          { product: added._id, weightPerUnit: 5, quantity: 1 },
          { product: await RejectedID(), weightPerUnit: 5, quantity: 2 }
        ]
      }
    })

    expect(status).toBe(code)
    expect(body).toEqual({ data: null, code, message })
    expect(await SavedLines(user)).toEqual([
      { product: String(present._id), weightPerUnit: 5, quantity: 1 }
    ])
  })
})

describe('simultaneous additions', () => {
  it.each([
    ['the first requests of a user', false],
    ['requests for an existing cart', true]
  ])('counts every addition of one product in one line: %s', async (_name, existing) => {
    const user = await CreateUser()
    const product = await CreateStocked(100)
    if (existing) await CreateCart(user, [])

    const replies = await Promise.all(
      Array.from({ length: 10 }, () =>
        Request('POST', PATH, {
          user,
          body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 2 }] }
        })
      )
    )

    expect(replies.map(({ status }) => status)).toEqual(Array(10).fill(200))
    expect(await Carts.countDocuments()).toBe(1)
    expect(await SavedLines(user)).toEqual([
      { product: String(product._id), weightPerUnit: 5, quantity: 20 }
    ])
  })

  it('does not let the database hold two carts for one user', async () => {
    const user = await CreateUser()
    await CreateCart(user, [])

    await expect(CreateCart(user, [])).rejects.toMatchObject({ code: 11_000 })
    expect(await Carts.countDocuments()).toBe(1)
  })

  it('keeps every line when the products are different', async () => {
    const user = await CreateUser()
    const products = []
    for (let created = 0; created < 8; created += 1) products.push(await CreateStocked(10))

    const replies = await Promise.all(
      products.map((product, index) =>
        Request('POST', PATH, {
          user,
          body: { products: [{ product: product._id, weightPerUnit: 5, quantity: index + 1 }] }
        })
      )
    )

    expect(replies.map(({ status }) => status)).toEqual(Array(8).fill(200))
    expect(await Carts.countDocuments()).toBe(1)
    const lines = await SavedLines(user)
    expect(lines).toHaveLength(8)
    expect(lines).toEqual(
      expect.arrayContaining(
        products.map((product, index) => ({
          product: String(product._id),
          weightPerUnit: 5,
          quantity: index + 1
        }))
      )
    )
  })
})
