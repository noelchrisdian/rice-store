import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { Checkout } from './support.ts'
import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans, MidtransFailure } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { Request } from '../support/request.ts'

const Prepare = async (batches: number[]) => {
  const user = await CreateUser()
  const product = await CreateProduct({
    name: 'Beras Rojo Lele',
    sizes: [
      { weightPerUnit: 5, price: 85_000 },
      { weightPerUnit: 10, price: 160_000 }
    ]
  })
  const inventories: Awaited<ReturnType<typeof CreateInventory>>[] = []
  for (const [index, quantity] of batches.entries()) {
    const receivedAt = dayjs()
      .subtract(9 - index, 'day')
      .toDate()
    inventories.push(await CreateInventory(product, { quantity, receivedAt }))
  }
  await CreateCart(user, [
    { product, weightPerUnit: 5, quantity: 2 },
    { product, weightPerUnit: 10, quantity: 1 }
  ])
  const Remaining = async () =>
    await Promise.all(
      inventories.map(async ({ _id }) => (await Inventories.findById(_id))!.remaining)
    )
  return { user, product, inventories, Remaining }
}

describe('a checkout with two sizes of one rice', () => {
  it('saves a line for each size with its own price, and the total of both', async () => {
    const { user, product } = await Prepare([100])

    expect((await Checkout(user)).status).toBe(201)

    const order = await Orders.findOne().lean()
    expect(order!.totalPrice).toBe(330_000)
    expect(order!.products).toMatchObject([
      {
        product: product._id,
        name: 'Beras Rojo Lele',
        weightPerUnit: 5,
        price: 85_000,
        quantity: 2
      },
      {
        product: product._id,
        name: 'Beras Rojo Lele',
        weightPerUnit: 10,
        price: 160_000,
        quantity: 1
      }
    ])
  })

  it.each([
    ['one batch', [20], [0]],
    ['two batches', [12, 15], [0, 7]],
    ['the last kilograms of two batches', [13, 7], [0, 0]]
  ])('takes the kilograms of both sizes from %s', async (_name, batches, left) => {
    const { user, inventories, Remaining } = await Prepare(batches)

    expect((await Checkout(user)).status).toBe(201)

    expect(await Remaining()).toEqual(left)
    const { reservedStocks } = (await Orders.findOne().lean())!
    expect(reservedStocks.map(({ inventory, quantity }) => [inventory, quantity])).toEqual(
      inventories.map(({ _id }, index) => [_id, batches[index]! - left[index]!])
    )
  })

  it('is rejected when both sizes together are 1 kg above the stock', async () => {
    const { user, Remaining } = await Prepare([19])

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe('Stok tidak mencukupi untuk Beras Rojo Lele')
    expect(await Remaining()).toEqual([19])
    expect(await Orders.countDocuments()).toBe(0)
  })

  it('is rejected when one of the sizes was removed', async () => {
    const { user, product, Remaining } = await Prepare([100])
    await Products.updateOne(
      { _id: product._id },
      { $set: { sizes: [{ weightPerUnit: 5, price: 85_000 }] } }
    )

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe(
      'Ada produk di keranjang yang sudah tidak tersedia. Muat ulang keranjang, lalu coba lagi'
    )
    expect(await Remaining()).toEqual([100])
  })

  it('sends each size to Midtrans with its own ID, name and price', async () => {
    const { user, product } = await Prepare([100])

    await Checkout(user)

    const [{ item_details, transaction_details }] = midtrans.create.mock.calls[0]!
    expect(transaction_details.gross_amount).toBe(335_000)
    expect(item_details.slice(0, 2)).toMatchObject([
      { id: `${product._id}-5`, name: 'Beras Rojo Lele 5 kg', price: 85_000, quantity: 2 },
      { id: `${product._id}-10`, name: 'Beras Rojo Lele 10 kg', price: 160_000, quantity: 1 }
    ])
  })

  it('returns the stock and both sizes to the cart when the payment cannot be created', async () => {
    const { user, product, Remaining } = await Prepare([12, 15])
    midtrans.create.mockRejectedValue(MidtransFailure(400, 'Bad request'))

    expect((await Checkout(user)).status).toBe(400)

    expect(await Remaining()).toEqual([12, 15])
    expect((await Carts.findOne().lean())!.products).toMatchObject([
      { product: product._id, weightPerUnit: 5, quantity: 2 },
      { product: product._id, weightPerUnit: 10, quantity: 1 }
    ])
  })

  it('adds a cancelled order to the lines of the same size', async () => {
    const { user, product, Remaining } = await Prepare([100])
    const { body } = await Checkout(user)
    await Request('POST', '/customers/cart', {
      user,
      body: { products: [{ product: product._id, weightPerUnit: 10, quantity: 3 }] }
    })

    const path = `/customers/orders/${body.data.orderID}/cancel-order`
    expect((await Request('POST', path, { user })).status).toBe(200)

    expect(await Remaining()).toEqual([100])
    expect((await Carts.findOne().lean())!.products).toMatchObject([
      { weightPerUnit: 10, quantity: 4 },
      { weightPerUnit: 5, quantity: 2 }
    ])
  })
})
