import {
  FindGlobalProductHelper,
  GetGlobalProductsHelper,
  GetGlobalProductReviewsHelper,
  GetGlobalReviewsHelper
} from './global.helper.js'
import { ObjectIdSchema } from '../../../shared/types/id_schema.type.ts'
import { SendSuccess } from '../../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../../shared/utils/input_validation.utils.ts'

const GetGlobalProducts = async (req, res, next) => {
  try {
    const products = await GetGlobalProductsHelper()
    SendSuccess(res, products, 'Products fetched successfully')
  } catch (error) {
    next(error)
  }
}

const FindGlobalProduct = async (req, res, next) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const product = await FindGlobalProductHelper(id)
    SendSuccess(res, product, `${product.name} fetched successfully`)
  } catch (error) {
    next(error)
  }
}

const GetGlobalReviews = async (req, res, next) => {
  try {
    const reviews = await GetGlobalReviewsHelper()
    SendSuccess(res, reviews, 'Reviews fetched successfully')
  } catch (error) {
    next(error)
  }
}

const GetGlobalProductReviews = async (req, res, next) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const reviews = await GetGlobalProductReviewsHelper(id)
    SendSuccess(res, reviews, 'Reviews fetched successfully')
  } catch (error) {
    next(error)
  }
}

export { FindGlobalProduct, GetGlobalProducts, GetGlobalProductReviews, GetGlobalReviews }
