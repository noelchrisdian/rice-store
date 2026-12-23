import { describe, expect, it } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

describe.each([
  ['/admin/user', 'admin'],
  ['/customers/user', 'customer']
])('GET %s', (path, role) => {
  it('gives the data of the signed-in user without the password', async () => {
    await CreateUser({ role })
    const user = await CreateUser({ role })
    await CreateUser({ role })

    const { status, body } = await Request('GET', path, { user })

    expect(status).toBe(200)
    expect(body.data).toMatchObject({
      _id: String(user._id),
      name: user.name,
      phoneNumber: user.phoneNumber,
      email: user.email,
      role,
      avatar: user.toObject().avatar
    })
    expect(body.data).not.toHaveProperty('password')
    expect(body.data).not.toHaveProperty('address')
  })

  it('replies with 404 when the user is deleted', async () => {
    const user = await CreateUser({ role })
    await Users.deleteOne({ _id: user._id })

    const { status, body } = await Request('GET', path, { user })

    expect(status).toBe(404)
    expect(body).toEqual({ data: null, code: 404, message: 'USER NOT FOUND' })
  })
})
