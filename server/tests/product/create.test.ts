import { describe, expect, it, vi } from 'vitest'

import { CreateProduct, CreateUser } from '../support/data.ts'
import { ErrorResponse } from '../../src/shared/error/error_response.ts'
import { Form, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'

const FIELDS = { name: 'Beras Merah', price: '70000', weightPerUnit: '10' }

describe('POST /admin/products', () => {
  it('saves the product, and changes text numbers to numbers', async () => {
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('POST', '/admin/products', {
      user,
      body: Form({ ...FIELDS, description: 'Pulen' })
    })

    const expected = {
      name: 'Beras Merah',
      slug: 'beras-merah',
      price: 70_000,
      weightPerUnit: 10,
      description: 'Pulen',
      unit: 'package',
      image: {
        imageURL: 'http://images.test/rice-store/products/1.png',
        imagePublicID: 'rice-store/products/1'
      },
      inventories: []
    }
    expect(status).toBe(201)
    expect(body.message).toBe('Beras Merah has been created')
    expect(body.data).toMatchObject({ ...expected, stock: 0 })
    expect(await Products.find().lean()).toEqual([expect.objectContaining(expected)])
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it.each([
    ['a name of 5 characters', { name: 'Beras' }, { name: 'Beras' }],
    ['spaces around the name', { name: ' Beras ' }, { name: 'Beras' }],
    ['a price of 1', { price: '1' }, { price: 1 }],
    ['a weight of 1 kg', { weightPerUnit: '1' }, { weightPerUnit: 1 }]
  ])('accepts %s', async (_name, fields, saved) => {
    const user = await CreateUser({ role: 'admin' })

    const { status } = await Request('POST', '/admin/products', {
      user,
      body: Form({ ...FIELDS, ...fields })
    })

    expect(status).toBe(201)
    expect(await Products.findOne().lean()).toMatchObject(saved)
  })

  it.each<[string, Record<string, string>]>([
    ['a name of 4 characters', { ...FIELDS, name: 'Bera' }],
    ['an empty name', { ...FIELDS, name: '' }],
    ['a name of only spaces', { ...FIELDS, name: '     ' }],
    ['a name of only symbols', { ...FIELDS, name: '!!!!!' }],
    ['no name', { price: '70000', weightPerUnit: '10' }],
    ['no price', { name: 'Beras Merah', weightPerUnit: '10' }],
    ['no weight', { name: 'Beras Merah', price: '70000' }],
    ...['price', 'weightPerUnit'].flatMap((field) =>
      ['', ' ', 'abc', '0', '-1', '0.5', '10.5', 'Infinity'].map(
        (value): [string, Record<string, string>] => [
          `${field} "${value}"`,
          { ...FIELDS, [field]: value }
        ]
      )
    ),
    ['an unknown field', { ...FIELDS, stock: '100' }]
  ])('rejects %s, and saves and uploads nothing', async (_name, fields) => {
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('POST', '/admin/products', { user, body: Form(fields) })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Products.countDocuments()).toBe(0)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('rejects a product without an image', async () => {
    const user = await CreateUser({ role: 'admin' })

    const { status, body } = await Request('POST', '/admin/products', {
      user,
      body: Form(FIELDS, null)
    })

    expect(status).toBe(400)
    expect(body.message).toBe('IMAGE IS REQUIRED')
    expect(await Products.countDocuments()).toBe(0)
  })

  it.each([
    ['Beras Pandan Wangi 5 Kg', 'beras-pandan-wangi-5-kg'],
    ['Beras  Pandan!', 'beras-pandan'],
    ['Beras 2.5 Kg', 'beras-2-5-kg'],
    ['Beras Crème', 'beras-creme']
  ])('gives "%s" the slug "%s"', async (name, slug) => {
    const user = await CreateUser({ role: 'admin' })

    const { body } = await Request('POST', '/admin/products', {
      user,
      body: Form({ ...FIELDS, name })
    })

    expect(body.data).toMatchObject({ name, slug })
  })

  it.each([
    ['the name of another product', 'Beras Merah'],
    ['the name of another product in another letter case', 'BERAS MERAH'],
    ['the name of another product with other punctuation', 'Beras-Merah!']
  ])('rejects %s, and uploads nothing', async (_name, name) => {
    const user = await CreateUser({ role: 'admin' })
    await CreateProduct({ name })

    const { status, body } = await Request('POST', '/admin/products', { user, body: Form(FIELDS) })

    expect(status).toBe(400)
    expect(body.message).toBe('PRODUCT NAME EXISTED')
    expect(await Products.countDocuments()).toBe(1)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('saves one of several simultaneous products with the same name', async () => {
    const user = await CreateUser({ role: 'admin' })
    let waiting = 0
    let release = () => {}
    const all = new Promise<void>((resolve) => (release = resolve))
    images.upload.mockImplementation(async () => {
      const id = `image-${++waiting}`
      if (waiting === 3) release()
      await all
      return { secure_url: `http://images.test/${id}.png`, public_id: id }
    })

    const replies = await Promise.all(
      [1, 2, 3].map(() => Request('POST', '/admin/products', { user, body: Form(FIELDS) }))
    )

    expect(replies.map(({ status }) => status).sort()).toEqual([201, 400, 400])
    for (const { body } of replies.filter(({ status }) => status === 400)) {
      expect(body.message).toBe('PRODUCT NAME EXISTED')
    }
    expect(await Products.countDocuments()).toBe(1)
    expect(images.destroy).toHaveBeenCalledTimes(2)
    expect(images.destroy).not.toHaveBeenCalledWith((await Products.findOne())!.image!.imagePublicID)
  })

  it('saves nothing when the upload fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    images.upload.mockRejectedValueOnce(new Error('Cloudinary is down'))

    const { status, body } = await Request('POST', '/admin/products', { user, body: Form(FIELDS) })

    expect(status).toBe(500)
    expect(body.message).toBe('INTERNAL SERVER ERROR')
    expect(await Products.countDocuments()).toBe(0)
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it.each([
    ['', async () => ({ result: 'ok' })],
    [
      ', and keeps the first error when that also fails',
      async () => {
        throw new Error('Cloudinary is down')
      }
    ]
  ])('deletes the uploaded image when the save fails%s', async (_name, destroy) => {
    const user = await CreateUser({ role: 'admin' })
    vi.spyOn(Products, 'create').mockRejectedValueOnce(new ErrorResponse(503, 'SAVE FAILED'))
    images.destroy.mockImplementationOnce(destroy)

    const { status, body } = await Request('POST', '/admin/products', { user, body: Form(FIELDS) })

    expect(status).toBe(503)
    expect(body.message).toBe('SAVE FAILED')
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('rice-store/products/1')
    expect(await Products.countDocuments()).toBe(0)
  })
})
