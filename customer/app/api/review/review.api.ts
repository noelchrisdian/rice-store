import { queryOptions } from '@tanstack/react-query'

import type { ProductReviews, Review } from './review.type'
import type { ReviewInput } from './review.schema'
import { Request } from '~/shared/utils/api.utils'

const CreateReview = (orderId: string, productId: string, review: ReviewInput) => {
  const body = new FormData()
  body.append('rating', String(review.rating))
  body.append('comment', review.comment)
  review.images.forEach((image) => body.append('images', image))
  return Request(`/customers/orders/${orderId}/products/${productId}/review`, {
    method: 'POST',
    body
  })
}

const ProductReviewsQuery = (slug: string) =>
  queryOptions({
    queryKey: ['reviews', slug],
    queryFn: async () =>
      (
        await Request<{ data: ProductReviews }>(`/products/${encodeURIComponent(slug)}/reviews`)
      ).data
  })

const ReviewsQuery = () =>
  queryOptions({
    queryKey: ['reviews'],
    queryFn: async () => (await Request<{ data: Review[] }>('/reviews')).data
  })

export { CreateReview, ProductReviewsQuery, ReviewsQuery }
