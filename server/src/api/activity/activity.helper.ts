import type { Activity, ActivityPaginationResponse } from './activity.type.ts'
import { ActivityModel as Activities } from './activity.model.ts'

const GetActivitiesHelper = async (
  limit: number,
  page: number,
  type?: Activity['type'],
  item?: string
): Promise<ActivityPaginationResponse> => {
  const filter = { ...(type && { type }), ...(item && { 'item.id': item }) }
  const skip = (page - 1) * limit

  const [activities, total] = await Promise.all([
    Activities.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select('-__v').lean(),
    Activities.countDocuments(filter)
  ])

  const totalPages = Math.ceil(total / limit)
  return {
    activities,
    meta: {
      total,
      page,
      limit,
      totalPages
    }
  }
}

export { GetActivitiesHelper }
