import { beforeEach, describe, expect, it } from 'vitest'

import { CreateOrder, CreateProduct, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

type Reply = { body: { data: { orders: { _id: string }[] } } }

const GetIDs = ({ body }: Reply) => body.data.orders.map(({ _id }) => _id)

describe.each([
  ['/customers/orders', 'customer'],
  ['/admin/orders', 'admin']
])('GET %s', (path, role) => {
  it('returns the newest orders first, in pages', async () => {
    const customer = await CreateUser()
    const user = role === 'admin' ? await CreateUser({ role }) : customer
    const product = await CreateProduct()
    const middle = await CreateOrder(customer, product, { createdAt: new Date('2026-03-02') })
    const oldest = await CreateOrder(customer, product, { createdAt: new Date('2026-03-01') })
    const newest = await CreateOrder(customer, product, { createdAt: new Date('2026-03-03') })

    const first = await Request('GET', `${path}?limit=2`, { user })
    const second = await Request('GET', `${path}?limit=2&page=2`, { user })
    const third = await Request('GET', `${path}?limit=2&page=3`, { user })

    expect(first.status).toBe(200)
    expect(first.body.message).toBe('Orders fetched successfully')
    expect(GetIDs(first)).toEqual([String(newest._id), String(middle._id)])
    expect(first.body.data.meta).toEqual({ total: 3, page: 1, limit: 2, totalPages: 2 })
    expect(GetIDs(second)).toEqual([String(oldest._id)])
    expect(GetIDs(third)).toEqual([])
    expect(third.body.data.meta).toEqual({ total: 3, page: 3, limit: 2, totalPages: 2 })
  })

  it('rejects an incorrect page size', async () => {
    const user = await CreateUser({ role })

    expect((await Request('GET', `${path}?limit=101`, { user })).status).toBe(400)
  })
})

describe('GET /customers/orders', () => {
  it('returns only the orders of the customer, also with a filter', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const own = await CreateOrder(user, product)
    await CreateOrder(await CreateUser(), product)

    const all = await Request('GET', '/customers/orders', { user })
    const filtered = await Request('GET', '/customers/orders?status=pending&range=today', { user })

    expect(GetIDs(all)).toEqual([String(own._id)])
    expect(all.body.data.meta.total).toBe(1)
    expect(GetIDs(filtered)).toEqual([String(own._id)])
  })
})

describe('the status filter', () => {
  const STATES = {
    pending: ['pending', 'pending'],
    reversed: ['deny', 'shipped'],
    cancelled: ['cancel', 'cancelled'],
    expired: ['expire', 'cancelled'],
    failure: ['failure', 'cancelled'],
    settled: ['settlement', 'processing'],
    captured: ['capture', 'processing'],
    shipped: ['settlement', 'shipped'],
    delivered: ['settlement', 'delivered']
  }

  it.each([
    ['pending', ['pending']],
    ['failed', ['reversed', 'cancelled', 'expired', 'failure']],
    ['processing', ['settled', 'captured']],
    ['shipped', ['shipped']],
    ['delivered', ['delivered']],
    ['unknown', Object.keys(STATES)]
  ])('%s', async (filter, expected) => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const names = new Map<string, string>()
    for (const [name, [payment, shipping]] of Object.entries(STATES)) {
      const order = await CreateOrder(user, product, {
        payment: { status: payment },
        shipping: { status: shipping }
      })
      names.set(String(order._id), name)
    }

    const reply = await Request('GET', `/customers/orders?status=${filter}`, { user })

    const found = GetIDs(reply).map((id) => names.get(id))
    expect(found.sort()).toEqual([...expected].sort())
    expect(reply.body.data.meta.total).toBe(expected.length)
  })
})

describe('the customer search of GET /admin/orders', () => {
  beforeEach(async () => {
    const product = await CreateProduct()
    for (const name of ['Budi Santoso', 'Siti .*( Rahma', 'Deleted Budi']) {
      await CreateOrder(await CreateUser({ name }), product)
    }
    await Users.deleteOne({ name: 'Deleted Budi' })
  })

  it.each([
    ['a part of the name', 'ntos', ['Budi Santoso']],
    ['other letter case', 'bUDI', ['Budi Santoso']],
    ['spaces around it', '  budi  ', ['Budi Santoso']],
    ['special characters as plain text', '.*(', ['Siti .*( Rahma']],
    ['no match', 'Joko', []]
  ])('handles %s', async (_name, search, expected) => {
    const user = await CreateUser({ role: 'admin' })
    const path = `/admin/orders?search=${encodeURIComponent(search)}`

    const { status, body } = await Request('GET', path, { user })

    expect(status).toBe(200)
    expect(body.data.orders.map((order: { user: { name: string } }) => order.user.name)).toEqual(
      expected
    )
    expect(body.data.meta.total).toBe(expected.length)
  })

  it('shows all orders without a search, also of a deleted customer', async () => {
    const user = await CreateUser({ role: 'admin' })

    const { body } = await Request('GET', '/admin/orders', { user })

    const names = body.data.orders.map(
      (order: { user: { name: string } | null }) => order.user && order.user.name
    )
    expect(names).toHaveLength(3)
    expect(names).toEqual(expect.arrayContaining(['Budi Santoso', 'Siti .*( Rahma', null]))
  })

  it('works together with the status and the range', async () => {
    const user = await CreateUser({ role: 'admin' })
    const customer = (await Users.findOne({ name: 'Budi Santoso' }))!
    const product = await CreateProduct()
    const payment = { status: 'settlement' }
    const shipping = { status: 'shipped' }
    const wanted = await CreateOrder(customer, product, { payment, shipping })
    await CreateOrder(customer, product, { payment, shipping, createdAt: new Date('2020-01-01') })
    await CreateOrder(await CreateUser(), product, { payment, shipping })

    const path = '/admin/orders?search=budi&status=shipped&range=today'
    expect(GetIDs(await Request('GET', path, { user }))).toEqual([String(wanted._id)])
  })
})
