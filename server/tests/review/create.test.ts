import { Types } from 'mongoose'
import { describe, expect, it, vi } from 'vitest'

import { CreateOrder, CreateProduct, CreateReview, CreateUser } from '../support/data.ts'
import { ImagesForm, Request } from '../support/request.ts'
import { images } from '../support/cloudinary.ts'
import { OrderModel as Orders } from '../../src/api/order/order.model.ts'
import { ProductModel as Products } from '../../src/api/product/product.model.ts'
import { ReviewModel as Reviews } from '../../src/api/review/review.model.ts'

const BODY = { rating: 4, comment: 'Beras pulen dan wangi' }
const FORM = { ...BODY, rating: '4' }

const PrepareOrder = async (status = 'delivered') => {
  const user = await CreateUser()
  const product = await CreateProduct()
  const order = await CreateOrder(user, product, { shipping: { status } })
  const path = `/customers/orders/${order._id}/products/${product._id}/review`
  return { user, product, order, path }
}

const ExpectNotReviewed = async (orderID: Types.ObjectId) => {
  expect(await Reviews.countDocuments()).toBe(0)
  expect((await Orders.findById(orderID))?.products.map((line) => line.reviewed)).toEqual([false])
}

describe('POST /customers/orders/:orderId/products/:productId/review', () => {
  it('saves the review and marks only that order line as reviewed', async () => {
    const user = await CreateUser()
    const first = await CreateProduct()
    const second = await CreateProduct()
    const third = await CreateProduct()
    const order = await CreateOrder(user, first, {
      shipping: { status: 'delivered' },
      products: [first, second, third].map((product) => ({ product: product._id, quantity: 1 }))
    })
    const otherOrder = await CreateOrder(user, second, { shipping: { status: 'delivered' } })

    const { status, body } = await Request(
      'POST',
      `/customers/orders/${order._id}/products/${second._id}/review`,
      { user, body: BODY }
    )

    const expected = {
      ...BODY,
      user: String(user._id),
      product: String(second._id),
      order: String(order._id),
      deleted: false
    }
    expect(status).toBe(201)
    expect(body.message).toBe('Review has been created')
    expect(body.data).toMatchObject(expected)
    const saved = await Reviews.find()
    expect(saved).toHaveLength(1)
    expect(JSON.parse(JSON.stringify(saved[0]))).toMatchObject(expected)
    expect((await Orders.findById(order._id))?.products.map((line) => line.reviewed)).toEqual([
      false,
      true,
      false
    ])
    expect((await Orders.findById(otherOrder._id))?.products[0]?.reviewed).toBe(false)
  })

  it('marks all sizes of the rice as reviewed, and refuses a second review', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const other = await CreateProduct()
    const order = await CreateOrder(user, product, {
      shipping: { status: 'delivered' },
      products: [
        { product: product._id, weightPerUnit: 5, quantity: 1 },
        { product: other._id, weightPerUnit: 5, quantity: 1 },
        { product: product._id, weightPerUnit: 10, quantity: 1 }
      ]
    })
    const path = `/customers/orders/${order._id}/products/${product._id}/review`

    const first = await Request('POST', path, { user, body: BODY })
    const second = await Request('POST', path, { user, body: BODY })

    expect([first.status, second.status]).toEqual([201, 400])
    expect(second.body.message).toBe('PRODUCT REVIEWED')
    expect((await Orders.findById(order._id))?.products.map((line) => line.reviewed)).toEqual([
      true,
      false,
      true
    ])
    expect(await Reviews.countDocuments()).toBe(1)
  })

  it('refuses the order of another customer', async () => {
    const { order, path } = await PrepareOrder()

    const { status, body } = await Request('POST', path, { user: await CreateUser(), body: BODY })

    expect(status).toBeGreaterThanOrEqual(400)
    expect(status).toBeLessThan(500)
    expect(body.data).toBeNull()
    await ExpectNotReviewed(order._id)
  })

  it('rejects an unknown order', async () => {
    const { user, product, order } = await PrepareOrder()

    const { status, body } = await Request(
      'POST',
      `/customers/orders/${new Types.ObjectId()}/products/${product._id}/review`,
      { user, body: BODY }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('ORDER NOT FOUND')
    await ExpectNotReviewed(order._id)
  })

  it.each(['pending', 'processing', 'shipped', 'cancelled'])(
    'rejects an order with the shipping status "%s"',
    async (shipping) => {
      const { user, order, path } = await PrepareOrder(shipping)

      const { status, body } = await Request('POST', path, { user, body: BODY })

      expect(status).toBe(403)
      expect(body.message).toBe('ORDER NOT COMPLETED YET')
      await ExpectNotReviewed(order._id)
    }
  )

  it('rejects a product that is not in the order', async () => {
    const { user, order } = await PrepareOrder()
    const other = await CreateProduct()

    const { status, body } = await Request(
      'POST',
      `/customers/orders/${order._id}/products/${other._id}/review`,
      { user, body: BODY }
    )

    expect(status).toBe(400)
    expect(body.message).toBe('PRODUCT NOT FOUND')
    await ExpectNotReviewed(order._id)
  })

  it('rejects a product that was deleted after the purchase', async () => {
    const { user, product, order, path } = await PrepareOrder()
    await Products.deleteOne({ _id: product._id })

    const { status, body } = await Request('POST', path, { user, body: BODY })

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
    await ExpectNotReviewed(order._id)
  })

  it.each([
    ['order', `/customers/orders/123/products/${'a'.repeat(24)}/review`],
    ['product', `/customers/orders/${'a'.repeat(24)}/products/123/review`]
  ])('rejects a malformed %s ID', async (_name, path) => {
    const user = await CreateUser()

    const { status, body } = await Request('POST', path, { user, body: BODY })

    expect(status).toBe(400)
    expect(body.errors).toEqual(['Invalid ID format'])
  })
})

