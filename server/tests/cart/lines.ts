import type { Types } from 'mongoose'

import { CartModel as Carts } from '../../src/api/cart/cart.model.ts'

const SavedLines = async (user: { _id: Types.ObjectId }) => {
  const cart = await Carts.findOne({ user: user._id }).lean()
  return (cart?.products ?? []).map(({ product, weightPerUnit, quantity }) => ({
    product: String(product),
    weightPerUnit,
    quantity
  }))
}

export { SavedLines }
