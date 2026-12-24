import { describe, expect, it, vi } from 'vitest'

import { CreateInventory, CreateProduct, CreateUser } from '../support/data.ts'
import { ImagesForm, Request } from '../support/request.ts'
import { ImageCleanupModel as ImageCleanups } from '../../src/shared/service/image.service.ts'
import { images } from '../support/cloudinary.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'

const FIELDS = { name: 'Beras Merah', price: '70000', weightPerUnit: '10' }
const OLD_IMAGE = { imageURL: 'http://images.test/old.png', imagePublicID: 'old-image' }

const NameUploads = () =>
  images.upload.mockImplementation(async (_folder, file) => ({
    secure_url: `http://images.test/${file}`,
    public_id: String(file)
  }))
const Images = (...ids: string[]) =>
  ids.map((id) => ({ imageURL: `http://images.test/${id}`, imagePublicID: id }))

describe('PUT /admin/products/:id', () => {
  it('changes only this product, and keeps its image and batches without a new image', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: [OLD_IMAGE] })
    const inventory = await CreateInventory(product)
    const other = await CreateProduct()

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm({ ...FIELDS, description: 'Pulen' }, [])
    })

    const expected = {
      name: 'Beras Merah',
      slug: 'beras-merah',
      price: 70_000,
      weightPerUnit: 10,
      description: 'Pulen',
      images: [OLD_IMAGE]
    }
    expect(status).toBe(200)
    expect(body.message).toBe('Beras Merah has been updated')
    expect(body.data).toMatchObject({ _id: String(product._id), ...expected })
    expect(await Products.findById(product._id).lean()).toMatchObject({
      ...expected,
      inventories: [inventory._id]
    })
    expect(await Products.findById(other._id).lean()).toEqual(other.toObject({ virtuals: false }))
    expect(images.upload).not.toHaveBeenCalled()
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it.each([
    ['', async () => ({ result: 'ok' })],
    [
      ', and succeeds when Cloudinary cannot delete it',
      async () => {
        throw new Error('Cloudinary is down')
      }
    ]
  ])('replaces the image and deletes the old one%s', async (_name, destroy) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: [OLD_IMAGE] })
    images.destroy.mockImplementationOnce(destroy)

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm({ ...FIELDS, imageOrder: '["new"]' })
    })

    const image = {
      imageURL: 'http://images.test/rice-store/products/1.png',
      imagePublicID: 'rice-store/products/1'
    }
    expect(status).toBe(200)
    expect(body.data.images).toEqual([image])
    expect((await Products.findById(product._id).lean())!.images).toEqual([image])
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('old-image')
  })

  it.each<[string, object]>([
    ['a name of 4 characters', { name: 'Bera' }],
    ['a name that is not text', { name: 12_345 }],
    ...['price', 'weightPerUnit'].flatMap((field) =>
      [null, true, false, [5], 0, -1, 10.5, ''].map((value): [string, object] => [
        `${field} ${JSON.stringify(value)}`,
        { [field]: value }
      ])
    ),
    ['an unknown field', { inventories: [] }]
  ])('rejects %s, and changes nothing', async (_name, fields) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: { name: 'Beras Merah', price: 70_000, weightPerUnit: 10, ...fields }
    })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Products.findById(product._id).lean()).toEqual(
      product.toObject({ virtuals: false })
    )
  })

  it('rejects a request without a body', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, { user })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
  })

  it.each([
    ['the name of another product', 'Beras Merah'],
    ['the name of another product in another letter case', 'BERAS MERAH']
  ])('rejects %s, and changes and uploads nothing', async (_name, name) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    await CreateProduct({ name })

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm(FIELDS)
    })

    expect(status).toBe(400)
    expect(body.message).toBe('PRODUCT NAME EXISTED')
    expect(await Products.findById(product._id).lean()).toEqual(
      product.toObject({ virtuals: false })
    )
    expect(images.upload).not.toHaveBeenCalled()
  })

  it.each([
    ['its own name', 'Beras Merah'],
    ['its own name in another letter case', 'BERAS MERAH']
  ])('accepts %s', async (_name, name) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ name: 'Beras Merah' })
    await CreateProduct({ name: 'Beras Putih' })

    const { status } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: { name, price: 70_000, weightPerUnit: 10 }
    })

    expect(status).toBe(200)
    expect(await Products.findById(product._id).lean()).toMatchObject({ name, price: 70_000 })
  })

  it.each<[string, string[], string[] | undefined, string[], string[]]>([
    [
      'keeps, removes, adds and reorders',
      ['x', 'y'],
      ['c', 'x', 'a', 'y'],
      ['c', 'x', 'a', 'y'],
      ['b']
    ],
    ['puts a new image first', ['x'], ['new-x', 'a', 'b', 'c'], ['x', 'a', 'b', 'c'], []],
    [
      'adds images at the end without an order',
      ['x', 'y'],
      undefined,
      ['a', 'b', 'c', 'x', 'y'],
      []
    ]
  ])('%s', async (_name, files, order, saved, removed) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: Images('a', 'b', 'c') })
    NameUploads()
    const imageOrder = order?.map((id) => (['x', 'y', 'new-x'].includes(id) ? 'new' : id))

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm(
        { ...FIELDS, ...(imageOrder && { imageOrder: JSON.stringify(imageOrder) }) },
        files
      )
    })

    expect(status).toBe(200)
    expect(body.data.images).toEqual(Images(...saved))
    expect((await Products.findById(product._id).lean())!.images).toEqual(Images(...saved))
    expect(images.destroy.mock.calls.flat()).toEqual(removed)
    expect(await ImageCleanups.countDocuments()).toBe(0)
  })

  it.each<[string, string[], string | undefined, string]>([
    ['an empty order', [], '[]', 'IMAGE IS REQUIRED'],
    ['6 images with the kept ones', ['1', '2', '3'], undefined, 'TOO MANY IMAGES, MAXIMUM IS 5'],
    ['6 files', ['1', '2', '3', '4', '5', '6'], '["new"]', 'TOO MANY IMAGES, MAXIMUM IS 5'],
    ['an order that is not JSON', [], 'a,b', 'INVALID DATA TYPE'],
    ['an order that is not a list of texts', [], '[1]', 'INVALID DATA TYPE'],
    ['a repeated image', [], '["a","a"]', 'INVALID IMAGE ORDER'],
    ['a file that is not in the order', ['x'], '["a"]', 'INVALID IMAGE ORDER'],
    ['an order with a missing file', [], '["a","new"]', 'INVALID IMAGE ORDER'],
    ['an image of another product', [], '["a","other"]', 'IMAGE NOT FOUND']
  ])('rejects %s, and changes and uploads nothing', async (_name, files, imageOrder, message) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: Images('a', 'b', 'c') })
    await CreateProduct({ images: Images('other') })

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm({ ...FIELDS, ...(imageOrder && { imageOrder }) }, files)
    })

    expect(status).toBe(400)
    expect(body.message).toBe(message)
    expect(await Products.findById(product._id).lean()).toEqual(
      product.toObject({ virtuals: false })
    )
    expect(images.upload).not.toHaveBeenCalled()
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it('rejects an image that another admin removes during the upload', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: Images('a', 'b') })
    images.upload.mockImplementationOnce(async () => {
      await Products.updateOne({ _id: product._id }, { images: Images('b') })
      return { secure_url: 'http://images.test/x', public_id: 'x' }
    })

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm({ ...FIELDS, imageOrder: '["a","new"]' })
    })

    expect(status).toBe(400)
    expect(body.message).toBe('IMAGE NOT FOUND')
    expect(await Products.findById(product._id).lean()).toMatchObject({
      name: product.name,
      images: Images('b')
    })
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('x')
  })

  it('changes the slug with the name, so the old link gives a 404', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ name: 'Beras Putih' })

    await Request('PUT', `/admin/products/${product._id}`, { user, body: ImagesForm(FIELDS, []) })

    expect((await Request('GET', '/products/beras-merah')).body.data._id).toBe(String(product._id))
    expect((await Request('GET', '/products/beras-putih')).status).toBe(404)
  })

  it('changes nothing when the upload fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    images.upload.mockRejectedValueOnce(new Error('Cloudinary is down'))

    const { status } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm(FIELDS)
    })

    expect(status).toBe(500)
    expect(await Products.findById(product._id).lean()).toEqual(
      product.toObject({ virtuals: false })
    )
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it('deletes only the new image when the save fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: [OLD_IMAGE] })
    vi.spyOn(Products, 'findOneAndUpdate').mockRejectedValueOnce(new Error('Database is down'))

    const { status } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm(FIELDS)
    })

    expect(status).toBe(500)
    expect(await Products.findById(product._id).lean()).toEqual(
      product.toObject({ virtuals: false })
    )
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('rice-store/products/1')
    expect(await ImageCleanups.countDocuments()).toBe(0)
  })

  it('gives a 404 when the product is deleted during the upload and the cleanup fails', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    images.upload.mockImplementationOnce(async () => {
      await Products.deleteOne({ _id: product._id })
      return { secure_url: 'http://images.test/new.png', public_id: 'new-image' }
    })
    images.destroy.mockRejectedValueOnce(new Error('Cloudinary is down'))

    const { status, body } = await Request('PUT', `/admin/products/${product._id}`, {
      user,
      body: ImagesForm(FIELDS)
    })

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
    expect(images.destroy).toHaveBeenCalledExactlyOnceWith('new-image')
    expect(await Products.countDocuments()).toBe(0)
  })
})
