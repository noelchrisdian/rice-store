import { model, Schema } from 'mongoose'

const ProductSchemaModel = new Schema(
  {
    name: {
      type: String,
      required: true
    },
    price: {
      type: Number,
      required: true
    },
    image: {
      imageURL: {
        type: String,
        required: true
      },
      imagePublicID: {
        type: String,
        required: true
      }
    },
    description: {
      type: String
    },
    unit: {
      type: String,
      default: 'package'
    },
    weightPerUnit: {
      type: Number,
      required: true,
      default: 5
    },
    inventories: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Inventory',
        required: true
      }
    ]
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
)

type StockInventory = {
  remaining: number
  expiredAt: Date
}

// Needs `inventories` populated with `remaining expiredAt`; expired batches do not count (ADR-006)
ProductSchemaModel.virtual('stock').get(function () {
  // A query that does not select `inventories` leaves it undefined
  const inventories = (this.inventories ?? []) as unknown as StockInventory[]
  const now = new Date()
  const totalKg = inventories
    .filter((inventory) => inventory.expiredAt > now)
    .reduce((acc, inventory) => acc + inventory.remaining, 0)

  return Math.floor(totalKg / this.weightPerUnit)
})

const ProductModel = model('Product', ProductSchemaModel)

export { ProductModel, ProductSchemaModel }
