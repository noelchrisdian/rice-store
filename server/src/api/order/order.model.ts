import { model, Schema } from 'mongoose'

import { OrderSchema } from './order.schema.ts'

const OrderSchemaModel = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    products: [
      {
        product: {
          type: Schema.Types.ObjectId,
          ref: 'Product',
          required: true
        },
        quantity: {
          type: Number,
          required: true,
          min: 1
        },
        name: String,
        price: Number,
        weightPerUnit: Number,
        reviewed: {
          type: Boolean,
          default: false
        }
      }
    ],
    reservedStocks: [
      {
        inventory: {
          type: Schema.Types.ObjectId,
          ref: 'Inventory',
          required: true
        },
        quantity: {
          type: Number,
          required: true,
          min: 1
        }
      }
    ],
    totalPrice: {
      type: Number,
      required: true
    },
    payment: {
      method: {
        type: String,
        enum: ['midtrans', ...OrderSchema.shape.paymentMethod.options],
        default: 'midtrans'
      },
      status: {
        type: String,
        enum: ['pending', 'settlement', 'deny', 'cancel', 'expire', 'failure', 'capture'],
        default: 'pending'
      },
      paidAt: Date,
      latePaymentAt: Date,
      reversedAt: Date,
      history: [
        {
          status: String,
          transactionID: String,
          recordedAt: Date
        }
      ],
      expiryTime: Date,
      midtransOrderID: String,
      midtransTransactionID: String,
      url: String
    },
    shipping: {
      status: {
        type: String,
        enum: ['cancelled', 'processing', 'shipped', 'delivered', 'pending'],
        default: 'pending'
      },
      address: {
        recipientName: { type: String, required: true },
        phoneNumber: { type: String, required: true },
        fullAddress: { type: String, required: true },
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        notes: String
      },
      deliveryMethod: { type: String, enum: ['self-delivery', 'courier'] },
      courier: String,
      fee: Number,
      trackingNumber: String,
      shippedAt: Date,
      deliveredAt: Date,
      proofImage: {
        imageURL: String,
        imagePublicID: String
      }
    }
  },
  { timestamps: true }
)

OrderSchemaModel.index({ user: 1, createdAt: -1 })
  .index({ 'payment.status': 1, createdAt: -1 })
  .index({ 'payment.status': 1, 'payment.expiryTime': 1 })
  .index({ 'payment.status': 1, 'payment.paidAt': 1 })
  .index({ 'shipping.status': 1, createdAt: -1 })

const OrderModel = model('Order', OrderSchemaModel)

export { OrderModel, OrderSchemaModel }
