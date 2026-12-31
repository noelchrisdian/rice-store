import { describe, expect, it } from 'vitest'

import { CreateUser, PASSWORD } from '../support/data.ts'
import { Form, Request } from '../support/request.ts'

const TOO_MANY = 'Terlalu banyak request, silakan coba lagi nanti'

describe('request limits for each client address', () => {
  it.each([
    ['all routes', 300, 'GET', '/reviews', '192.0.2.1'],
    ['sign-in', 10, 'POST', '/sign-in', '192.0.2.2'],
    ['sign-up', 10, 'POST', '/sign-up', '192.0.2.3'],
    ['cart updates', 50, 'PATCH', '/customers/cart', '192.0.2.4']
  ])('limits %s to %i requests', async (_name, limit, method, path, address) => {
    const user = await CreateUser()
    const options = { user, headers: { 'x-forwarded-for': address } }

    for (let sent = 0; sent < limit; sent += 1) {
      const { status } = await Request(method, path, options)
      expect(status).not.toBe(429)
    }
    const { status, body } = await Request(method, path, options)

    expect(status).toBe(429)
    expect(body).toEqual({ data: null, status: 'failed', message: TOO_MANY })
    expect((await Request(method, path, { user })).status).not.toBe(429)
  })

  it('does not limit the Midtrans webhook', async () => {
    for (let sent = 0; sent <= 300; sent += 1) {
      const { status } = await Request('POST', '/midtrans-notification', {
        headers: { 'x-forwarded-for': '192.0.2.5' }
      })
      expect(status).toBe(403)
    }
  })
})

describe('the limit for wrong current passwords', () => {
  const ChangePassword = (user: { _id: unknown; role: string }, currentPassword: string) =>
    Request('PUT', '/change-password', {
      user,
      body: { currentPassword, password: PASSWORD, confirmPassword: PASSWORD }
    })

  it('blocks an account in both requests after 10 wrong passwords', async () => {
    const user = await CreateUser()
    const other = await CreateUser()
    const { name, phoneNumber, email } = user
    const ChangeProfile = (fields: Record<string, string>) =>
      Request('PUT', '/change-profile', {
        user,
        body: Form({ name, phoneNumber, email, ...fields }, null)
      })
    const NEW_EMAIL = { email: 'new@example.com' }

    for (let sent = 0; sent < 5; sent += 1) {
      const replies = [
        await ChangePassword(user, 'wrong'),
        await ChangeProfile({ ...NEW_EMAIL, currentPassword: 'wrong' })
      ]
      expect(replies.map(({ status }) => status)).toEqual([403, 403])
    }
    const blocked = [
      await ChangePassword(user, PASSWORD),
      await ChangeProfile({ ...NEW_EMAIL, currentPassword: PASSWORD })
    ]

    for (const { status, body } of blocked) {
      expect(status).toBe(429)
      expect(body).toEqual({ data: null, status: 'failed', message: TOO_MANY })
    }
    expect((await ChangeProfile({ name: 'Siti' })).status).toBe(200)
    expect((await ChangePassword(other, PASSWORD)).status).toBe(200)
  })

  it('does not count correct passwords', async () => {
    const user = await CreateUser()

    for (let sent = 0; sent <= 10; sent += 1) {
      expect((await ChangePassword(user, PASSWORD)).status).toBe(200)
    }
  })

  it('does not let simultaneous requests pass the limit', async () => {
    const user = await CreateUser()

    const replies = await Promise.all(
      Array.from({ length: 30 }, () => ChangePassword(user, 'wrong'))
    )

    expect(replies.filter(({ status }) => status === 403)).toHaveLength(10)
  })
})
