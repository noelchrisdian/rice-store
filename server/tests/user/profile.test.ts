import { describe, expect, it } from 'vitest'

import { CreateUser, PASSWORD } from '../support/data.ts'
import { Form, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const FIELDS = {
  name: 'Siti Rahayu',
  phoneNumber: '+6281234567890',
  email: 'siti@example.com'
}
const BODY = { ...FIELDS, currentPassword: PASSWORD }

describe('PUT /change-profile', () => {
  it.each(['admin', 'customer'])(
    'changes only the signed-in %s and keeps the password, role and avatar',
    async (role) => {
      const user = await CreateUser({ role })
      const other = await CreateUser({ role })

      const { status, body } = await Request('PUT', '/change-profile', {
        user,
        body: Form(BODY, null)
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

  it.each([
    ['phone number', { phoneNumber: '+6281234567899' }],
    ['email', { email: 'new@example.com' }]
  ])('needs the current password for a new %s', async (_name, fields) => {
    const user = await CreateUser(FIELDS)
    const Send = (password: object) =>
      Request('PUT', '/change-profile', {
        user,
        body: Form({ ...FIELDS, name: 'Siti', ...fields, ...password })
      })

    const rejected = await Promise.all([Send({}), Send({ currentPassword: 'wrong' })])

    for (const { status, body } of rejected) {
      expect(status).toBe(403)
      expect(body.message).toBe('CURRENT PASSWORD INCORRECT')
    }
    expect(images.upload).not.toHaveBeenCalled()
    expect((await Users.findById(user._id).orFail()).toObject()).toEqual(user.toObject())

    expect((await Send({ currentPassword: PASSWORD })).status).toBe(200)
    expect((await Users.findById(user._id).orFail()).toObject()).toMatchObject({
      name: 'Siti',
      ...fields,
      password: user.password
    })
  })

  it('does not need the current password for a new name and photo', async () => {
    const user = await CreateUser(FIELDS)

    const { status } = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...FIELDS, name: 'Siti' })
    })

    expect(status).toBe(200)
    expect((await Users.findById(user._id).orFail()).name).toBe('Siti')
  })

  it.each([
    ['a name of only spaces', { name: '   ' }],
    ['a profile address', { address: 'Jalan Mawar 2' }],
    ['an invalid email', { email: 'siti@' }],
    ['an invalid phone number', { phoneNumber: '081234567890' }],
    ['a new password', { password: 'new-password', confirmPassword: 'new-password' }],
    ['a role', { role: 'admin' }],
    ['the ID of a user', { _id: 'a'.repeat(24) }]
  ])('rejects %s and changes nothing', async (_name, fields) => {
    const user = await CreateUser()

    const { status, body } = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...BODY, ...fields } as Record<string, string>, null)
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
      body: Form({ ...BODY, ...fields }, null)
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
      body: Form(BODY, null)
    })

    expect(status).toBe(404)
    expect(body.message).toBe('USER NOT FOUND')
    expect(await Users.countDocuments()).toBe(0)
  })
})
