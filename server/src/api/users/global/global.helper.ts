import mongoose from 'mongoose'

import type { GlobalProductReviewsResponse, GlobalReview } from './global.type.ts'
import type { ProductDocument } from '../../product/product.type.ts'
import type { ReviewStatistic } from '../admin/admin.type.ts'
import { ErrorResponse } from '../../../shared/error/error_response.ts'
import { ProductModel as Products } from '../../product/product.model.ts'
import { ReviewAnalytics } from '../admin/admin.utils.ts'
import { ReviewModel as Reviews } from '../../review/review.model.ts'

const GetGlobalProductsHelper = async (): Promise<ProductDocument[]> => {
  return await Products.find()
    .select('name price image description inventories weightPerUnit')
    .populate('inventories', 'remaining expiredAt')
    .sort({ name: 1 })
}

const FindGlobalProductHelper = async (id: string): Promise<ProductDocument> => {
  const product = await Products.findById(id)
    .select('name price inventories weightPerUnit image description')
    .populate('inventories', 'remaining expiredAt')
  if (!product) throw new ErrorResponse(404, `Product doesn't exist`)

  return product
}

const GetGlobalReviewsHelper = async (): Promise<GlobalReview[]> => {
  return await Reviews.find({ rating: 5, deleted: false })
    .select('user rating comment')
    .sort({ createdAt: -1 })
    .limit(5)
    .populate<Pick<GlobalReview, 'user'>>('user', 'name')
    .lean()
}

const GetGlobalProductReviewsHelper = async (
  id: string
): Promise<GlobalProductReviewsResponse> => {
  const product = await Products.findById(id).lean()
  if (!product) throw new ErrorResponse(404, `Product doesn't exist`)

  const [reviews, statistic] = await Promise.all([
    Reviews.find({ product: id, deleted: false })
      .select('user rating comment createdAt')
      .limit(5)
      .sort({ createdAt: -1 })
      .populate<Pick<GlobalProductReviewsResponse['reviews'][number], 'user'>>(
        'user',
        'name avatar'
      )
      .lean(),
    Reviews.aggregate<ReviewStatistic>([
      { $match: { product: new mongoose.Types.ObjectId(id), deleted: false } },
      {
        $group: {
          _id: null,
          average: { $avg: '$rating' },
          total: { $sum: 1 },
          star5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
          star4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          star3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          star2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          star1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } }
        }
      }
    ])
  ])

  const analytics = ReviewAnalytics(statistic)

  return {
    reviews,
    analytics
  }
}

export {
  FindGlobalProductHelper,
  GetGlobalProductsHelper,
  GetGlobalProductReviewsHelper,
  GetGlobalReviewsHelper
}
