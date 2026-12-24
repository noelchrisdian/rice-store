import type { NextFunction, Response } from 'express'

import type { UserRequest } from '../../shared/types/user.type.ts'
import { CreateReviewHelper } from './review.helper.ts'
import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'
import { ReviewSchema } from './review.schema.ts'
import { SendSuccess } from '../../shared/utils/response.utils.ts'
import { ValidationInput } from '../../shared/utils/input_validation.utils.ts'

const CreateReview = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const orderId = await ValidationInput(ObjectIdSchema, req.params.orderId)
    const productId = await ValidationInput(ObjectIdSchema, req.params.productId)
    const data = await ValidationInput(ReviewSchema, req.body)
    const review = await CreateReviewHelper(
      data,
      orderId,
      productId,
      req.user!,
      (req.files ?? []) as Express.Multer.File[]
    )
    SendSuccess(res, review, 'Review has been created', 201)
  } catch (error) {
    next(error)
  }
}

export { CreateReview }
