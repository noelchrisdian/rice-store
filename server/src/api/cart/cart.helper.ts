import type { UserAuthentication } from '../../shared/types/user.type.ts'
import {
  type Cart,
  type CartRequest,
  type CartResponse,
  type PopulatedCartItem
} from './cart.type.ts'
import { CartModel as Carts } from './cart.model.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'
import { InventoryModel as Inventories } from '../inventory/inventory.model.ts'
import { ProductModel as Products } from '../product/product.model.ts'

// Final quantities per product. Early warning only; the reservation at checkout is final (ADR-007)
const CheckStock = async (items: CartRequest['products']): Promise<void> => {
  const productIds = items.map((item) => item.product)
  const [inventories, products] = await Promise.all([
    Inventories.find({
      product: { $in: productIds },
      remaining: { $gt: 0 },
      expiredAt: { $gt: new Date() }
    })
      .select('product remaining')
      .lean(),
    Products.find({ _id: { $in: productIds } })
      .select('weightPerUnit')
      .lean()
  ])

  const stockMap = new Map<string, number>()
  for (const item of inventories) {
    const key = String(item.product)
    stockMap.set(key, (stockMap.get(key) ?? 0) + item.remaining)
  }
  const weightMap = new Map(products.map((product) => [String(product._id), product.weightPerUnit]))

  for (const item of items) {
    const weightPerUnit = weightMap.get(item.product)
    if (weightPerUnit === undefined) throw new ErrorResponse(404, 'PRODUCT NOT EXIST')

    const totalRemaining = stockMap.get(item.product)
    if (!totalRemaining) throw new ErrorResponse(404, 'STOCK NOT FOUND')
    if (item.quantity * weightPerUnit > totalRemaining)
      throw new ErrorResponse(400, 'INSUFFICIENT STOCK')
  }
}

const GetCartHelper = async (user: UserAuthentication): Promise<CartResponse> => {
  const cart = await Carts.findOne({ user: user.id })
    .select('-__v')
    .populate<{ products: PopulatedCartItem[] }>({
      path: 'products.product',
      select: 'name price image inventories weightPerUnit',
      populate: {
        path: 'inventories',
        select: 'remaining expiredAt'
      }
    })

  if (!cart) {
    return {
      user: user.id,
      products: [],
      total: 0
    }
  }

  // The client cannot remove a line whose product is deleted, so the read removes it
  const deleted = cart.products.filter((item) => !item.product)
  if (deleted.length > 0) {
    await Carts.updateOne(
      { _id: cart._id },
      { $pull: { products: { _id: { $in: deleted.map((item) => item._id) } } } }
    )
  }
  const lines = cart.products.filter((item) => item.product)

  const total = lines.reduce((acc, item) => acc + item.product!.price * item.quantity, 0)

  return {
    _id: String(cart._id),
    user: user.id,
    products: lines.map((item) => {
      const product = item.product!
      return {
        _id: String(item._id),
        quantity: item.quantity,
        addedAt: item.addedAt.toISOString(),
        product: {
          _id: String(product._id),
          name: product.name,
          price: product.price,
          weightPerUnit: product.weightPerUnit,
          image: product.image,
          stock: product.stock,
          inventories: product.inventories.map((inventory) => ({
            _id: String(inventory._id),
            remaining: inventory.remaining
          }))
        }
      }
    }),
    createdAt: cart.createdAt.toISOString(),
    updatedAt: cart.updatedAt.toISOString(),
    total
  }
}

const AddItemHelper = async (data: CartRequest, user: UserAuthentication): Promise<Cart> => {
  // Equal products become one entry; quantities are added
  const added = new Map<string, number>()
  for (const item of data.products) {
    added.set(item.product, (added.get(item.product) ?? 0) + item.quantity)
  }

  // The unique index on `user` makes two simultaneous first requests share one cart
  const cart = await Carts.findOneAndUpdate(
    { user: user.id },
    { $setOnInsert: { products: [] } },
    { upsert: true, new: true }
  )

  const final = [...added].map(([product, quantity]) => {
    const exist = cart.products.find((line) => String(line.product) === product)
    return { product, quantity: quantity + (exist?.quantity ?? 0) }
  })
  await CheckStock(final)

  for (const [product, quantity] of added) {
    const { matchedCount } = await Carts.updateOne(
      { _id: cart._id, 'products.product': product },
      { $inc: { 'products.$.quantity': quantity } }
    )
    if (matchedCount > 0) continue

    // A simultaneous request may add the line between the updates; the guard prevents a duplicate
    const pushed = await Carts.updateOne(
      { _id: cart._id, 'products.product': { $ne: product } },
      { $push: { products: { product, quantity } } }
    )
    if (pushed.matchedCount === 0) {
      await Carts.updateOne(
        { _id: cart._id, 'products.product': product },
        { $inc: { 'products.$.quantity': quantity } }
      )
    }
  }

  const updated = await Carts.findById(cart._id)
  if (!updated) throw new ErrorResponse(500, 'FAILED TO UPDATE CART')

  return updated
}

const UpdateCartHelper = async (data: CartRequest, user: UserAuthentication): Promise<Cart> => {
  const cart = await Carts.findOne({ user: user.id })
  if (!cart) throw new ErrorResponse(404, 'CART NOT EXIST')

  // The last quantity for a product wins
  const wanted = new Map(data.products.map((item) => [item.product, item.quantity]))
  for (const product of wanted.keys()) {
    if (!cart.products.some((item) => String(item.product) === product))
      throw new ErrorResponse(404, 'PRODUCT NOT EXIST')
  }

  const checked = [...wanted]
    .filter(([, quantity]) => quantity !== 0)
    .map(([product, quantity]) => ({ product, quantity }))
  if (checked.length > 0) await CheckStock(checked)

  for (const [product, quantity] of wanted) {
    const exist = cart.products.find((item) => String(item.product) === product)!
    if (quantity === 0) {
      cart.products.pull(exist._id)
    } else {
      exist.quantity = quantity
    }
  }
  await cart.save()

  return cart
}

export { AddItemHelper, GetCartHelper, UpdateCartHelper }
