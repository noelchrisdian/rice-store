import { model, Schema } from 'mongoose'

const SizeSchemaModel = new Schema(
  {
    weightPerUnit: {
      type: Number,
      required: true
    },
    price: {
      type: Number,
      required: true
    }
  },
  { _id: false, id: false, toJSON: { virtuals: true } }
)

SizeSchemaModel.virtual('stock').get(function () {
  const { stockKg } = this.$parent() as unknown as { stockKg: number }
  return Math.floor(stockKg / this.weightPerUnit)
})

const ProductSchemaModel = new Schema(
  {
    name: {
      type: String,
      required: true
    },
    slug: {
      type: String,
      required: true,
      unique: true
    },
    sizes: [SizeSchemaModel],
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
    description: {
      type: String
    },
    unit: {
      type: String,
      default: 'package'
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

ProductSchemaModel.virtual('stockKg').get(function () {
  const inventories = (this.inventories ?? []) as unknown as StockInventory[]
  const now = new Date()

  return inventories
    .filter((inventory) => inventory.expiredAt > now)
    .reduce((acc, inventory) => acc + inventory.remaining, 0)
})

const ProductModel = model('Product', ProductSchemaModel)

export { ProductModel, ProductSchemaModel }