describe('one review for each order line', () => {
  it('rejects a second review and keeps the first', async () => {
    const { user, path } = await PrepareOrder()
    await Request('POST', path, { user, body: BODY })

    const { status, body } = await Request('POST', path, {
      user,
      body: { rating: 1, comment: 'Ulasan kedua' }
    })

    expect(status).toBe(400)
    expect(body.message).toBe('PRODUCT REVIEWED')
    expect(await Reviews.find().lean()).toEqual([expect.objectContaining(BODY)])
  })

  it('rejects a second review also when the order line is not marked', async () => {
    const { user, product, order, path } = await PrepareOrder()
    await CreateReview(user, product, { order: order._id })

    const { status, body } = await Request('POST', path, { user, body: BODY })

    expect(status).toBe(400)
    expect(body.message).toBe('REVIEW EXISTED')
    expect(await Reviews.countDocuments()).toBe(1)
  })

  it('accepts one review of the same product in each order', async () => {
    const { user, product, order, path } = await PrepareOrder()
    const later = await CreateOrder(user, product, { shipping: { status: 'delivered' } })

    const first = await Request('POST', path, { user, body: BODY })
    const second = await Request(
      'POST',
      `/customers/orders/${later._id}/products/${product._id}/review`,
      { user, body: BODY }
    )

    expect([first.status, second.status]).toEqual([201, 201])
    const orders = (await Reviews.find()).map((review) => String(review.order))
    expect(orders.sort()).toEqual([String(order._id), String(later._id)].sort())
  })

  it('saves one of two simultaneous reviews', async () => {
    const { user, order, path } = await PrepareOrder()

    const replies = await Promise.all([
      Request('POST', path, { user, body: BODY }),
      Request('POST', path, { user, body: BODY })
    ])

    expect(replies.map(({ status }) => status).sort()).toEqual([201, 400])
    expect(await Reviews.countDocuments()).toBe(1)
    expect((await Orders.findById(order._id))?.products[0]?.reviewed).toBe(true)
  })

  it('saves nothing if the order update fails, and permits a retry', async () => {
    const { user, order, path } = await PrepareOrder()
    const create = vi.spyOn(Reviews, 'create')
    vi.spyOn(Orders, 'findOneAndUpdate').mockImplementationOnce(() => {
      throw new Error('database failure')
    })

    const failed = await Request('POST', path, { user, body: BODY })

    expect(failed.status).toBe(500)
    expect(create).toHaveBeenCalledOnce()
    await ExpectNotReviewed(order._id)
    expect((await Request('POST', path, { user, body: BODY })).status).toBe(201)
  })
})

