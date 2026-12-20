import { describe, expect, it } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

describe('GET /admin/users', () => {
  it('lists only customers, newest first, without private fields', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const middle = await CreateUser({ createdAt: new Date('2026-02-02') })
    const oldest = await CreateUser({ createdAt: new Date('2026-02-01') })
    const newest = await CreateUser({ createdAt: new Date('2026-02-03') })

    const { status, body } = await Request('GET', '/admin/users', { user: admin })

    expect(status).toBe(200)
    expect(body.data).toEqual({
      users: [newest, middle, oldest].map((user) => ({
        _id: String(user._id),
        name: user.name,
        phoneNumber: user.phoneNumber,
        email: user.email,
        address: user.address,
        createdAt: user.createdAt.toISOString()
      })),
      meta: { total: 3, page: 1, limit: 10, totalPages: 1 }
    })
  })

  it('divides the customers into pages', async () => {
    const admin = await CreateUser({ role: 'admin' })
    for (const day of [1, 2, 3]) {
      await CreateUser({ name: `Day ${day}`, createdAt: new Date(Date.UTC(2026, 1, day)) })
    }

    const pages = []
    for (const page of [1, 2, 3]) {
      const { body } = await Request('GET', `/admin/users?limit=2&page=${page}`, { user: admin })
      expect(body.data.meta).toEqual({ total: 3, page, limit: 2, totalPages: 2 })
      pages.push(body.data.users.map(({ name }: { name: string }) => name))
    }

    expect(pages).toEqual([['Day 3', 'Day 2'], ['Day 1'], []])
  })

  it.each([
    ['part of a name', 'santo', ['Budi Santoso']],
    ['part of an email', 'rahayu@', ['Siti (R.+*)']],
    ['another letter case', 'BUDI', ['Budi Santoso']],
    ['spaces around the text', '  budi  ', ['Budi Santoso']],
    ['special characters that are in a name', '(R.+*)', ['Siti (R.+*)']],
    ['a pattern that would match every name', '.*', []],
    ['a pattern that is not complete', '(+[', []],
    ['text that nobody has', 'undefined', []],
    ['the name of an admin', 'Admin', []],
    ['empty text', '', ['Budi Santoso', 'Siti (R.+*)']],
    ['only spaces', '   ', ['Budi Santoso', 'Siti (R.+*)']]
  ])('searches for %s', async (_name, search, names) => {
    const admin = await CreateUser({ role: 'admin', name: 'Admin Budi Santoso' })
    await CreateUser({ name: 'Siti (R.+*)', email: 'rahayu@example.com', createdAt: new Date(1) })
    await CreateUser({ name: 'Budi Santoso', email: 'bs@example.com', createdAt: new Date(2) })

    const { status, body } = await Request(
      'GET',
      `/admin/users?search=${encodeURIComponent(search)}`,
      { user: admin }
    )

    expect(status).toBe(200)
    expect(body.data.users.map(({ name }: { name: string }) => name)).toEqual(names)
    expect(body.data.meta.total).toBe(names.length)
  })

  it('counts only the search results in the pages', async () => {
    const admin = await CreateUser({ role: 'admin' })
    await CreateUser({ name: 'Budi Lama', createdAt: new Date('2026-02-01') })
    await CreateUser({ name: 'Siti Rahayu', createdAt: new Date('2026-02-02') })
    await CreateUser({ name: 'Budi Baru', createdAt: new Date('2026-02-03') })

    const { body } = await Request('GET', '/admin/users?search=budi&limit=1&page=2', {
      user: admin
    })

    expect(body.data.users).toMatchObject([{ name: 'Budi Lama' }])
    expect(body.data.meta).toEqual({ total: 2, page: 2, limit: 1, totalPages: 2 })
  })
})
