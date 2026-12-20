import { describe, expect, it } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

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
