import { describe, expect, it, vi } from 'vitest'

import { CreateProduct, CreateReview, CreateUser } from '../support/data.ts'
import {
  ImageCleanupModel as ImageCleanups,
  RetryImageCleanup
} from '../../src/shared/service/image.service.ts'
import { ErrorLogModel as ErrorLogs } from '../../src/shared/service/error_log.service.ts'
import { ImagesForm, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'

const FIELDS = { name: 'Beras Merah', sizes: '[{"weightPerUnit":10,"price":70000}]' }
const IMAGES = ['a', 'b'].map((id) => ({ imageURL: `http://images.test/${id}`, imagePublicID: id }))

const FailFor = (...ids: string[]) =>
  images.destroy.mockImplementation(async (id) => {
    if (ids.includes(id)) throw new Error('Cloudinary is down')
    return { result: 'not found' }
  })

describe('image cleanup', () => {
  it.each([
    [
      'an edit',
      'PUT',
      () => ImagesForm({ ...FIELDS, imageOrder: '["a"]' }, []),
      ['b'],
      { images: [IMAGES[0]] }
    ],
    ['a deletion', 'DELETE', () => undefined, ['a', 'b'], null]
  ])('retries the images of %s until they are deleted', async (_name, method, body, ids, saved) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: IMAGES })
    FailFor('a', 'b')

    const { status } = await Request(method, `/admin/products/${product._id}`, {
      user,
      body: body()
    })

    expect(status).toBe(200)
    const after = await Products.findById(product._id).lean()
    if (saved) expect(after).toMatchObject(saved)
    else expect(after).toBeNull()
    expect((await ImageCleanups.distinct('_id')).sort()).toEqual(ids)

    await RetryImageCleanup()
    expect((await ImageCleanups.distinct('_id')).sort()).toEqual(ids)

    FailFor()
    await RetryImageCleanup()
    expect(await ImageCleanups.countDocuments()).toBe(0)
  })

  it.each([
    ['an edit', 'PUT', () => ImagesForm({ ...FIELDS, imageOrder: '["a"]' }, []), ['b']],
    ['a deletion', 'DELETE', () => undefined, ['a', 'b']]
  ])('saves the entries of %s before it deletes the images', async (_name, method, body, ids) => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: IMAGES })
    const saved: unknown[] = []
    images.destroy.mockImplementation(async (id) => {
      if (await ImageCleanups.exists({ _id: id })) saved.push(id)
      return { result: 'ok' }
    })

    await Request(method, `/admin/products/${product._id}`, { user, body: body() })

    expect(saved.sort()).toEqual(ids)
    expect(await ImageCleanups.countDocuments()).toBe(0)
  })

  it('keeps a review image of a deleted product for the retry', async () => {
    const user = await CreateUser({ role: 'admin' })
    const product = await CreateProduct({ images: [IMAGES[0]] })
    await CreateReview(user, product, { images: [IMAGES[1]] })
    FailFor('b')

    const { status } = await Request('DELETE', `/admin/products/${product._id}`, { user })

    expect(status).toBe(200)
    expect(await ImageCleanups.distinct('_id')).toEqual(['b'])
  })

  it('deletes the other images when one fails', async () => {
    await ImageCleanups.insertMany(['a', 'b', 'c'].map((_id) => ({ _id })))
    FailFor('b')

    await RetryImageCleanup()

    expect(images.destroy).toHaveBeenCalledTimes(3)
    expect(await ImageCleanups.distinct('_id')).toEqual(['b'])
  })

  it('logs a cleanup that cannot read its list', async () => {
    vi.spyOn(ImageCleanups, 'distinct').mockRejectedValueOnce(new Error('list failed'))

    await RetryImageCleanup()

    await vi.waitFor(async () =>
      expect(await ErrorLogs.find({ message: 'list failed' }).lean()).toMatchObject([
        { source: 'IMAGE CLEANUP' }
      ])
    )
  })

  it('keeps an uploaded image for the retry when its deletion fails after a failed upload', async () => {
    const user = await CreateUser({ role: 'admin' })
    images.upload.mockImplementation(async (_folder, file) => {
      if (String(file) === 'b') throw new Error('Cloudinary is down')
      return { secure_url: 'http://images.test/a', public_id: 'a' }
    })
    FailFor('a')

    const { status } = await Request('POST', '/admin/products', {
      user,
      body: ImagesForm(FIELDS, ['a', 'b'])
    })

    expect(status).toBe(500)
    expect(await ImageCleanups.distinct('_id')).toEqual(['a'])
  })
})
