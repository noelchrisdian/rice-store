import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'

import { CreateInventory, CreateOrder, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

process.env.TZ = 'UTC'

const NOW = new Date('2026-03-15T03:00:00.000Z')

let admin: Awaited<ReturnType<typeof CreateUser>>
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  admin = await CreateUser({ role: 'admin' })
})

describe('GET /admin/today-orders', () => {
  it('gives 0 when there are no orders', async () => {
    const { status, body } = await Request('GET', '/admin/today-orders', { user: admin })

    expect(status).toBe(200)
    expect(body.data).toEqual({ income: 0, orders: 0 })
  })

  it.each([
    ['first', '2026-03-14T17:00:00.000Z'],
    ['last', '2026-03-15T16:59:59.999Z']
  ])('counts the payments of the WIB day at its %s millisecond', async (_name, now) => {
    vi.setSystemTime(new Date(now))
    const customer = await CreateUser()
    const product = await CreateProduct()
    for (const [paidAt, totalPrice] of [
      ['2026-03-14T16:59:59.999Z', 1],
      ['2026-03-14T17:00:00.000Z', 10],
      ['2026-03-15T16:59:59.999Z', 100],
      ['2026-03-15T17:00:00.000Z', 1000]
    ] as const) {
      await CreateOrder(customer, product, {
        totalPrice,
        payment: { status: 'settlement', paidAt: new Date(paidAt) }
      })
    }

    const { body } = await Request('GET', '/admin/today-orders', { user: admin })

    expect(body.data).toEqual({ income: 110, orders: 2 })
  })

  it('uses the day of the payment, not the day of the order', async () => {
    const customer = await CreateUser()
    const product = await CreateProduct()
    const yesterday = new Date('2026-03-14T03:00:00.000Z')
    await CreateOrder(customer, product, {
      totalPrice: 70_000,
      createdAt: yesterday,
      payment: { status: 'settlement', paidAt: NOW }
    })
    await CreateOrder(customer, product, {
      totalPrice: 90_000,
      createdAt: NOW,
      payment: { status: 'settlement', paidAt: yesterday }
    })

    const { body } = await Request('GET', '/admin/today-orders', { user: admin })

    expect(body.data).toEqual({ income: 70_000, orders: 1 })
  })

  it('counts only settlement and capture, without the shipping fee', async () => {
    const customer = await CreateUser()
    const product = await CreateProduct()
    for (const [status, totalPrice] of [
      ['settlement', 1],
      ['capture', 10],
      ['pending', 100],
      ['deny', 1000],
      ['cancel', 10_000],
      ['expire', 100_000],
      ['failure', 1_000_000]
    ] as const) {
      await CreateOrder(customer, product, {
        totalPrice,
        payment: { status, paidAt: NOW },
        shipping: { status: 'shipped', fee: 20_000 }
      })
    }

    const { body } = await Request('GET', '/admin/today-orders', { user: admin })

    expect(body.data).toEqual({ income: 11, orders: 2 })
  })
})

describe('recent records', () => {
  it.each(['/admin/recent-orders', '/admin/recent-products', '/admin/recent-users'])(
    'gives an empty list at %s when there are no records',
    async (path) => {
      const { status, body } = await Request('GET', path, { user: admin })

      expect(status).toBe(200)
      expect(body.data).toEqual([])
    }
  )

  it('gives the 5 newest orders with only the name of the customer', async () => {
    const customer = await CreateUser()
    const product = await CreateProduct()
    for (const day of [1, 2, 3, 4, 5, 6]) {
      await CreateOrder(customer, product, {
        totalPrice: day,
        createdAt: new Date(Date.UTC(2026, 1, day)),
        payment: { status: 'settlement' },
        shipping: { status: 'processing' }
      })
    }

    const { status, body } = await Request('GET', '/admin/recent-orders', { user: admin })

    expect(status).toBe(200)
    expect(body.data.map(({ totalPrice }: { totalPrice: number }) => totalPrice)).toEqual([
      6, 5, 4, 3, 2
    ])
    expect(body.data[0]).toMatchObject({
      products: [{ product: String(product._id), weightPerUnit: 5, quantity: 1 }],
      payment: { status: 'settlement' },
      shipping: { status: 'processing' }
    })
    expect(body.data[0].user).toEqual({ _id: String(customer._id), name: customer.name })
  })

  it('also gives an order of a deleted customer', async () => {
    const customer = await CreateUser()
    const order = await CreateOrder(customer, await CreateProduct())
    await Users.deleteOne({ _id: customer._id })

    const { status, body } = await Request('GET', '/admin/recent-orders', { user: admin })

    expect(status).toBe(200)
    expect(body.data).toMatchObject([{ _id: String(order._id), user: null }])
  })

  it('gives the 3 newest products with their stock', async () => {
    for (const day of [1, 2, 3, 4]) {
      const product = await CreateProduct({
        name: `Beras hari ${day}`,
        weightPerUnit: 5,
        createdAt: new Date(Date.UTC(2026, 1, day))
      })
      await CreateInventory(product, { quantity: day * 10 })
    }

    const { status, body } = await Request('GET', '/admin/recent-products', { user: admin })

    expect(status).toBe(200)
    expect(
      body.data.map(({ name, stockKg }: { name: string; stockKg: number }) => [name, stockKg])
    ).toEqual([
      ['Beras hari 4', 40],
      ['Beras hari 3', 30],
      ['Beras hari 2', 20]
    ])
  })

  it('gives the 5 newest customers without private fields', async () => {
    const customers = []
    for (const day of [1, 2, 3, 4, 5, 6]) {
      customers.push(await CreateUser({ createdAt: new Date(Date.UTC(2026, 1, day)) }))
    }

    const { status, body } = await Request('GET', '/admin/recent-users', { user: admin })

    expect(status).toBe(200)
    expect(body.data).toEqual(
      customers
        .reverse()
        .slice(0, 5)
        .map((customer) => ({
          _id: String(customer._id),
          name: customer.name,
          phoneNumber: customer.phoneNumber,
          avatar: customer.toObject().avatar
        }))
    )
  })
})

describe('GET /admin/user-stats', () => {
  it('gives 0 when there are only admins', async () => {
    const { status, body } = await Request('GET', '/admin/user-stats', { user: admin })

    expect(status).toBe(200)
    expect(body.data).toEqual({ newThisMonth: 0, total: 0 })
  })

  it.each([
    ['first', '2026-02-28T17:00:00.000Z'],
    ['last', '2026-03-31T16:59:59.999Z']
  ])('counts the new customers of the WIB month at its %s millisecond', async (_name, now) => {
    vi.setSystemTime(new Date(now))
    await CreateUser({ createdAt: new Date('2026-02-15T03:00:00.000Z') })
    await CreateUser({ createdAt: new Date('2026-02-28T16:59:59.999Z') })
    await CreateUser({ createdAt: new Date('2026-02-28T17:00:00.000Z') })

    const { body } = await Request('GET', '/admin/user-stats', { user: admin })

    expect(body.data).toEqual({ newThisMonth: 1, total: 3 })
  })

  it('starts the month at 00:00 WIB on a server with daylight saving time', async () => {
    vi.stubEnv('TZ', 'America/New_York')
    onTestFinished(() => {
      vi.unstubAllEnvs()
    })
    vi.setSystemTime(new Date('2026-03-31T03:00:00.000Z'))
    await CreateUser({ createdAt: new Date('2026-02-28T17:00:00.000Z') })

    const { body } = await Request('GET', '/admin/user-stats', { user: admin })

    expect(body.data.newThisMonth).toBe(1)
  })
})
