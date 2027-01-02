import { describe, expect, it, vi } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { SavedLines } from './lines.ts'

const PATH = '/customers/cart'

const CreateFilledCart = async () => {
  const user = await CreateUser()
  const [first, second] = [
    await CreateProduct({ weightPerUnit: 5 }),
    await CreateProduct({ weightPerUnit: 5 })
  ]
  await CreateInventory(first, { quantity: 25 })
  await CreateInventory(second, { quantity: 25 })
  await CreateCart(user, [
    { product: first, quantity: 2 },
    { product: second, quantity: 2 }
  ])
  return { user, first, second }
}

describe('PATCH /customers/cart', () => {
  it('replies with 404 and creates no cart when the user has no cart', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateInventory(product)

    const { status, body } = await Request('PATCH', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 1 }] }
    })

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'CART NOT FOUND' })
    expect(await Carts.countDocuments()).toBe(0)
  })

  it('replaces the quantity, up to exactly the stock, and keeps the other lines', async () => {
    const { user, first, second } = await CreateFilledCart()

    const { status, body } = await Request('PATCH', PATH, {
      user,
      body: { products: [{ product: first._id, weightPerUnit: 5, quantity: 5 }] }
    })

    const lines = [
      { product: String(first._id), weightPerUnit: 5, quantity: 5 },
      { product: String(second._id), weightPerUnit: 5, quantity: 2 }
    ]
    expect(status).toBe(200)
    expect(body.message).toBe('Items quantity has updated')
    expect(body.data.products).toMatchObject(lines)
    expect(await SavedLines(user)).toEqual(lines)
  })

  it('changes one line and removes another in one request', async () => {
    const { user, first, second } = await CreateFilledCart()

    const { status, body } = await Request('PATCH', PATH, {
      user,
      body: {
        products: [
          { product: first._id, weightPerUnit: 5, quantity: 0 },
          { product: second._id, weightPerUnit: 5, quantity: 1 }
        ]
      }
    })

    expect(status).toBe(200)
    expect(body.message).toBe('Item quantity has updated')
    expect(body.data.products).toHaveLength(1)
    expect(await SavedLines(user)).toEqual([
      { product: String(second._id), weightPerUnit: 5, quantity: 1 }
    ])
  })

  it('removes the last line, also when the product has no stock', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateCart(user, [{ product, quantity: 2 }])

    const { status, body } = await Request('PATCH', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity: 0 }] }
    })

    expect(status).toBe(200)
    expect(body.data.products).toEqual([])
    expect(await SavedLines(user)).toEqual([])
  })

  it('changes only the cart of the signed-in user', async () => {
    const { user, first, second } = await CreateFilledCart()
    const other = await CreateUser()
    await CreateCart(other, [{ product: first, quantity: 4 }])

    const removed = await Request('PATCH', PATH, {
      user,
      body: { products: [{ product: first._id, weightPerUnit: 5, quantity: 0 }] }
    })
    const missing = await Request('PATCH', PATH, {
      user: other,
      body: { products: [{ product: second._id, weightPerUnit: 5, quantity: 0 }] }
    })

    expect(removed.status).toBe(200)
    expect(missing.status).toBe(404)
    expect(await SavedLines(user)).toEqual([
      { product: String(second._id), weightPerUnit: 5, quantity: 2 }
    ])
    expect(await SavedLines(other)).toEqual([
      { product: String(first._id), weightPerUnit: 5, quantity: 4 }
    ])
  })
})

describe('rejected cart updates', () => {
  it.each([1, 0])('rejects quantity %i of a product that is not in the cart', async (quantity) => {
    const { user } = await CreateFilledCart()
    const product = await CreateProduct()
    await CreateInventory(product)
    const lines = await SavedLines(user)

    const { status, body } = await Request('PATCH', PATH, {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 5, quantity }] }
    })

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'PRODUCT NOT FOUND' })
    expect(await SavedLines(user)).toEqual(lines)
  })

  it('rejects one package above the stock and changes no other line', async () => {
    const { user, first, second } = await CreateFilledCart()
    const lines = await SavedLines(user)

    const { status, body } = await Request('PATCH', PATH, {
      user,
      body: {
        products: [
          { product: first._id, weightPerUnit: 5, quantity: 0 },
          { product: second._id, weightPerUnit: 5, quantity: 6 }
        ]
      }
    })

    expect(status).toBe(400)
    expect(body).toEqual({ data: null, code: 400, message: 'INSUFFICIENT STOCK' })
    expect(await SavedLines(user)).toEqual(lines)
  })

  it('changes nothing when one of the products is not in the cart', async () => {
    const { user, first, second } = await CreateFilledCart()
    const product = await CreateProduct()
    await CreateInventory(product)
    const lines = await SavedLines(user)

    const { status } = await Request('PATCH', PATH, {
      user,
      body: {
        products: [
          { product: first._id, weightPerUnit: 5, quantity: 0 },
          { product: second._id, weightPerUnit: 5, quantity: 3 },
          { product: product._id, weightPerUnit: 5, quantity: 1 }
        ]
      }
    })

    expect(status).toBe(404)
    expect(await SavedLines(user)).toEqual(lines)
  })
})

describe('simultaneous cart updates', () => {
  it('saves the changes of different lines', async () => {
    const { user, first, second } = await CreateFilledCart()

    const replies = await Promise.all(
      [
        { product: first._id, weightPerUnit: 5, quantity: 4 },
        { product: second._id, weightPerUnit: 5, quantity: 5 }
      ].map((line) => Request('PATCH', PATH, { user, body: { products: [line] } }))
    )

    expect(replies.map(({ status }) => status)).toEqual([200, 200])
    expect(await SavedLines(user)).toEqual([
      { product: String(first._id), weightPerUnit: 5, quantity: 4 },
      { product: String(second._id), weightPerUnit: 5, quantity: 5 }
    ])
  })

  it('does not bring back a line that a checkout removed during the update', async () => {
    const { user, first } = await CreateFilledCart()
    const UpdateOne = Carts.updateOne.bind(Carts)
    vi.spyOn(Carts, 'updateOne').mockImplementationOnce((async (
      ...parameters: Parameters<typeof UpdateOne>
    ) => {
      await UpdateOne({ user: user._id }, { $set: { products: [] } })
      return await UpdateOne(...parameters)
    }) as never)

    const { status, body } = await Request('PATCH', PATH, {
      user,
      body: { products: [{ product: first._id, weightPerUnit: 5, quantity: 3 }] }
    })

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
    expect(await SavedLines(user)).toEqual([])
  })
})
