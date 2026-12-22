import { model, Schema } from 'mongoose'

const AddressSchemaModel = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    label: {
      type: String,
      required: true
    },
    recipientName: {
      type: String,
      required: true
    },
    phoneNumber: {
      type: String,
      required: true
    },
    fullAddress: {
      type: String,
      required: true
    },
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    },
    notes: {
      type: String
    },
    default: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

AddressSchemaModel.index({ user: 1, createdAt: -1 })
AddressSchemaModel.index({ user: 1 }, { unique: true, partialFilterExpression: { default: true } })

const AddressModel = model('Address', AddressSchemaModel)

export { AddressModel, AddressSchemaModel }
