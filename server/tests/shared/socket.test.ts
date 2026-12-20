import jwt from 'jsonwebtoken'
import { afterEach, describe, expect, it } from 'vitest'

import { GetIO } from '../../src/shared/service/socket_io.service.ts'
import { Request } from '../support/request.ts'

const CLIENT = 'http://localhost:5173'

const Cookie = (role: string, secret = process.env.JWT_SECRET!) =>
  `theme=dark; token=${jwt.sign({ id: 'a'.repeat(24), role }, secret)}`

const JoinAdmin = async (headers: Record<string, string>) => {
  const path = '/socket.io/?EIO=4&transport=polling'
  const { body } = await Request('GET', path, { headers })
  const { sid } = JSON.parse(body.slice(1)) as { sid: string }
  for (const packet of ['40', '42["join:admin"]']) {
    await Request('POST', `${path}&sid=${sid}`, {
      headers: { ...headers, 'content-type': 'text/plain' },
      body: packet
    })
  }
  return (await GetIO().in('admin').fetchSockets()).length
}

describe('admin socket room', () => {
  afterEach(() => {
    GetIO().disconnectSockets(true)
  })

  it('lets an admin join from the client', async () => {
    expect(await JoinAdmin({ origin: CLIENT, cookie: Cookie('admin') })).toBe(1)
  })

  it.each([
    ['without a cookie', { origin: CLIENT }],
    ['as a customer', { origin: CLIENT, cookie: Cookie('customer') }],
    ['with a token from another secret', { origin: CLIENT, cookie: Cookie('admin', 'other') }],
    ['with a malformed token', { origin: CLIENT, cookie: 'token=%E0%A4%A' }],
    ['from another website', { origin: 'https://other.example', cookie: Cookie('admin') }]
  ])('does not let a visitor join %s', async (_name, headers) => {
    expect(await JoinAdmin(headers as Record<string, string>)).toBe(0)
  })
})
