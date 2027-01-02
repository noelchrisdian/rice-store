import dayjs from 'dayjs'
import { describe, expect, it, vi } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { SavedLines } from './lines.ts'

const PATH = '/customers/cart'

describe('GET /customers/cart', () => {
  it('returns an empty cart and creates none when the user has no cart', async () => {
    const user = await CreateUser()

    const { status, body } = await Request('GET', PATH, { user })

    expect(status).toBe(200)
    expect(body).toEqual({
      data: { user: String(user._id), products: [], total: 0 },
      code: 200,
      message: 'Cart fetched successfully'
    })
    expect(await Carts.countDocuments()).toBe(0)
  })

  it('returns the lines with their size and price, the stock in kilograms, and the total', async () => {
    const user = await CreateUser()
    const small = await CreateProduct({ name: 'Beras Kecil', price: 15_000, weightPerUnit: 1 })
    const large = await CreateProduct({ name: 'Beras Besar', price: 120_000, weightPerUnit: 10 })
    await CreateInventory(small, { quantity: 40 })
    const batch = await CreateInventory(large, { quantity: 40 })
    await CreateCart(user, [
      { product: small, quantity: 3 },
      { product: large, quantity: 2 }
    ])

    const { status, body } = await Request('GET', PATH, { user })

    expect(status).toBe(200)
    expect(body.data.user).toBe(String(user._id))
    expect(body.data.total).toBe(285_000)
    expect(body.data.products).toHaveLength(2)
    expect(body.data.products[0]).toMatchObject({
      weightPerUnit: 1,
      price: 15_000,
      quantity: 3,
      product: { _id: String(small._id), stockKg: 40 }
    })
    expect(body.data.products[1]).toMatchObject({
      weightPerUnit: 10,
      price: 120_000,
      quantity: 2,
      product: {
        _id: String(large._id),
        name: 'Beras Besar',
        slug: 'beras-besar',
        images: [{ imageURL: 'http://images.test/product.png' }],
        stockKg: 40,
        inventories: [{ _id: String(batch._id), remaining: 40 }]
      }
    })
  })

  it('adds the kilograms of all batches', async () => {
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    await CreateInventory(product, { quantity: 7 })
    await CreateInventory(product, { quantity: 12, remaining: 9 })
    await CreateInventory(product, { quantity: 50, remaining: 0 })
    await CreateCart(user, [{ product, quantity: 1 }])

    const { body } = await Request('GET', PATH, { user })

    expect(body.data.products[0].product.stockKg).toBe(16)
  })

  it('does not count a batch from its expiry time', async () => {
    const expiredAt = new Date('2026-06-01T05:00:00Z')
    vi.useFakeTimers({ toFake: ['Date'], now: dayjs(expiredAt).subtract(1, 'ms').toDate() })
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    await CreateInventory(product, { quantity: 100, expiredAt })
    await CreateInventory(product, { quantity: 10 })
    await CreateCart(user, [{ product, quantity: 1 }])

    const before = await Request('GET', PATH, { user })
    vi.setSystemTime(expiredAt)
    const after = await Request('GET', PATH, { user })

    expect(before.body.data.products[0].product.stockKg).toBe(110)
    expect(after.body.data.products[0].product.stockKg).toBe(10)
  })

  it('leaves out a deleted product, does not count its price and removes its line', async () => {
    const user = await CreateUser()
    const kept = await CreateProduct({ price: 20_000 })
    const deleted = await CreateProduct({ price: 90_000 })
    await CreateCart(user, [
      { product: deleted, quantity: 4 },
      { product: kept, quantity: 2 }
    ])
    await Products.deleteOne({ _id: deleted._id })

    const { status, body } = await Request('GET', PATH, { user })

    expect(status).toBe(200)
    expect(body.data.products).toHaveLength(1)
    expect(body.data.products[0].product._id).toBe(String(kept._id))
    expect(body.data.total).toBe(40_000)
    expect(await SavedLines(user)).toEqual([
      { product: String(kept._id), weightPerUnit: 5, quantity: 2 }
    ])
  })

  it('returns an empty cart when all its products were deleted', async () => {
    const user = await CreateUser()
    await CreateCart(user, [
      { product: await CreateProduct(), quantity: 1 },
      { product: await CreateProduct(), quantity: 2 }
    ])
    await Products.deleteMany()

    const { status, body } = await Request('GET', PATH, { user })

    expect(status).toBe(200)
    expect(body.data).toMatchObject({ products: [], total: 0 })
    expect(await SavedLines(user)).toEqual([])
  })

  it('shows only the cart of the signed-in user', async () => {
    const [user, other, withoutCart] = [await CreateUser(), await CreateUser(), await CreateUser()]
    const [mine, theirs] = [await CreateProduct(), await CreateProduct()]
    await CreateCart(other, [{ product: theirs, quantity: 5 }])
    await CreateCart(user, [{ product: mine, quantity: 1 }])

    const own = await Request('GET', PATH, { user })
    const empty = await Request('GET', PATH, { user: withoutCart })

    expect(own.body.data.user).toBe(String(user._id))
    expect(own.body.data.products).toHaveLength(1)
    expect(own.body.data.products[0].product._id).toBe(String(mine._id))
    expect(empty.body.data.products).toEqual([])
  })
})
