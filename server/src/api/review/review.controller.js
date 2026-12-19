import { StatusCodes } from 'http-status-codes'

import { CreateReviewHelper } from './review.helper.js'
import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'
import { ReviewSchema } from './review.schema.js'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const CreateReview = async (req, res, next) => {
  try {
    const orderId = await ValidationInput(ObjectIdSchema, req.params.orderId)
    const productId = await ValidationInput(ObjectIdSchema, req.params.productId)
    const data = await ValidationInput(ReviewSchema, req.body)
    const review = await CreateReviewHelper({
      data,
      orderId,
      productId,
      user: req.user
    })
    SendSuccess(res, review, 'Review has been created', StatusCodes.CREATED)
  } catch (error) {
    next(error)
  }
}

export { CreateReview }
