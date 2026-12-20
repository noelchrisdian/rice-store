import { describe, expect, it } from 'vitest'

import { CreateUser, PASSWORD } from '../support/data.ts'
import { Form, Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const FIELDS = {
  name: 'Siti Rahayu',
  phoneNumber: '+6281234567890',
  email: 'siti@example.com',
  address: 'Jalan Mawar 2'
}

describe('PUT /change-profile', () => {
  it.each(['admin', 'customer'])(
    'changes only the signed-in %s and keeps the password, role and avatar',
    async (role) => {
      const user = await CreateUser({ role })
      const other = await CreateUser({ role })

      const { status, body } = await Request('PUT', '/change-profile', {
        user,
        body: Form(FIELDS, null)
      })

      const saved = (await Users.findById(user._id).orFail()).toObject()
      expect(status).toBe(200)
      expect(body).toMatchObject({
        data: { _id: String(user._id), ...FIELDS, role },
        code: 200,
        message: 'User Siti Rahayu has been updated'
      })
      expect(body.data).not.toHaveProperty('password')
      expect(saved).toEqual({ ...user.toObject(), ...FIELDS, updatedAt: saved.updatedAt })
      expect((await Users.findById(other._id).orFail()).toObject()).toEqual(other.toObject())
    }
  )

  it('saves a new password as a hash, and only the new password signs in', async () => {
    const user = await CreateUser()
    const password = 'new-password'

    const { status, body } = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...FIELDS, password, confirmPassword: password }, null)
    })

    expect(status).toBe(200)
    expect(body.data).not.toHaveProperty('password')
    expect((await Users.findById(user._id).orFail()).password).toMatch(/^\$2b\$12\$/)
    const signIns = await Promise.all(
      [password, PASSWORD].map((value) =>
        Request('POST', '/sign-in', { body: { phoneNumber: FIELDS.phoneNumber, password: value } })
      )
    )
    expect(signIns.map((reply) => reply.status)).toEqual([200, 401])
  })

  it.each([
    ['only a password', { password: 'new-password' }],
    ['only a password confirmation', { confirmPassword: 'new-password' }],
    [
      'two passwords that are not equal',
      { password: 'new-password', confirmPassword: 'other-password' }
    ]
  ])('rejects %s and changes nothing', async (_name, passwords) => {
    const user = await CreateUser()

    const { status, body } = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...FIELDS, ...passwords } as Record<string, string>, null)
    })

    expect(status).toBe(400)
    expect(body.message).toBe('PASSWORD NOT MATCH')
    expect((await Users.findById(user._id).orFail()).toObject()).toEqual(user.toObject())
  })

  it.each([
    ['a short name', { name: 'abcd' }],
    ['a long address', { address: 'a'.repeat(256) }],
    ['an invalid email', { email: 'siti@' }],
    ['an invalid phone number', { phoneNumber: '081234567890' }],
    ['an empty password', { password: '', confirmPassword: '' }],
    ['a role', { role: 'admin' }],
    ['the ID of a user', { _id: 'a'.repeat(24) }]
  ])('rejects %s and changes nothing', async (_name, fields) => {
    const user = await CreateUser()

    const { status, body } = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...FIELDS, ...fields } as Record<string, string>, null)
    })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect((await Users.findById(user._id).orFail()).toObject()).toEqual(user.toObject())
  })

  it.each([
    ['email', { email: 'other@example.com' }, 'EMAIL EXISTED'],
    ['email in another letter case', { email: 'OTHER@Example.com' }, 'EMAIL EXISTED'],
    ['phone number', { phoneNumber: '+6281234567899' }, 'PHONE NUMBER EXISTED']
  ])('rejects the %s of another user', async (_name, fields, message) => {
    const user = await CreateUser()
    await CreateUser({ email: 'other@example.com', phoneNumber: '+6281234567899' })

    const { status, body } = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...FIELDS, ...fields }, null)
    })

    expect(status).toBe(400)
    expect(body).toEqual({ data: null, code: 400, message })
    expect((await Users.findById(user._id).orFail()).toObject()).toEqual(user.toObject())
  })

  it('lets users keep their phone number and their email in another letter case', async () => {
    const user = await CreateUser({ phoneNumber: FIELDS.phoneNumber, email: FIELDS.email })

    const { status } = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...FIELDS, email: 'Siti@Example.COM' }, null)
    })

    expect(status).toBe(200)
    expect((await Users.findById(user._id).orFail()).toObject()).toMatchObject(FIELDS)
  })

  it('replies with 404 when the user is deleted', async () => {
    const user = await CreateUser()
    await Users.deleteOne({ _id: user._id })

    const { status, body } = await Request('PUT', '/change-profile', {
      user,
      body: Form(FIELDS, null)
    })

    expect(status).toBe(404)
    expect(body.message).toBe('USER NOT FOUND')
    expect(await Users.countDocuments()).toBe(0)
  })
})
