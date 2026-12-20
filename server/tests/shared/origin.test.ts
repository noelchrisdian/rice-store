import { describe, expect, it } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const CLIENT = 'http://localhost:5173'
const OTHER = 'https://other.example'

describe('requests from other websites', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'rejects a %s from another website',
    async (method) => {
      const user = await CreateUser()

      const { status, body } = await Request(method, '/customers/cart', {
        user,
        headers: { origin: OTHER }
      })

      expect(status).toBe(403)
      expect(body.message).toBe('ORIGIN NOT ALLOWED')
    }
  )

  it('rejects the change before it is saved', async () => {
    const user = await CreateUser({ name: 'Before' })

    await Request('PUT', '/change-profile', {
      user,
      body: { name: 'After change' },
      headers: { origin: OTHER }
    })

    expect((await Users.findById(user._id))?.name).toBe('Before')
  })

  it('rejects the origin "null" of a sandboxed page', async () => {
    const { status } = await Request('POST', '/sign-out', { headers: { origin: 'null' } })

    expect(status).toBe(403)
  })

  it('accepts a write from the client and permits its cookies', async () => {
    const { status, headers } = await Request('POST', '/sign-out', { headers: { origin: CLIENT } })

    expect(status).toBe(200)
    expect(headers.get('access-control-allow-origin')).toBe(CLIENT)
    expect(headers.get('access-control-allow-credentials')).toBe('true')
  })

  it('accepts a write without an origin, such as from a server', async () => {
    const { status } = await Request('POST', '/sign-out')

    expect(status).toBe(200)
  })

  it('does not permit another website to read a reply', async () => {
    const { status, headers } = await Request('GET', '/products', { headers: { origin: OTHER } })

    expect(status).toBe(200)
    expect(headers.get('access-control-allow-origin')).toBe(CLIENT)
  })
})
