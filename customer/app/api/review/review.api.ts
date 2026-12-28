import { queryOptions } from '@tanstack/react-query'

import type { ProductReviews, Review } from './review.type'
import { Request } from '~/shared/utils/api.utils'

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

export { ProductReviewsQuery, ReviewsQuery }
