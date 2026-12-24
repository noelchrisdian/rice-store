import { describe, expect, it } from 'vitest'

import { CreateProduct, CreateReview, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'
import { UserModel as Users } from '../../src/api/users/user.model.ts'

const IMAGES = [{ imageURL: 'http://images.test/review', imagePublicID: 'review' }]

describe('GET /reviews', () => {
  it('shows the 5 newest visible reviews with 5 stars, of all products', async () => {
    const user = await CreateUser()
    const rice = await CreateProduct()
    const other = await CreateProduct()
    for (const day of [3, 6, 1, 5, 2, 4]) {
      await CreateReview(user, day % 2 ? rice : other, {
        comment: `Hari ${day}`,
        images: IMAGES,
        createdAt: `2026-03-0${day}`
      })
    }
    await CreateReview(user, rice, { rating: 4, createdAt: '2026-03-08' })
    await CreateReview(user, rice, { deleted: true, createdAt: '2026-03-09' })

    const { status, body } = await Request('GET', '/reviews')

    expect(status).toBe(200)
    expect(body.message).toBe('Reviews fetched successfully')
    expect(body.data).toEqual(
      [6, 5, 4, 3, 2].map((day) => ({
        _id: expect.any(String),
        user: { _id: String(user._id), name: user.name },
        rating: 5,
        comment: `Hari ${day}`
      }))
    )
  })

  it('shows an empty list when there are no reviews with 5 stars', async () => {
    await CreateReview(await CreateUser(), await CreateProduct(), { rating: 4 })

    const { status, body } = await Request('GET', '/reviews')

    expect(status).toBe(200)
    expect(body.data).toEqual([])
  })
})

describe('GET /products/:slug/reviews', () => {
  it('shows the 5 newest visible reviews, with the rating of all visible reviews', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    for (const [index, rating] of [1, 1, 5, 4, 5, 5, 5].entries()) {
      await CreateReview(user, product, {
        rating,
        comment: `Hari ${index + 1}`,
        createdAt: `2026-03-0${index + 1}`
      })
    }
    await CreateReview(user, product, { rating: 1, deleted: true, createdAt: '2026-03-08' })
    await CreateReview(user, await CreateProduct(), { rating: 1, createdAt: '2026-03-09' })

    const { status, body } = await Request('GET', `/products/${product.slug}/reviews`)

    expect(status).toBe(200)
    expect(body.message).toBe('Reviews fetched successfully')
    expect(
      body.data.reviews.map(({ comment, rating }: { comment: string; rating: number }) => [
        comment,
        rating
      ])
    ).toEqual([
      ['Hari 7', 5],
      ['Hari 6', 5],
      ['Hari 5', 5],
      ['Hari 4', 4],
      ['Hari 3', 5]
    ])
    expect(body.data.analytics).toEqual({
      average: '3.7',
      total: 7,
      star5: 4,
      star4: 1,
      star3: 0,
      star2: 0,
      star1: 2
    })
  })
})

describe('review images in GET /products/:slug/reviews', () => {
  it('shows the images of visible reviews, and none of a hidden review', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    await CreateReview(user, product, { images: IMAGES, createdAt: '2026-03-02' })
    await CreateReview(user, product, { createdAt: '2026-03-01' })
    await CreateReview(user, product, {
      images: [{ imageURL: 'http://images.test/hidden', imagePublicID: 'hidden' }],
      deleted: true
    })

    const { body } = await Request('GET', `/products/${product.slug}/reviews`)

    expect(body.data.reviews.map((review: { images: unknown }) => review.images)).toEqual([
      IMAGES,
      []
    ])
  })
})

describe.each([
  ['/reviews', () => '/reviews'],
  ['/products/:slug/reviews', (slug: string) => `/products/${slug}/reviews`]
])('customer data in GET %s', (_name, Path) => {
  it('shows the name but no private data', async () => {
    const user = await CreateUser({ name: 'Budi Santoso' })
    const product = await CreateProduct()
    await CreateReview(user, product)

    const { body } = await Request('GET', Path(product.slug))

    const reply = JSON.stringify(body)
    expect(reply).toContain('Budi Santoso')
    for (const secret of [user.phoneNumber, user.email, user.password]) {
      expect(reply).not.toContain(secret)
    }
  })

  it('shows a review of a deleted customer without a user', async () => {
    const user = await CreateUser()
    const product = await CreateProduct()
    const review = await CreateReview(user, product)
    await Users.deleteOne({ _id: user._id })

    const { status, body } = await Request('GET', Path(product.slug))

    expect(status).toBe(200)
    expect(body.data.reviews ?? body.data).toEqual([
      expect.objectContaining({ _id: String(review._id), user: null })
    ])
  })
})
