import { describe, expect, it } from 'vitest'

import { CreateUser } from '../support/data.ts'
import { Form, ImagesForm, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'

const FIELDS = { name: 'Beras Upload', sizes: '[{"weightPerUnit":5,"price":50000}]' }
const MB = 1024 * 1024

describe('image uploads', () => {
  it('sends the file that it received to Cloudinary', async () => {
    const user = await CreateUser({ role: 'admin' })
    const file = new File(['file content'], 'a.webp', { type: 'image/webp' })

    const { status } = await Request('POST', '/admin/products', {
      user,
      body: ImagesForm(FIELDS, [file])
    })

    expect(status).toBe(201)
    expect(images.upload).toHaveBeenCalledExactlyOnceWith(
      'rice-store/products',
      Buffer.from('file content')
    )
  })

  it('accepts a file just below 10 MB', async () => {
    const user = await CreateUser({ role: 'admin' })
    const file = new File([new Uint8Array(10 * MB - 1)], 'a.png', { type: 'image/png' })

    expect(
      (await Request('POST', '/admin/products', { user, body: ImagesForm(FIELDS, [file]) })).status
    ).toBe(201)
  })

  it.each([
    [
      'a file above 10 MB',
      () =>
        ImagesForm(FIELDS, [
          new File([new Uint8Array(10 * MB + 1)], 'a.png', { type: 'image/png' })
        ]),
      413,
      'FILE TOO LARGE'
    ],
    [
      'a file that is not an image',
      () => ImagesForm(FIELDS, [new File(['text'], 'a.pdf', { type: 'application/pdf' })]),
      400,
      'INVALID FILE FORMAT'
    ],
    ['a file in an unknown field', () => Form(FIELDS), 400, 'INVALID FILE UPLOAD']
  ])('rejects %s and uploads nothing', async (_name, form, code, message) => {
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('POST', '/admin/products', { user, body: form() })

    expect(status).toBe(code)
    expect(body.message).toBe(message)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('rejects two files where one is allowed', async () => {
    const form = Form({})
    form.append('image', new File(['image'], 'b.png', { type: 'image/png' }))

    const { status, body } = await Request('POST', '/sign-up', { body: form })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID FILE UPLOAD')
    expect(images.upload).not.toHaveBeenCalled()
  })
})
