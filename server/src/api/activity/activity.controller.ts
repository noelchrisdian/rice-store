import type { NextFunction, Request, Response } from 'express'

import { ActivitySchema } from './activity.schema.ts'
import { GetActivitiesHelper } from './activity.helper.ts'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const GetActivities = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit, page, type, item } = await ValidationInput(ActivitySchema, req.query)
    const activities = await GetActivitiesHelper(limit, page, type, item)
    SendSuccess(res, activities, 'Activities fetched successfully')
  } catch (error) {
    next(error)
  }
}

export { GetActivities }
