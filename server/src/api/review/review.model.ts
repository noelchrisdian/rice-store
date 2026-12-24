import { model, Schema } from 'mongoose'

const ReviewSchemaModel = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    order: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: true
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    comment: {
      type: String
    },
    images: [
      {
        _id: false,
        imageURL: {
          type: String,
          required: true
        },
        imagePublicID: {
          type: String,
          required: true
        }
      }
    ],
    deleted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

ReviewSchemaModel.index({ product: 1, createdAt: -1 })

const ReviewModel = model('Review', ReviewSchemaModel)

export { ReviewModel, ReviewSchemaModel }
