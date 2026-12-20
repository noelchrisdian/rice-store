import { compare } from 'bcrypt'
import { describe, expect, it, vi } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { Form, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const FIELDS = {
  name: 'Budi Santoso',
  phoneNumber: '+6281234567890',
  email: 'budi@example.com',
  password: 'sign-up-password',
  confirmPassword: 'sign-up-password',
  address: 'Jalan Melati 1'
}

describe('POST /sign-up', () => {
  it('creates a customer with the default avatar and a hashed password', async () => {
    const { status, body } = await Request('POST', '/sign-up', { body: Form(FIELDS, null) })

    const user = await Users.findOne().orFail()
    const saved = {
      name: FIELDS.name,
      phoneNumber: FIELDS.phoneNumber,
      email: FIELDS.email,
      address: FIELDS.address,
      role: 'customer',
      avatar: {
        imageURL: 'http://images.test/default-avatar.png',
        imagePublicID: 'default-avatar'
      }
    }
    expect(status).toBe(201)
    expect(body).toMatchObject({ data: saved, code: 201, message: 'Sign up successful' })
    expect(user.toObject()).toMatchObject(saved)
    expect(user.password).toMatch(/^\$2b\$12\$/)
    expect(await compare(FIELDS.password, user.password)).toBe(true)
    expect(JSON.stringify(body)).not.toContain(user.password)
    expect(JSON.stringify(body)).not.toContain(FIELDS.password)
    expect(body.data).not.toHaveProperty('password')
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('saves the uploaded image as the avatar', async () => {
    const { status } = await Request('POST', '/sign-up', { body: Form(FIELDS) })

    expect(status).toBe(201)
    expect(images.upload).toHaveBeenCalledExactlyOnceWith('rice-store/avatar', Buffer.from('image'))
    expect((await Users.findOne().orFail()).toObject().avatar).toEqual({
      imageURL: 'http://images.test/rice-store/avatar/1.png',
      imagePublicID: 'rice-store/avatar/1'
    })
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it('saves the email in lower case', async () => {
    const { status } = await Request('POST', '/sign-up', {
      body: Form({ ...FIELDS, email: 'Budi@Example.COM' }, null)
    })

    expect(status).toBe(201)
    expect((await Users.findOne().orFail()).email).toBe('budi@example.com')
  })

  it.each([5, 255])('accepts a name and an address of %i characters', async (length) => {
    const text = 'a'.repeat(length)

    const { status } = await Request('POST', '/sign-up', {
      body: Form({ ...FIELDS, name: text, address: text }, null)
    })

    expect(status).toBe(201)
    expect(await Users.countDocuments({ name: text, address: text })).toBe(1)
  })

  it.each([
    ['a name of 4 characters', { name: 'a'.repeat(4) }],
    ['a name of only spaces', { name: ' '.repeat(5) }],
    ['a name of 256 characters', { name: 'a'.repeat(256) }],
    ['an address of 4 characters', { address: 'a'.repeat(4) }],
    ['an address of only spaces', { address: ' '.repeat(5) }],
    ['an address of 256 characters', { address: 'a'.repeat(256) }],
    ['a password of 4 characters', { password: 'abcd', confirmPassword: 'abcd' }],
    ['an email without a domain', { email: 'budi@' }],
    ['an email without @', { email: 'budi.example.com' }],
    ['a phone number without a country code', { phoneNumber: '081234567890' }],
    ['a phone number with letters', { phoneNumber: '+62812abc7890' }],
    ['a phone number of 16 digits', { phoneNumber: '+6281234567890123' }],
    ['the role admin', { role: 'admin' }],
    ['an unknown field', { nickname: 'Budi' }]
  ])('rejects %s', async (_name, fields) => {
    const { status, body } = await Request('POST', '/sign-up', {
      body: Form({ ...FIELDS, ...fields } as Record<string, string>)
    })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Users.countDocuments()).toBe(0)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it.each(Object.keys(FIELDS))('rejects a missing %s', async (field) => {
    const { status, body } = await Request('POST', '/sign-up', {
      body: { ...FIELDS, [field]: undefined }
    })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Users.countDocuments()).toBe(0)
  })

  it('rejects two passwords that are not equal', async () => {
    const { status, body } = await Request('POST', '/sign-up', {
      body: Form({ ...FIELDS, confirmPassword: 'other-password' })
    })

    expect(status).toBe(400)
    expect(body.message).toBe('PASSWORD NOT MATCH')
    expect(await Users.countDocuments()).toBe(0)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it.each([
    ['email', { email: FIELDS.email }, FIELDS.email, 'EMAIL EXISTED'],
    ['email in another letter case', { email: FIELDS.email }, 'BUDI@example.com', 'EMAIL EXISTED'],
    ['phone number', { phoneNumber: FIELDS.phoneNumber }, FIELDS.email, 'PHONE NUMBER EXISTED']
  ])('rejects an existing %s', async (_name, existing, email, message) => {
    await CreateUser(existing)

    const { status, body } = await Request('POST', '/sign-up', { body: Form({ ...FIELDS, email }) })

    expect(status).toBe(400)
    expect(body).toEqual({ data: null, code: 400, message })
    expect(await Users.countDocuments()).toBe(1)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it.each([
    ['phone number', { email: 'other@example.com' }, 'PHONE NUMBER EXISTED'],
    ['email', { phoneNumber: '+6281234567899' }, 'EMAIL EXISTED']
  ])(
    'creates one account for simultaneous requests with the same %s',
    async (_name, other, message) => {
      let waiting = 0
      const { promise, resolve } = Promise.withResolvers<void>()
      images.upload.mockImplementation(async () => {
        waiting += 1
        const id = `image-${waiting}`
        if (waiting === 2) resolve()
        await promise
        return { secure_url: `http://images.test/${id}.png`, public_id: id }
      })

      const replies = await Promise.all([
        Request('POST', '/sign-up', { body: Form(FIELDS) }),
        Request('POST', '/sign-up', { body: Form({ ...FIELDS, ...other }) })
      ])

      expect(replies.map(({ status }) => status).sort()).toEqual([201, 400])
      expect(replies.find(({ status }) => status === 400)!.body.message).toBe(message)
      expect(await Users.countDocuments()).toBe(1)
    }
  )

  it('creates no account when the image upload fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    images.upload.mockRejectedValue(new Error('Cloudinary is not available'))

    const { status } = await Request('POST', '/sign-up', { body: Form(FIELDS) })

    expect(status).toBe(500)
    expect(await Users.countDocuments()).toBe(0)
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it.each([
    ['deletes the uploaded image when the save fails', false],
    ['reports the failed save, not the failed image cleanup', true]
  ])('%s', async (_name, cleanupFails) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    images.upload.mockImplementation(async () => {
      await CreateUser({ phoneNumber: FIELDS.phoneNumber })
      return { secure_url: 'http://images.test/new.png', public_id: 'new-image' }
    })
    if (cleanupFails) images.destroy.mockRejectedValue(new Error('Cloudinary is not available'))

    const { status, body } = await Request('POST', '/sign-up', { body: Form(FIELDS) })

    expect(status).toBe(400)
    expect(body.message).toBe('PHONE NUMBER EXISTED')
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('new-image')
    expect(await Users.countDocuments({ email: FIELDS.email })).toBe(0)
  })
})
