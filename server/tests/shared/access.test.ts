import jwt from 'jsonwebtoken'
import { describe, expect, it } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

const SIGN_IN_AGAIN = 'AUTHENTICATION FAILED, PLEASE SIGN IN AGAIN'

describe('sign-in and roles', () => {
  it.each(['/me', '/admin/orders', '/customers/orders'])(
    'rejects %s without a cookie',
    async (path) => {
      const { status, body } = await Request('GET', path)

      expect(status).toBe(401)
      expect(body).toEqual({ data: null, code: 401, message: SIGN_IN_AGAIN })
    }
  )

  it.each([
    ['malformed', () => 'not-a-token'],
    ['signed with another secret', (id: string) => jwt.sign({ id, role: 'admin' }, 'other-secret')],
    [
      'expired',
      (id: string) => jwt.sign({ id, role: 'admin' }, process.env.JWT_SECRET!, { expiresIn: -1 })
    ],
    ['unsigned', (id: string) => jwt.sign({ id, role: 'admin' }, '', { algorithm: 'none' })],
    [
      'changed after signing',
      (id: string) => {
        const [header, , signature] = jwt
          .sign({ id, role: 'customer' }, process.env.JWT_SECRET!)
          .split('.')
        const payload = Buffer.from(JSON.stringify({ id, role: 'admin' })).toString('base64url')
        return `${header}.${payload}.${signature}`
      }
    ]
  ])('rejects a token that is %s', async (_name, token) => {
    const admin = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('GET', '/admin/orders', {
      headers: { cookie: `token=${token(String(admin._id))}` }
    })

    expect(status).toBe(401)
    expect(body.message).toBe(SIGN_IN_AGAIN)
  })

  it.each([
    ['customer', '/admin/orders', 'ONLY ADMINISTRATORS'],
    ['admin', '/customers/orders', 'ONLY CUSTOMERS']
  ])('does not let a %s use %s', async (role, path, message) => {
    const user = await CreateUser({ role })

    const { status, body } = await Request('GET', path, { user })

    expect(status).toBe(403)
    expect(body.message).toBe(message)
  })
})
