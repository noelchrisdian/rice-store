import { describe, expect, it } from 'vitest'

import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { Request } from '../support/request.ts'
import { SavedLines } from './lines.ts'

const PATH = '/customers/cart'

const Prepare = async (kilograms: number, lines: [number, number][] = []) => {
  const user = await CreateUser()
  const product = await CreateProduct({
    sizes: [
      { weightPerUnit: 5, price: 85_000 },
      { weightPerUnit: 10, price: 160_000 }
    ]
  })
  await CreateInventory(product, { quantity: kilograms })
  await CreateCart(
    user,
    lines.map(([weightPerUnit, quantity]) => ({ product, weightPerUnit, quantity }))
  )
  const Lines = (...values: [number, number][]) =>
    values.map(([weightPerUnit, quantity]) => ({
      product: String(product._id),
      weightPerUnit,
      quantity
    }))
  const Send = (method: string, ...values: [number, number][]) =>
    Request(method, PATH, { user, body: { products: Lines(...values) } })
  return { user, product, Lines, Send }
}

describe('several sizes of one rice in the cart', () => {
  it('makes a line for each size, and adds to the line of the same size', async () => {
    const { user, Lines, Send } = await Prepare(100)

    await Send('POST', [5, 1])
    await Send('POST', [10, 2])
    const { status } = await Send('POST', [5, 2])

    expect(status).toBe(200)
    expect(await SavedLines(user)).toEqual(Lines([5, 3], [10, 2]))
  })

  it('shows each size with its own price, and adds both to the total', async () => {
    const { user } = await Prepare(28, [
      [5, 3],
      [10, 1]
    ])

    const { body } = await Request('GET', PATH, { user })

    expect(body.data.products).toMatchObject([
      { weightPerUnit: 5, price: 85_000, quantity: 3, product: { stockKg: 28 } },
      { weightPerUnit: 10, price: 160_000, quantity: 1, product: { stockKg: 28 } }
    ])
    expect(body.data.total).toBe(415_000)
  })

  it('changes and removes only the size of the request', async () => {
    const { user, Lines, Send } = await Prepare(100, [
      [5, 1],
      [10, 1]
    ])

    expect((await Send('PATCH', [10, 3])).status).toBe(200)
    expect(await SavedLines(user)).toEqual(Lines([5, 1], [10, 3]))
    expect((await Send('PATCH', [5, 0])).status).toBe(200)
    expect(await SavedLines(user)).toEqual(Lines([10, 3]))
  })

  it('counts simultaneous additions of two sizes in two lines', async () => {
    const { user, Lines, Send } = await Prepare(1_000)

    const replies = await Promise.all(
      Array.from({ length: 10 }, (_, index) => Send('POST', [index % 2 ? 5 : 10, 1]))
    )

    expect(replies.map(({ status }) => status)).toEqual(Array(10).fill(200))
    const lines = await SavedLines(user)
    expect(lines).toHaveLength(2)
    expect(lines).toEqual(expect.arrayContaining(Lines([5, 5], [10, 5])))
  })

  it.each(['POST', 'PATCH'])('%s rejects a size that the product does not have', async (method) => {
    const { user, product, Lines, Send } = await Prepare(100, [[10, 1]])
    await Products.updateOne(
      { _id: product._id },
      { $set: { sizes: [{ weightPerUnit: 5, price: 85_000 }] } }
    )

    const { status, body } = await Send(method, [10, 2])

    expect(status).toBe(404)
    expect(body.message).toBe('SIZE NOT FOUND')
    expect(await SavedLines(user)).toEqual(Lines([10, 1]))
  })

  it('removes the line of a removed size at the next read, and keeps the other', async () => {
    const { user, product, Lines } = await Prepare(100, [
      [5, 2],
      [10, 1]
    ])
    await Products.updateOne(
      { _id: product._id },
      { $set: { sizes: [{ weightPerUnit: 5, price: 90_000 }] } }
    )

    const { body } = await Request('GET', PATH, { user })

    expect(body.data.products).toMatchObject([{ weightPerUnit: 5, price: 90_000, quantity: 2 }])
    expect(body.data.products).toHaveLength(1)
    expect(body.data.total).toBe(180_000)
    expect(await SavedLines(user)).toEqual(Lines([5, 2]))
  })

  it('does not count the line of a removed size against the stock', async () => {
    const { user, product, Lines, Send } = await Prepare(10, [[10, 1]])
    await Products.updateOne(
      { _id: product._id },
      { $set: { sizes: [{ weightPerUnit: 5, price: 85_000 }] } }
    )

    expect((await Send('POST', [5, 2])).status).toBe(200)
    expect(await SavedLines(user)).toEqual(Lines([10, 1], [5, 2]))
  })
})

describe('the shared stock of all sizes', () => {
  it.each<[string, string, [number, number][]]>([
    ['POST', 'a size beside another line', [[5, 1]]],
    [
      'POST',
      'two sizes in one request',
      [
        [5, 1],
        [10, 1]
      ]
    ],
    ['PATCH', 'a higher quantity beside another line', [[10, 2]]]
  ])('%s rejects %s above the stock', async (method, _name, values) => {
    const { user, Lines, Send } = await Prepare(12, [[10, 1]])

    const { status, body } = await Send(method, ...values)

    expect(status).toBe(400)
    expect(body.message).toBe('INSUFFICIENT STOCK')
    expect(await SavedLines(user)).toEqual(Lines([10, 1]))
  })

  it('accepts two sizes that need exactly the stock', async () => {
    const { user, Lines, Send } = await Prepare(20, [[10, 1]])

    expect((await Send('POST', [5, 2])).status).toBe(200)
    expect((await Send('POST', [5, 1])).status).toBe(400)
    expect(await SavedLines(user)).toEqual(Lines([10, 1], [5, 2]))
  })

  it('moves the stock from one size to the other in one request', async () => {
    const { user, Lines, Send } = await Prepare(20, [
      [5, 2],
      [10, 1]
    ])

    expect((await Send('PATCH', [5, 0], [10, 2])).status).toBe(200)
    expect(await SavedLines(user)).toEqual(Lines([10, 2]))
  })

  it.each([12, 0])('lets the customer lower the quantities with %i kg left', async (remaining) => {
    const { user, Lines, Send } = await Prepare(40, [
      [5, 3],
      [10, 2]
    ])
    await Inventories.updateMany({}, { remaining })

    expect((await Send('PATCH', [10, 1])).status).toBe(200)
    expect((await Send('PATCH', [5, 2], [10, 1])).status).toBe(200)
    expect((await Send('PATCH', [5, 3])).status).toBe(remaining ? 400 : 404)
    expect(await SavedLines(user)).toEqual(Lines([5, 2], [10, 1]))
  })
})