describe('review images', () => {
  it('saves up to 3 images in the order of the form', async () => {
    const { user, path } = await PrepareOrder()

    const { status, body } = await Request('POST', path, {
      user,
      body: ImagesForm(FORM, ['a', 'b', 'c'])
    })

    const expected = [1, 2, 3].map((id) => ({
      imageURL: `http://images.test/rice-store/reviews/${id}.png`,
      imagePublicID: `rice-store/reviews/${id}`
    }))
    expect(status).toBe(201)
    expect(images.upload.mock.calls.map(([, file]) => String(file))).toEqual(['a', 'b', 'c'])
    expect(body.data).toMatchObject({ ...BODY, images: expected })
    expect((await Reviews.findOne().lean())?.images).toEqual(expected)
    expect(images.destroy).not.toHaveBeenCalled()
  })

  it.each([
    ['JSON', BODY],
    ['a form', ImagesForm(FORM, [])]
  ])('accepts a review without images as %s', async (_name, input) => {
    const { user, path } = await PrepareOrder()

    const { status, body } = await Request('POST', path, { user, body: input })

    expect(status).toBe(201)
    expect(body.data.images).toEqual([])
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('rejects 4 images', async () => {
    const { user, order, path } = await PrepareOrder()

    const { status, body } = await Request('POST', path, {
      user,
      body: ImagesForm(FORM, ['a', 'b', 'c', 'd'])
    })

    expect(status).toBe(400)
    expect(body.message).toBe('TOO MANY IMAGES, MAXIMUM IS 3')
    expect(images.upload).not.toHaveBeenCalled()
    await ExpectNotReviewed(order._id)
  })

  it('uploads nothing for the order of another customer', async () => {
    const { path } = await PrepareOrder()

    const { status } = await Request('POST', path, {
      user: await CreateUser(),
      body: ImagesForm(FORM)
    })

    expect(status).toBe(404)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('uploads nothing for an order that is not delivered', async () => {
    const { user, path } = await PrepareOrder('shipped')

    const { status } = await Request('POST', path, { user, body: ImagesForm(FORM) })

    expect(status).toBe(403)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('uploads nothing for a second review', async () => {
    const { user, path } = await PrepareOrder()
    await Request('POST', path, { user, body: BODY })

    const { status } = await Request('POST', path, { user, body: ImagesForm(FORM) })

    expect(status).toBe(400)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('uploads nothing for an invalid comment', async () => {
    const { user, path } = await PrepareOrder()

    const { status } = await Request('POST', path, {
      user,
      body: ImagesForm({ ...FORM, comment: 'a' })
    })

    expect(status).toBe(400)
    expect(images.upload).not.toHaveBeenCalled()
  })

  it('saves nothing and deletes the other images when one upload fails', async () => {
    const { user, order, path } = await PrepareOrder()
    images.upload.mockImplementation(async (_folder, file) => {
      if (String(file) === 'b') throw new Error('Cloudinary is down')
      return { secure_url: `http://images.test/${file}`, public_id: String(file) }
    })

    const { status } = await Request('POST', path, {
      user,
      body: ImagesForm(FORM, ['a', 'b', 'c'])
    })

    expect(status).toBe(500)
    expect(images.destroy.mock.calls.flat().sort()).toEqual(['a', 'c'])
    await ExpectNotReviewed(order._id)
  })

  it('deletes the uploaded images when the save fails', async () => {
    const { user, order, path } = await PrepareOrder()
    vi.spyOn(Orders, 'findOneAndUpdate').mockImplementationOnce(() => {
      throw new Error('database failure')
    })

    const { status } = await Request('POST', path, { user, body: ImagesForm(FORM, ['a', 'b']) })

    expect(status).toBe(500)
    expect(images.destroy.mock.calls.flat().sort()).toEqual([
      'rice-store/reviews/1',
      'rice-store/reviews/2'
    ])
    await ExpectNotReviewed(order._id)
  })

  it('keeps only the images of the saved review for simultaneous reviews', async () => {
    const { user, path } = await PrepareOrder()
    let release = () => {}
    const bothUploaded = new Promise<void>((resolve) => (release = resolve))
    images.upload.mockImplementation(async (_folder, file) => {
      if (images.upload.mock.calls.length === 2) release()
      await bothUploaded
      return { secure_url: `http://images.test/${file}`, public_id: String(file) }
    })

    const replies = await Promise.all(
      ['a', 'b'].map((file) => Request('POST', path, { user, body: ImagesForm(FORM, [file]) }))
    )

    expect(replies.map(({ status }) => status).sort()).toEqual([201, 400])
    const saved = (await Reviews.find().lean()).flatMap((review) =>
      review.images.map((image) => image.imagePublicID)
    )
    expect(saved).toHaveLength(1)
    expect(images.destroy.mock.calls.flat()).toEqual(saved[0] === 'a' ? ['b'] : ['a'])
  })
})

describe('rating and comment', () => {
  it.each([
    [1, 1],
    [5, 5],
    ['3', 3]
  ])('accepts the rating %j', async (rating, saved) => {
    const { user, path } = await PrepareOrder()

    const { status } = await Request('POST', path, { user, body: { ...BODY, rating } })

    expect(status).toBe(201)
    expect((await Reviews.findOne())?.rating).toBe(saved)
  })

  it('accepts a comment of exactly 5 characters', async () => {
    const { user, path } = await PrepareOrder()

    const { status } = await Request('POST', path, { user, body: { ...BODY, comment: 'Enak!' } })

    expect(status).toBe(201)
    expect((await Reviews.findOne())?.comment).toBe('Enak!')
  })

  it('accepts a comment of exactly 1000 characters, with a line break as one', async () => {
    const { user, path } = await PrepareOrder()
    const comment = `${'a'.repeat(499)}\r\n${'b'.repeat(500)}`

    const { status } = await Request('POST', path, { user, body: { ...BODY, comment } })

    expect(status).toBe(201)
    expect((await Reviews.findOne())?.comment).toBe(comment.replace('\r\n', '\n'))
  })

  it('rejects a comment of 1001 characters', async () => {
    const { user, order, path } = await PrepareOrder()

    const { status, body } = await Request('POST', path, {
      user,
      body: { ...BODY, comment: 'a'.repeat(1001) }
    })

    expect(status).toBe(400)
    expect(body.errors).toEqual(['Comment must be at most 1000 characters long'])
    await ExpectNotReviewed(order._id)
  })

  it.each(['', 'a', 'Enak', '     '])('rejects the short comment "%s"', async (comment) => {
    const { user, path } = await PrepareOrder()

    const { status } = await Request('POST', path, { user, body: { ...BODY, comment } })

    expect(status).toBe(400)
  })

  it.each([
    ['a rating of 0', { ...BODY, rating: 0 }],
    ['a rating of 6', { ...BODY, rating: 6 }],
    ['a decimal rating', { ...BODY, rating: 4.5 }],
    ['an empty rating', { ...BODY, rating: '' }],
    ['a rating of only spaces', { ...BODY, rating: ' ' }],
    ['a null rating', { ...BODY, rating: null }],
    ['a true rating', { ...BODY, rating: true }],
    ['a text rating', { ...BODY, rating: 'lima' }],
    ['a missing rating', { comment: BODY.comment }],
    ['a missing comment', { rating: BODY.rating }],
    ['a null comment', { ...BODY, comment: null }],
    ['a number as comment', { ...BODY, comment: 12345 }],
    ['a list as comment', { ...BODY, comment: [BODY.comment] }],
    ['an unknown field', { ...BODY, deleted: true }],
    ['a request without a body', undefined]
  ])('rejects %s', async (_name, input) => {
    const { user, order, path } = await PrepareOrder()

    const { status, body } = await Request('POST', path, { user, body: input })

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(body.errors).not.toHaveLength(0)
    await ExpectNotReviewed(order._id)
  })
})
