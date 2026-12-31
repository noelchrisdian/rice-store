import { describe, expect, it, vi } from 'vitest'

import { CreateUser, PASSWORD } from '../support/data.ts'
import { ErrorLogModel as ErrorLogs } from '../../src/shared/service/error_log.service.ts'
import { Form, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const FIELDS = {
  name: 'Siti Rahayu',
  phoneNumber: '+6281234567890',
  email: 'siti@example.com'
}
const BODY = { ...FIELDS, currentPassword: PASSWORD }
const NEW_AVATAR = {
  imageURL: 'http://images.test/rice-store/avatar/1.png',
  imagePublicID: 'rice-store/avatar/1'
}
const OLD_AVATAR = { imageURL: 'http://images.test/old.png', imagePublicID: 'old-image' }

describe('the image of PUT /change-profile', () => {
  it('replaces the avatar and deletes the old image', async () => {
    const user = await CreateUser({ avatar: OLD_AVATAR })

    const { status, body } = await Request('PUT', '/change-profile', { user, body: Form(BODY) })

    expect(status).toBe(200)
    expect(body.data.avatar).toEqual(NEW_AVATAR)
    expect((await Users.findById(user._id).orFail()).toObject().avatar).toEqual(NEW_AVATAR)
    expect(images.upload).toHaveBeenCalledExactlyOnceWith('rice-store/avatar', Buffer.from('image'))
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('old-image')
  })

  it('does not delete the default avatar, which other users share', async () => {
    const user = await CreateUser({
      avatar: {
        imageURL: 'http://images.test/default-avatar.png',
        imagePublicID: 'default-avatar'
      }
    })

    const { status } = await Request('PUT', '/change-profile', { user, body: Form(BODY) })

    expect(status).toBe(200)
    expect((await Users.findById(user._id).orFail()).toObject().avatar).toEqual(NEW_AVATAR)
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it('saves the profile when the old image cannot be deleted', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const user = await CreateUser({ avatar: OLD_AVATAR })
    images.destroy.mockRejectedValue(new Error('Cloudinary is not available'))

    const { status } = await Request('PUT', '/change-profile', { user, body: Form(BODY) })

    expect(status).toBe(200)
    expect((await Users.findById(user._id).orFail()).toObject()).toMatchObject({
      ...FIELDS,
      avatar: NEW_AVATAR
    })
    await vi.waitFor(async () =>
      expect(await ErrorLogs.find({ reference: 'old-image' }).lean()).toMatchObject([
        { source: 'IMAGE DELETION', message: 'Cloudinary is not available' }
      ])
    )
  })

  it('changes nothing when the upload fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const user = await CreateUser({ avatar: OLD_AVATAR })
    images.upload.mockRejectedValue(new Error('Cloudinary is not available'))

    const { status } = await Request('PUT', '/change-profile', { user, body: Form(BODY) })

    expect(status).toBe(500)
    expect((await Users.findById(user._id).orFail()).toObject()).toEqual(user.toObject())
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it.each([
    ['deletes only the new image when the save fails', false],
    ['reports the failed save, not the failed image cleanup', true]
  ])('%s', async (_name, cleanupFails) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const user = await CreateUser({ avatar: OLD_AVATAR })
    images.upload.mockImplementation(async () => {
      await CreateUser({ phoneNumber: FIELDS.phoneNumber })
      return { secure_url: 'http://images.test/new.png', public_id: 'new-image' }
    })
    if (cleanupFails) images.destroy.mockRejectedValue(new Error('Cloudinary is not available'))

    const { status, body } = await Request('PUT', '/change-profile', { user, body: Form(BODY) })

    expect(status).toBe(400)
    expect(body.message).toBe('PHONE NUMBER EXISTED')
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('new-image')
    expect((await Users.findById(user._id).orFail()).toObject()).toEqual(user.toObject())
  })

  it.each([
    ['phone number', { email: 'other@example.com' }, 'PHONE NUMBER EXISTED'],
    ['email', { phoneNumber: '+6281234567899' }, 'EMAIL EXISTED']
  ])('lets only one of two simultaneous users take the same %s', async (_name, other, message) => {
    const users = [await CreateUser(), await CreateUser()]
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
      Request('PUT', '/change-profile', { user: users[0], body: Form(BODY) }),
      Request('PUT', '/change-profile', { user: users[1], body: Form({ ...BODY, ...other }) })
    ])

    expect(replies.map(({ status }) => status).sort()).toEqual([200, 400])
    const rejected = replies.findIndex(({ status }) => status === 400)
    expect(replies[rejected]!.body.message).toBe(message)
    expect((await Users.findById(users[rejected]!._id).orFail()).toObject()).toEqual(
      users[rejected]!.toObject()
    )
  })

  it('is not uploaded when the change is rejected', async () => {
    const user = await CreateUser()
    await CreateUser({ email: FIELDS.email })
    const deleted = await CreateUser()
    await Users.deleteOne({ _id: deleted._id })

    const existingEmail = await Request('PUT', '/change-profile', { user, body: Form(BODY) })
    const wrongPassword = await Request('PUT', '/change-profile', {
      user,
      body: Form({ ...BODY, email: 'new@example.com', currentPassword: 'wrong' })
    })
    const deletedUser = await Request('PUT', '/change-profile', {
      user: deleted,
      body: Form(BODY)
    })

    expect([existingEmail.status, wrongPassword.status, deletedUser.status]).toEqual([400, 403, 404])
    expect(images.upload).not.toHaveBeenCalled()
  })
})
