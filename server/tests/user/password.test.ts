import { describe, expect, it } from 'vitest'

import { CreateUser, PASSWORD } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const BODY = {
  currentPassword: PASSWORD,
  password: 'new-password',
  confirmPassword: 'new-password'
}

describe('PUT /change-password', () => {
  it.each(['admin', 'customer'])(
    'saves the new password of the signed-in %s as a hash, and only the new one signs in',
    async (role) => {
      const user = await CreateUser({ role })
      const other = await CreateUser({ role })

      const { status, body } = await Request('PUT', '/change-password', { user, body: BODY })

      const saved = (await Users.findById(user._id).orFail()).toObject()
      expect(status).toBe(200)
      expect(body).toEqual({ data: {}, code: 200, message: 'Password has been updated' })
      expect(saved.password).toMatch(/^\$2b\$12\$/)
      expect(saved).toEqual({
        ...user.toObject(),
        password: saved.password,
        updatedAt: saved.updatedAt
      })
      expect((await Users.findById(other._id).orFail()).toObject()).toEqual(other.toObject())
      const signIns = await Promise.all(
        [BODY.password, PASSWORD].map((password) =>
          Request('POST', '/sign-in', { body: { phoneNumber: user.phoneNumber, password } })
        )
      )
      expect(signIns.map((reply) => reply.status)).toEqual([200, 401])
    }
  )

  it.each([
    ['a wrong current password', { currentPassword: 'wrong' }, 403, 'CURRENT PASSWORD INCORRECT'],
    ['no current password', { currentPassword: undefined }, 400, 'INVALID DATA TYPE'],
    ['a new password of 4 characters', { password: 'abcd', confirmPassword: 'abcd' }, 400, 'INVALID DATA TYPE'],
    ['two different new passwords', { confirmPassword: 'other-password' }, 400, 'PASSWORD NOT MATCH'],
    ['another field', { name: 'Siti' }, 400, 'INVALID DATA TYPE']
  ])('rejects %s and changes nothing', async (_name, fields, code, message) => {
    const user = await CreateUser()

    const { status, body } = await Request('PUT', '/change-password', {
      user,
      body: { ...BODY, ...fields }
    })

    expect(status).toBe(code)
    expect(body.message).toBe(message)
    expect((await Users.findById(user._id).orFail()).toObject()).toEqual(user.toObject())
  })

  it('needs a session', async () => {
    expect((await Request('PUT', '/change-password', { body: BODY })).status).toBe(401)
  })

  it('replies with 404 when the user is deleted', async () => {
    const user = await CreateUser()
    await Users.deleteOne({ _id: user._id })

    const { status, body } = await Request('PUT', '/change-password', { user, body: BODY })

    expect(status).toBe(404)
    expect(body.message).toBe('USER NOT FOUND')
  })
})
