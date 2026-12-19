import mongoose from 'mongoose'

import type { ReviewAnalyticsResponse, ReviewStatistic } from './admin.type.ts'
import { ReviewModel as Reviews } from '../../review/review.model.ts'

const ReviewAnalytics = async (productId: string): Promise<ReviewAnalyticsResponse> => {
  const [statistic] = await Reviews.aggregate<ReviewStatistic>([
    { $match: { product: new mongoose.Types.ObjectId(productId), deleted: false } },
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

  return {
    average: statistic?.average.toFixed(1) ?? 0,
    total: statistic?.total ?? 0,
    star5: statistic?.star5 ?? 0,
    star4: statistic?.star4 ?? 0,
    star3: statistic?.star3 ?? 0,
    star2: statistic?.star2 ?? 0,
    star1: statistic?.star1 ?? 0
  }
}

export { ReviewAnalytics }
