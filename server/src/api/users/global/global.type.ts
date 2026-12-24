import type { Types } from 'mongoose'

import type { AdminUser, ReviewAnalyticsResponse } from '../admin/admin.type.ts'
import type { Image } from '../../../shared/service/image.service.ts'
import type { Review } from '../../review/review.type.ts'

type GlobalReview = Pick<Review, 'rating' | 'comment'> & {
  _id: Types.ObjectId
  user: Pick<AdminUser, '_id' | 'name'> | null
}

type GlobalProductReviewsResponse = {
  reviews: (Pick<Review, 'rating' | 'comment' | 'createdAt'> & {
    images: Image[]
    _id: Types.ObjectId
    user: Pick<AdminUser, '_id' | 'name' | 'avatar'> | null
  })[]
  analytics: ReviewAnalyticsResponse
}

export type { GlobalProductReviewsResponse, GlobalReview }
