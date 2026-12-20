import mongoose from 'mongoose'

import type { ReviewDocument, ReviewRequest } from './review.type.ts'
import type { UserAuthentication } from '../../shared/types/user.type.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { OrderModel as Orders } from '../order/order.model.ts'
import { ProductModel as Products } from '../product/product.model.ts'
import { ReviewModel as Reviews } from './review.model.ts'

const CreateReviewHelper = async (
  data: ReviewRequest,
  orderId: string,
  productId: string,
  user: UserAuthentication
): Promise<ReviewDocument> => {
  const session = await mongoose.startSession()
  try {
    return await session.withTransaction(async () => {
      const order = await Orders.findOne({ _id: orderId, user: user.id }).session(session)
      if (!order) throw new ErrorResponse(404, 'ORDER NOT FOUND')
      if (order.shipping?.status !== 'delivered')
        throw new ErrorResponse(403, 'ORDER NOT COMPLETED YET')

      const item = order.products.find((line) => String(line.product) === productId)
      if (!item) throw new ErrorResponse(400, 'PRODUCT NOT FOUND')
      if (item.reviewed) throw new ErrorResponse(400, 'PRODUCT REVIEWED')

      const product = await Products.exists({ _id: productId }).session(session)
      if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

      const existing = await Reviews.findOne({
        product: productId,
        order: orderId,
        user: user.id
      }).session(session)
      if (existing) throw new ErrorResponse(400, 'REVIEW EXISTED')

      const [review] = await Reviews.create(
        [
          {
            user: user.id,
            product: productId,
            order: orderId,
            rating: data.rating,
            comment: data.comment
          }
        ],
        { session }
      )
      if (!review) throw new ErrorResponse(500, 'FAILED TO CREATE REVIEW')

      const updatedOrder = await Orders.findOneAndUpdate(
        { _id: orderId, 'products.product': productId },
        { $set: { 'products.$.reviewed': true } },
        { new: true, session }
      )
      if (!updatedOrder) throw new ErrorResponse(400, 'FAILED TO UPDATE ORDER REVIEWED STATUS')

      return review
    })
  } finally {
    await session.endSession()
  }
}

export { CreateReviewHelper }
