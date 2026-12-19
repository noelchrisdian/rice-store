import { model, Schema } from 'mongoose'

const InventorySchemaModel = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    quantity: {
      type: Number,
      required: true
    },
    remaining: {
      type: Number,
      required: true,
      min: 0
    },
    receivedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    expiredAt: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ['available', 'depleted', 'expired'],
      default: 'available',
      required: true
    }
  },
  { timestamps: true }
)

InventorySchemaModel.index({ product: 1, receivedAt: 1 })

InventorySchemaModel.pre('save', function (next) {
  if (this.remaining === 0) {
    this.status = 'depleted'
  } else if (Date.now() > this.expiredAt.getTime()) {
    this.status = 'expired'
  } else {
    this.status = 'available'
  }

  next()
})

const InventoryModel = model('Inventory', InventorySchemaModel)

export { InventoryModel, InventorySchemaModel }
