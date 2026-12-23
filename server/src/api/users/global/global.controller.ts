import type { NextFunction, Request, Response } from 'express'

import {
  FindGlobalProductHelper,
  GetGlobalProductsHelper,
  GetGlobalProductReviewsHelper,
  GetGlobalReviewsHelper
} from './global.helper.ts'
import { SendSuccess } from '../../../shared/utils/response.utils.ts'

const GetGlobalProducts = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await GetGlobalProductsHelper()
    SendSuccess(res, products, 'Products fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindGlobalProduct = async (
  req: Request<{ slug: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const product = await FindGlobalProductHelper(req.params.slug)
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

const GetGlobalProductReviews = async (
  req: Request<{ slug: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const reviews = await GetGlobalProductReviewsHelper(req.params.slug)
    SendSuccess(res, reviews, 'Reviews fetched successfully')
  } catch (error) {
    next(error)
  }
}

export { FindGlobalProduct, GetGlobalProducts, GetGlobalProductReviews, GetGlobalReviews }
