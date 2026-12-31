import { model, Schema } from 'mongoose'

const ActivitySchemaModel = new Schema(
  {
    admin: {
      id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      name: { type: String, required: true }
    },
    type: {
      type: String,
      enum: ['product', 'inventory', 'order', 'review'],
      required: true
    },
    action: {
      type: String,
      enum: [
        'created',
        'updated',
        'deleted',
        'shipped',
        'delivered',
        'cancelled',
        'hidden',
        'restored'
      ],
      required: true
    },
    item: {
      id: { type: Schema.Types.ObjectId, required: true },
      name: String
    },
    changes: [
      {
        _id: false,
        field: { type: String, required: true },
        from: Schema.Types.Mixed,
        to: Schema.Types.Mixed
      }
    ]
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

ActivitySchemaModel.index({ createdAt: -1 })
  .index({ type: 1, createdAt: -1 })
  .index({ 'item.id': 1, createdAt: -1 })

const ActivityModel = model('Activity', ActivitySchemaModel)

export { ActivityModel, ActivitySchemaModel }
