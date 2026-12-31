import dayjs from 'dayjs'
import { describe, expect, it, vi } from 'vitest'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { Checkout } from './support.ts'
import { CreateCart, CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { events } from '../support/events.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const EMPTY_CART = 'Keranjang Anda kosong'

describe('POST /customers/orders', () => {
  it('creates an unpaid order from the cart and empties the cart', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T05:00:00Z') })
    const user = await CreateUser()
    const first = await CreateProduct({ name: 'Beras Pandan', price: 50_000, weightPerUnit: 5 })
    const second = await CreateProduct({ name: 'Beras Merah', price: 72_500, weightPerUnit: 10 })
    await CreateInventory(first)
    await CreateInventory(second)
    await CreateCart(user, [
      { product: first, quantity: 2 },
      { product: second, quantity: 3 }
    ])

    const { status, body } = await Checkout(user)

    const order = await Orders.findOne().lean()
    expect(status).toBe(201)
    expect(body).toEqual({
      data: {
        orderID: String(order!._id),
        snap: { token: 'snap-token-1', redirect_url: 'http://snap.test/1' }
      },
      code: 201,
      message: 'Order has been created'
    })
    expect(order).toMatchObject({
      user: user._id,
      totalPrice: 317_500,
      products: [
        { product: first._id, name: 'Beras Pandan', price: 50_000, weightPerUnit: 5, quantity: 2 },
        { product: second._id, name: 'Beras Merah', price: 72_500, weightPerUnit: 10, quantity: 3 }
      ],
      payment: {
        method: 'qris',
        status: 'pending',
        expiryTime: new Date('2026-03-11T05:00:00Z'),
        midtransOrderID: String(order!._id),
        midtransTransactionID: 'snap-token-1',
        url: 'http://snap.test/1',
        history: []
      },
      shipping: { status: 'pending', fee: 5_000 }
    })
    expect((await Carts.findOne({ user: user._id }))!.products).toHaveLength(0)
    expect(events).toEqual([
      {
        room: 'admin',
        name: 'orders:event',
        data: { orderID: String(order!._id), type: 'CREATED' }
      }
    ])
  })

  it.each([
    ['Rp1 too low', 104_999],
    ['Rp1 too high', 105_001],
    ['without the shipping fee', 100_000]
  ])('rejects a total that is %s and changes nothing', async (_name, total) => {
    const user = await CreateUser()
    const product = await CreateProduct({ price: 50_000 })
    const inventory = await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 2 }])

    const { status, body } = await Checkout(user, { total })

    expect(status).toBe(409)
    expect(body.message).toBe('Harga beras berubah, periksa total baru lalu coba lagi')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect((await Carts.findOne())!.products).toHaveLength(1)
    expect(await Orders.countDocuments()).toBe(0)
    expect(midtrans.create).not.toHaveBeenCalled()
  })

  it('keeps the name, price and weight of the purchase when the product changes', async () => {
    const user = await CreateUser()
    const product = await CreateProduct({ name: 'Beras Lama', price: 70_000, weightPerUnit: 5 })
    await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 2 }])
    const created = await Checkout(user)

    await Products.updateOne(
      { _id: product._id },
      { name: 'Beras Baru', price: 80_000, weightPerUnit: 10 }
    )

    const path = `/customers/orders/${created.body.data.orderID}/invoice`
    const { body } = await Request('GET', path, { user })
    expect(body.data.totalPrice).toBe(140_000)
    expect(body.data.products).toMatchObject([
      { name: 'Beras Lama', price: 70_000, weightPerUnit: 5, quantity: 2 }
    ])
  })

  it('takes kilograms from the oldest batch first and continues in the next one', async () => {
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    const newest = await CreateInventory(product, {
      quantity: 10,
      receivedAt: dayjs().subtract(1, 'day').toDate()
    })
    const oldest = await CreateInventory(product, {
      quantity: 12,
      receivedAt: dayjs().subtract(9, 'day').toDate()
    })
    const middle = await CreateInventory(product, {
      quantity: 10,
      receivedAt: dayjs().subtract(5, 'day').toDate()
    })
    await CreateCart(user, [{ product, quantity: 4 }])

    const { status } = await Checkout(user)

    expect(status).toBe(201)
    expect(await Inventories.findById(oldest._id).lean()).toMatchObject({
      quantity: 12,
      remaining: 0,
      status: 'depleted'
    })
    expect(await Inventories.findById(middle._id).lean()).toMatchObject({
      remaining: 2,
      status: 'available'
    })
    expect((await Inventories.findById(newest._id))!.remaining).toBe(10)
    expect((await Orders.findOne().lean())!.reservedStocks).toMatchObject([
      { inventory: oldest._id, quantity: 12 },
      { inventory: middle._id, quantity: 8 }
    ])
  })

  it('accepts an order for exactly the stock that is left', async () => {
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    const inventory = await CreateInventory(product, { quantity: 10 })
    await CreateCart(user, [{ product, quantity: 2 }])

    expect((await Checkout(user)).status).toBe(201)
    expect(await Inventories.findById(inventory._id).lean()).toMatchObject({
      remaining: 0,
      status: 'depleted'
    })
  })

  it('rejects an order that is 1 kg above the stock and changes nothing', async () => {
    const user = await CreateUser()
    const enough = await CreateProduct({ weightPerUnit: 5 })
    const short = await CreateProduct({ name: 'Beras Kurang', weightPerUnit: 5 })
    const full = await CreateInventory(enough, { quantity: 50 })
    const batch = await CreateInventory(short, { quantity: 9 })
    await CreateCart(user, [
      { product: enough, quantity: 1 },
      { product: short, quantity: 2 }
    ])

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe('Stok tidak mencukupi untuk Beras Kurang')
    expect((await Inventories.findById(full._id))!.remaining).toBe(50)
    expect((await Inventories.findById(batch._id))!.remaining).toBe(9)
    expect((await Carts.findOne())!.products).toHaveLength(2)
    expect(await Orders.countDocuments()).toBe(0)
    expect(midtrans.create).not.toHaveBeenCalled()
    expect(events).toEqual([])
  })

  it('does not sell a batch that expires now, also when its status is available', async () => {
    const now = new Date('2026-03-10T05:00:00Z')
    vi.useFakeTimers({ toFake: ['Date'], now })
    const user = await CreateUser()
    const product = await CreateProduct()
    const inventory = await CreateInventory(product, { expiredAt: now })
    expect(inventory.status).toBe('available')
    await CreateCart(user, [{ product, quantity: 1 }])

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe(`Stok tidak mencukupi untuk ${product.name}`)
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
  })

  it('skips an expired batch and uses a newer batch', async () => {
    const now = new Date('2026-03-10T05:00:00Z')
    vi.useFakeTimers({ toFake: ['Date'], now })
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    const expired = await CreateInventory(product, {
      receivedAt: dayjs(now).subtract(1, 'year').toDate(),
      expiredAt: dayjs(now).subtract(1, 'millisecond').toDate()
    })
    const valid = await CreateInventory(product, {
      expiredAt: dayjs(now).add(1, 'millisecond').toDate()
    })
    await CreateCart(user, [{ product, quantity: 1 }])

    expect((await Checkout(user)).status).toBe(201)
    expect((await Inventories.findById(expired._id))!.remaining).toBe(100)
    expect((await Inventories.findById(valid._id))!.remaining).toBe(95)
  })

  it('rejects a customer without a cart', async () => {
    const user = await CreateUser()

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe(EMPTY_CART)
    expect(await Orders.countDocuments()).toBe(0)
  })

  it('rejects an empty cart', async () => {
    const user = await CreateUser()
    await CreateCart(user, [])

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe(EMPTY_CART)
    expect(await Orders.countDocuments()).toBe(0)
  })

  it('names the problem when a product in the cart was deleted', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const deleted = await CreateProduct()
    const inventory = await CreateInventory(product)
    await CreateCart(user, [
      { product, quantity: 1 },
      { product: deleted, quantity: 1 }
    ])
    await Products.deleteOne({ _id: deleted._id })

    const { status, body } = await Checkout(user)

    expect(status).toBe(400)
    expect(body.message).toBe(
      'Ada produk di keranjang yang sudah tidak tersedia. Muat ulang keranjang, lalu coba lagi'
    )
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(await Orders.countDocuments()).toBe(0)
  })

  it('rejects a customer whose account was deleted', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const inventory = await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])
    await Users.deleteOne({ _id: user._id })

    const { status, body } = await Checkout(user)

    expect(status).toBe(404)
    expect(body.message).toBe('USER NOT FOUND')
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
    expect(await Orders.countDocuments()).toBe(0)
  })
})

