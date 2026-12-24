import { Types } from 'mongoose'
import { describe, expect, it } from 'vitest'

import { CreateProduct, CreateReview, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { ReviewModel as Reviews } from '../../src/api/review/review.model.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const IMAGES = [{ imageURL: 'http://images.test/review', imagePublicID: 'review' }]
const NO_RATINGS = { average: 0, total: 0, star5: 0, star4: 0, star3: 0, star2: 0, star1: 0 }

describe('GET /admin/products/:id/reviews', () => {
  it('shows visible and hidden reviews of the product, newest first', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const customer = await CreateUser()
    const product = await CreateProduct()
    const middle = await CreateReview(customer, product, { createdAt: '2026-03-02' })
    const newest = await CreateReview(customer, product, {
      rating: 1,
      comment: 'Ulasan kasar',
      images: IMAGES,
      deleted: true,
      createdAt: '2026-03-03'
    })
    const oldest = await CreateReview(customer, product, { createdAt: '2026-03-01' })
    await CreateReview(customer, await CreateProduct())

    const { status, body } = await Request('GET', `/admin/products/${product._id}/reviews`, {
      user: admin
    })

    expect(status).toBe(200)
    expect(body.message).toBe('Reviews fetched successfully')
    expect(body.data.reviews.map((review: { _id: string }) => review._id)).toEqual(
      [newest, middle, oldest].map(({ _id }) => String(_id))
    )
    expect(body.data.reviews[0]).toEqual({
      _id: String(newest._id),
      user: {
        _id: String(customer._id),
        name: customer.name,
        avatar: {
          imageURL: customer.avatar?.imageURL,
          imagePublicID: customer.avatar?.imagePublicID
        }
      },
      rating: 1,
      comment: 'Ulasan kasar',
      images: IMAGES,
      deleted: true,
      createdAt: '2026-03-03T00:00:00.000Z'
    })
    expect(body.data.meta).toEqual({ total: 3, page: 1, limit: 10, totalPages: 1 })
    expect(body.data.analytics).toEqual({ ...NO_RATINGS, average: '5.0', total: 2, star5: 2 })
  })

  it('divides the reviews into pages, with the rating of all pages', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    const oldest = await CreateReview(admin, product, { rating: 2, createdAt: '2026-03-01' })
    const middle = await CreateReview(admin, product, { rating: 3, createdAt: '2026-03-02' })
    const newest = await CreateReview(admin, product, { rating: 4, createdAt: '2026-03-03' })

    const pages = await Promise.all(
      [1, 2, 3].map((page) =>
        Request('GET', `/admin/products/${product._id}/reviews?limit=2&page=${page}`, {
          user: admin
        })
      )
    )

    expect(
      pages.map(({ body }) => body.data.reviews.map((review: { _id: string }) => review._id))
    ).toEqual([[String(newest._id), String(middle._id)], [String(oldest._id)], []])
    expect(pages.map(({ body }) => body.data.meta)).toEqual(
      [1, 2, 3].map((page) => ({ total: 3, page, limit: 2, totalPages: 2 }))
    )
    expect(pages.map(({ body }) => body.data.analytics.average)).toEqual(['3.0', '3.0', '3.0'])
  })

  it('shows zeros for a product without reviews', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()

    const { status, body } = await Request('GET', `/admin/products/${product._id}/reviews`, {
      user: admin
    })

    expect(status).toBe(200)
    expect(body.data).toEqual({
      reviews: [],
      analytics: NO_RATINGS,
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 }
    })
  })

  it('shows hidden reviews but no rating when all reviews are hidden', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    await CreateReview(admin, product, { deleted: true })
    await CreateReview(admin, product, { deleted: true })

    const { body } = await Request('GET', `/admin/products/${product._id}/reviews`, { user: admin })

    expect(body.data.reviews).toHaveLength(2)
    expect(body.data.meta.total).toBe(2)
    expect(body.data.analytics).toEqual(NO_RATINGS)
  })

  it('shows a review of a deleted customer without a user', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const customer = await CreateUser()
    const product = await CreateProduct()
    const review = await CreateReview(customer, product)
    await Users.deleteOne({ _id: customer._id })

    const { status, body } = await Request('GET', `/admin/products/${product._id}/reviews`, {
      user: admin
    })

    expect(status).toBe(200)
    expect(body.data.reviews).toEqual([
      expect.objectContaining({ _id: String(review._id), user: null })
    ])
  })

  it('rejects an unknown product', async () => {
    const admin = await CreateUser({ role: 'admin' })

    const { status, body } = await Request(
      'GET',
      `/admin/products/${new Types.ObjectId()}/reviews`,
      { user: admin }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('PRODUCT NOT FOUND')
  })

  it('rejects a limit above 100', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()

    const { status, body } = await Request(
      'GET',
      `/admin/products/${product._id}/reviews?limit=101`,
      { user: admin }
    )

    expect(status).toBe(400)
    expect(body.errors).toEqual(['Limit must be at most 100'])
  })
})

