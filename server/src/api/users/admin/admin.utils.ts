import type { PipelineStage } from 'mongoose'
import dayjs from 'dayjs'

import type { ReviewAnalyticsResponse, ReviewStatistic } from './admin.type.ts'
import { escape } from '../../../shared/utils/escape_characters.utils.ts'

const AdminOrdersPipeline = (
  range?: string,
  search?: string,
  status?: string
): PipelineStage[] => {
  const filter: Record<string, unknown> = {}
  if (status) {
    switch (status) {
      case 'pending':
        filter['payment.status'] = 'pending'
        break
      case 'failed':
        filter['payment.status'] = { $in: ['deny', 'cancel', 'failure', 'expire'] }
        break
      case 'processing':
      case 'shipped':
      case 'delivered':
        filter['payment.status'] = { $in: ['settlement', 'capture'] }
        filter['shipping.status'] = status
        break
    }
  }

  if (range) {
    let startDate
    const endDate = dayjs().endOf('day').toDate()

    switch (range) {
      case 'today':
        startDate = dayjs().startOf('day').toDate()
        break
      case '7d':
        startDate = dayjs().subtract(7, 'day').startOf('day').toDate()
        break
      case '30d':
        startDate = dayjs().subtract(30, 'day').startOf('day').toDate()
        break
      case '90d':
        startDate = dayjs().subtract(90, 'day').startOf('day').toDate()
        break
    }

    if (startDate) filter.createdAt = { $gte: startDate, $lte: endDate }
  }

  return [
    { $match: filter },
    {
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    { $project: { 'user.password': 0 } },
    ...(search
      ? [{ $match: { 'user.name': { $regex: escape(search.trim()), $options: 'i' } } }]
      : [])
  ]
}

const ReviewAnalytics = (statistics: ReviewStatistic[]): ReviewAnalyticsResponse => {
  const [statistic] = statistics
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

export { AdminOrdersPipeline, ReviewAnalytics }