describe('simultaneous checkouts', () => {
  it('sell the last stock to only one of two customers', async () => {
    const product = await CreateProduct({ weightPerUnit: 5 })
    const inventory = await CreateInventory(product, { quantity: 5 })
    const users = [await CreateUser(), await CreateUser()]
    for (const user of users) await CreateCart(user, [{ product, quantity: 1 }])

    const replies = await Promise.all(
      users.map((user) => Checkout(user))
    )

    expect(replies.map(({ status }) => status).sort()).toEqual([201, 400])
    expect(replies.find(({ status }) => status === 400)!.body.message).toBe(
      `Stok tidak mencukupi untuk ${product.name}`
    )
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(0)
    expect(await Orders.countDocuments()).toBe(1)
  })

  it('all succeed when there is stock for all', async () => {
    const product = await CreateProduct({ weightPerUnit: 5 })
    const inventory = await CreateInventory(product, { quantity: 25 })
    const users = await Promise.all(Array.from({ length: 4 }, () => CreateUser()))
    for (const user of users) await CreateCart(user, [{ product, quantity: 1 }])

    const replies = await Promise.all(
      users.map((user) => Checkout(user))
    )

    expect(replies.map(({ status }) => status)).toEqual([201, 201, 201, 201])
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(5)
  })

  it('create one order from the same cart', async () => {
    const user = await CreateUser()
    const product = await CreateProduct({ weightPerUnit: 5 })
    const inventory = await CreateInventory(product)
    await CreateCart(user, [{ product, quantity: 1 }])

    const replies = await Promise.all([
      Checkout(user),
      Checkout(user)
    ])

    expect(replies.map(({ status }) => status).sort()).toEqual([201, 400])
    expect(replies.find(({ status }) => status === 400)!.body.message).toBe(EMPTY_CART)
    expect(await Orders.countDocuments()).toBe(1)
    expect((await Inventories.findById(inventory._id))!.remaining).toBe(95)
  })

  it('refuse the old total when the customer adds an item during the checkout', async () => {
    const user = await CreateUser()
    const first = await CreateProduct()
    const added = await CreateProduct()
    await CreateInventory(first)
    await CreateInventory(added)
    await CreateCart(user, [{ product: first, quantity: 1 }])
    const create = Orders.create.bind(Orders) as (...values: unknown[]) => unknown
    vi.spyOn(Orders, 'create').mockImplementationOnce((async (...values: unknown[]) => {
      await Request('POST', '/customers/cart', {
        user,
        body: { products: [{ product: String(added._id), quantity: 1 }] }
      })
      return await create(...values)
    }) as never)

    expect((await Checkout(user)).status).toBe(409)

    const cart = await Carts.findOne().lean()
    const products = cart!.products.map(({ product }) => String(product))
    expect(products).toEqual([String(first._id), String(added._id)])
    expect(await Orders.countDocuments()).toBe(0)
  })
})
