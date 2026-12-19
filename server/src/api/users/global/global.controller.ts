import type { NextFunction, Request, Response } from 'express'

import {
  FindGlobalProductHelper,
  GetGlobalProductsHelper,
  GetGlobalProductReviewsHelper,
  GetGlobalReviewsHelper
} from './global.helper.ts'
import { ObjectIdSchema } from '../../../shared/types/id_schema.type.ts'
import { SendSuccess } from '../../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../../shared/utils/input_validation.utils.ts'

const GetGlobalProducts = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await GetGlobalProductsHelper()
    SendSuccess(res, products, 'Products fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindGlobalProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const product = await FindGlobalProductHelper(id)
    SendSuccess(res, product, `${product.name} fetched successfully`)
  } catch (error) {
    next(error)
  }
}

const GetGlobalReviews = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await GetGlobalReviewsHelper()
    SendSuccess(res, reviews, 'Reviews fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetGlobalProductReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const reviews = await GetGlobalProductReviewsHelper(id)
    SendSuccess(res, reviews, 'Reviews fetched successfully')
  } catch (error) {
    next(error)
  }
}

export { FindGlobalProduct, GetGlobalProducts, GetGlobalProductReviews, GetGlobalReviews }