describe('average rating and star counts', () => {
  it.each([
    [[4, 5], '4.5'],
    [[4, 4, 5], '4.3'],
    [[4, 5, 5], '4.7']
  ])('shows the average of %j as %s', async (ratings, average) => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    await Promise.all(ratings.map((rating) => CreateReview(admin, product, { rating })))

    const { body } = await Request('GET', `/admin/products/${product._id}/reviews`, { user: admin })

    expect(body.data.analytics.average).toBe(average)
  })

  it('counts each star without the hidden reviews', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    const visible = [5, 5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 2, 2, 1]
    await Promise.all([
      ...visible.map((rating) => CreateReview(admin, product, { rating })),
      ...[1, 2, 3, 4, 5].map((rating) => CreateReview(admin, product, { rating, deleted: true }))
    ])

    const { body } = await Request('GET', `/admin/products/${product._id}/reviews`, { user: admin })

    expect(body.data.analytics).toEqual({
      average: '3.7',
      total: 15,
      star5: 5,
      star4: 4,
      star3: 3,
      star2: 2,
      star1: 1
    })
    expect(body.data.meta.total).toBe(20)
  })
})

describe('PATCH /admin/products/:id/reviews/:reviewId', () => {
  it('hides a review, then restores it', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const customer = await CreateUser({ name: 'Budi' })
    const product = await CreateProduct({ name: 'Beras Pandan' })
    const review = await CreateReview(customer, product, { rating: 2, comment: 'Kurang enak' })
    const other = await CreateReview(customer, product)
    const path = `/admin/products/${product._id}/reviews/${review._id}`

    const hidden = await Request('PATCH', path, { user: admin })

    expect(hidden.status).toBe(200)
    expect(hidden.body.message).toBe('Review by Budi on Beras Pandan has been deleted')
    expect(hidden.body.data).toMatchObject({ _id: String(review._id), deleted: true })
    expect(hidden.body.data.user).toEqual({ _id: String(customer._id), name: 'Budi' })
    expect(await Reviews.findById(review._id).lean()).toMatchObject({
      rating: 2,
      comment: 'Kurang enak',
      user: customer._id,
      product: product._id,
      deleted: true
    })

    const restored = await Request('PATCH', path, { user: admin })

    expect(restored.status).toBe(200)
    expect(restored.body.message).toBe('Review by Budi on Beras Pandan has been restored')
    expect(restored.body.data.deleted).toBe(false)
    expect((await Reviews.findById(review._id))?.deleted).toBe(false)
    expect((await Reviews.findById(other._id))?.updatedAt).toEqual(other.updatedAt)
  })

  it('rejects a review of another product and does not change it', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    const review = await CreateReview(admin, await CreateProduct())

    const { status, body } = await Request(
      'PATCH',
      `/admin/products/${product._id}/reviews/${review._id}`,
      { user: admin }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('REVIEW NOT FOUND')
    expect((await Reviews.findById(review._id))?.deleted).toBe(false)
  })

  it('rejects an unknown review', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()

    const { status, body } = await Request(
      'PATCH',
      `/admin/products/${product._id}/reviews/${new Types.ObjectId()}`,
      { user: admin }
    )

    expect(status).toBe(404)
    expect(body.message).toBe('REVIEW NOT FOUND')
  })

  it.each([
    ['visible', false],
    ['hidden', true]
  ])('keeps a %s review the same after two simultaneous changes', async (_name, deleted) => {
    const admin = await CreateUser({ role: 'admin' })
    const product = await CreateProduct()
    const review = await CreateReview(admin, product, { deleted })
    const path = `/admin/products/${product._id}/reviews/${review._id}`

    const replies = await Promise.all([
      Request('PATCH', path, { user: admin }),
      Request('PATCH', path, { user: admin })
    ])

    expect(replies.map(({ status }) => status)).toEqual([200, 200])
    expect(replies.map(({ body }) => body.data.deleted).sort()).toEqual([false, true])
    expect((await Reviews.findById(review._id))?.deleted).toBe(deleted)
  })

  it('hides a review of a deleted customer', async () => {
    const admin = await CreateUser({ role: 'admin' })
    const customer = await CreateUser()
    const product = await CreateProduct({ name: 'Beras Pandan' })
    const review = await CreateReview(customer, product)
    await Users.deleteOne({ _id: customer._id })

    const { status, body } = await Request(
      'PATCH',
      `/admin/products/${product._id}/reviews/${review._id}`,
      { user: admin }
    )

    expect(status).toBe(200)
    expect(body.message).toBe('Review by deleted user on Beras Pandan has been deleted')
    expect((await Reviews.findById(review._id))?.deleted).toBe(true)
  })
})

describe('malformed IDs', () => {
  it.each([
    ['GET', '/admin/products/123/reviews'],
    ['PATCH', `/admin/products/123/reviews/${'a'.repeat(24)}`],
    ['PATCH', `/admin/products/${'a'.repeat(24)}/reviews/123`]
  ])('rejects %s %s', async (method, path) => {
    const admin = await CreateUser({ role: 'admin' })

    const { status, body } = await Request(method, path, { user: admin })

    expect(status).toBe(400)
    expect(body.errors).toEqual(['Invalid ID format'])
  })
})
