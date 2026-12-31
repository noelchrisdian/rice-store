import { describe, expect, it } from 'vitest'

import { AddressModel as Addresses } from '../../src/api/address/address.model.ts'
import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'
import { Checkout } from './support.ts'
import {
  CreateAddress,
  CreateCart,
  CreateInventory,
  CreateOrder,
  CreateProduct,
  CreateUser
} from '../support/data.ts'
import { InventoryModel as Inventories } from '../../src/api/inventory/inventory.model.ts'
import { midtrans } from '../support/midtrans.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const BODY = { paymentMethod: 'qris', total: 55_000 }
const UNKNOWN_ID = 'a'.repeat(24)
const STORE = { latitude: -7.505165, longitude: 110.207374 }
const OUT_OF_RANGE = 'Alamat pengiriman berada di luar jangkauan pengiriman'

const CreateShopper = async () => {
  const user = await CreateUser()
  const product = await CreateProduct({ weightPerUnit: 5 })
  const inventory = await CreateInventory(product)
  await CreateCart(user, [{ product, quantity: 1 }])
  return { user, inventory }
}

const Order = async (user: Awaited<ReturnType<typeof CreateUser>>, body?: unknown) =>
  await Request('POST', '/customers/orders', { user, body })

const ExpectNothingChanged = async (inventory: { _id: unknown }) => {
  expect((await Carts.findOne().lean())!.products).toMatchObject([{ quantity: 1 }])
  expect((await Inventories.findById(inventory._id))!.remaining).toBe(100)
  expect(await Orders.countDocuments()).toBe(0)
  expect(midtrans.create).not.toHaveBeenCalled()
}

describe('checkout with a bad request body', () => {
  it.each<[string, (id: string) => unknown]>([
    ['no body', () => undefined],
    ['no address', () => BODY],
    ['a malformed ID', () => ({ ...BODY, address: 'abc' })],
    ['a number as ID', () => ({ ...BODY, address: 123 })],
    ['no payment method', (id) => ({ ...BODY, address: id, paymentMethod: undefined })],
    ['an unknown payment method', (id) => ({ ...BODY, address: id, paymentMethod: 'midtrans' })],
    ['no total', (id) => ({ ...BODY, address: id, total: undefined })],
    ['a total as text', (id) => ({ ...BODY, address: id, total: '55000' })],
    ['an unknown field', (id) => ({ ...BODY, address: id, note: 'x' })]
  ])('rejects %s', async (_name, Body) => {
    const { user, inventory } = await CreateShopper()
    const address = await CreateAddress(user, { default: true })

    const { status, body } = await Order(user, Body(String(address._id)))

    expect(status).toBe(400)
    expect(body).toEqual({
      data: null,
      code: 400,
      message: 'INVALID DATA TYPE',
      errors: expect.arrayContaining([expect.any(String)])
    })
    await ExpectNothingChanged(inventory)
  })
})

describe('checkout with an address that cannot be used', () => {
  it('rejects an unknown address', async () => {
    const { user, inventory } = await CreateShopper()

    const { status, body } = await Order(user, { ...BODY, address: UNKNOWN_ID })

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'Alamat pengiriman tidak ditemukan' })
    await ExpectNothingChanged(inventory)
  })

  it('rejects the address of another customer', async () => {
    const { user, inventory } = await CreateShopper()
    const address = await CreateAddress(await CreateUser())

    const { status, body } = await Order(user, { ...BODY, address: String(address._id) })

    expect(status).toBe(403)
    expect(body).toEqual({ data: null, code: 403, message: 'USER NOT AUTHORIZED' })
    await ExpectNothingChanged(inventory)
  })

  it('rejects an address just over 10 km from the store', async () => {
    const { user, inventory } = await CreateShopper()
    const address = await CreateAddress(user, { ...STORE, latitude: STORE.latitude - 0.091 })

    const { status, body } = await Order(user, { ...BODY, address: String(address._id) })

    expect(status).toBe(400)
    expect(body).toEqual({ data: null, code: 400, message: OUT_OF_RANGE })
    await ExpectNothingChanged(inventory)
  })

  it('accepts an address just under 10 km from the store', async () => {
    const { user } = await CreateShopper()
    const address = await CreateAddress(user, { ...STORE, latitude: STORE.latitude - 0.089 })
    const body = { ...BODY, address: String(address._id), total: 70_000 }

    expect((await Order(user, body)).status).toBe(201)
  })

  it('reports a deleted account before the address', async () => {
    const { user, inventory } = await CreateShopper()
    await Users.deleteOne({ _id: user._id })

    const { status, body } = await Order(user, { ...BODY, address: UNKNOWN_ID })

    expect(status).toBe(404)
    expect(body.message).toBe('USER NOT FOUND')
    await ExpectNothingChanged(inventory)
  })

  it('reports the address before the empty cart', async () => {
    const user = await CreateUser()

    const { status, body } = await Order(user, { ...BODY, address: UNKNOWN_ID })

    expect(status).toBe(404)
    expect(body.message).toBe('Alamat pengiriman tidak ditemukan')
  })
})

describe('the address of an order', () => {
  it('is an exact copy of the chosen address, not of the default one', async () => {
    const { user } = await CreateShopper()
    await CreateAddress(user, { default: true })
    const chosen = {
      recipientName: 'Siti',
      phoneNumber: '+6289876543210',
      fullAddress: 'Jalan Penerima 2',
      latitude: -7.51,
      longitude: 110.21,
      notes: 'Rumah biru'
    }
    const address = await CreateAddress(user, { ...chosen, label: 'Office' })

    expect((await Order(user, { ...BODY, address: String(address._id) })).status).toBe(201)

    expect((await Orders.findOne().lean())!.shipping!.address).toEqual(chosen)
  })

  it('can be without notes', async () => {
    const { user } = await CreateShopper()
    const address = await CreateAddress(user, { notes: undefined })

    expect((await Order(user, { ...BODY, address: String(address._id) })).status).toBe(201)

    expect((await Orders.findOne().lean())!.shipping!.address!.notes).toBeUndefined()
  })

  it('is required by the database model', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()

    await expect(CreateOrder(user, product, { shipping: { address: undefined } })).rejects.toThrow(
      'shipping.address'
    )
    expect(await Orders.countDocuments()).toBe(0)
  })

  it.each([
    ['edited', 'PATCH'],
    ['deleted', 'DELETE']
  ])('stays the same when the saved address is %s', async (_name, method) => {
    const { user } = await CreateShopper()
    const admin = await CreateUser({ role: 'admin' })
    const created = await Checkout(user)
    const original = (await Orders.findOne().lean())!.shipping!.address
    const saved = (await Addresses.findOne())!
    const edited = {
      label: 'Office',
      recipientName: 'Siti',
      phoneNumber: '+6289876543210',
      fullAddress: 'Jalan Baru 3',
      latitude: -7.51,
      longitude: 110.21
    }

    const changed = await Request(method, `/customers/addresses/${saved._id}`, {
      user,
      ...(method === 'PATCH' && { body: edited })
    })

    expect(changed.status).toBe(200)
    const path = `/orders/${created.body.data.orderID}`
    for (const [viewer, url] of [
      [user, `/customers${path}`],
      [user, `/customers${path}/invoice`],
      [admin, `/admin${path}`],
      [admin, `/admin${path}/invoice`]
    ] as const) {
      const { status, body } = await Request('GET', url, { user: viewer })
      expect(status, url).toBe(200)
      expect(body.data.shipping.address, url).toEqual(original)
    }
  })
})
