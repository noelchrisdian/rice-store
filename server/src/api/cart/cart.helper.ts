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

const CopyLines = (cart: Cart): CartRequest['products'] =>
  cart.products.map(({ product, weightPerUnit, quantity }) => ({
    product: String(product),
    weightPerUnit,
    quantity
  }))

const CheckStock = async (
  raised: CartRequest['products'],
  lines: CartRequest['products']
): Promise<void> => {
  const productIds = raised.map((item) => item.product)
  const [inventories, products] = await Promise.all([
    Inventories.find({
      product: { $in: productIds },
      remaining: { $gt: 0 },
      expiredAt: { $gt: new Date() }
    })
      .select('product remaining')
      .lean(),
    Products.find({ _id: { $in: productIds } })
      .select('sizes')
      .lean()
  ])

  for (const item of raised) {
    const product = products.find(({ _id }) => String(_id) === item.product)
    if (!product) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

    const weights = product.sizes.map((size) => size.weightPerUnit)
    if (!weights.includes(item.weightPerUnit)) throw new ErrorResponse(404, 'SIZE NOT FOUND')

    const totalRemaining = inventories
      .filter((inventory) => String(inventory.product) === item.product)
      .reduce((total, inventory) => total + inventory.remaining, 0)
    if (!totalRemaining) throw new ErrorResponse(404, 'STOCK NOT FOUND')

    const requiredKg = lines
      .filter((line) => line.product === item.product && weights.includes(line.weightPerUnit))
      .reduce((total, line) => total + line.quantity * line.weightPerUnit, 0)
    if (requiredKg > totalRemaining) throw new ErrorResponse(400, 'INSUFFICIENT STOCK')
  }
}

const GetCartHelper = async (user: UserAuthentication): Promise<CartResponse> => {
  const cart = await Carts.findOne({ user: user.id })
    .select('-__v')
    .populate<{ products: PopulatedCartItem[] }>({
      path: 'products.product',
      select: 'name slug sizes images inventories',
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

  const lines = cart.products.flatMap(({ _id, product, weightPerUnit, quantity, addedAt }) => {
    const size = product?.sizes.find((size) => size.weightPerUnit === weightPerUnit)
    return product && size
      ? [{ _id, product, weightPerUnit, price: size.price, quantity, addedAt }]
      : []
  })
  if (lines.length < cart.products.length) {
    const removed = cart.products.filter(({ _id }) => !lines.some((line) => line._id.equals(_id)))
    await Carts.updateOne(
      { _id: cart._id },
      { $pull: { products: { _id: { $in: removed.map(({ _id }) => _id) } } } }
    )
  }

  const total = lines.reduce((acc, line) => acc + line.price * line.quantity, 0)

  return {
    _id: String(cart._id),
    user: user.id,
    products: lines.map(({ _id, product, weightPerUnit, price, quantity, addedAt }) => ({
      _id: String(_id),
      weightPerUnit,
      price,
      quantity,
      addedAt: addedAt.toISOString(),
      product: {
        _id: String(product._id),
        name: product.name,
        slug: product.slug,
        images: product.images,
        stockKg: product.stockKg,
        inventories: product.inventories.map((inventory) => ({
          _id: String(inventory._id),
          remaining: inventory.remaining
        }))
      }
    })),
    createdAt: cart.createdAt.toISOString(),
    updatedAt: cart.updatedAt.toISOString(),
    total
  }
}

const AddItemHelper = async (data: CartRequest, user: UserAuthentication): Promise<Cart> => {
  const cart = await Carts.findOneAndUpdate(
    { user: user.id },
    { $setOnInsert: { products: [] } },
    { upsert: true, new: true }
  )

  const lines = CopyLines(cart)
  for (const item of data.products) {
    const line = lines.find(
      ({ product, weightPerUnit }) =>
        product === item.product && weightPerUnit === item.weightPerUnit
    )
    if (line) line.quantity += item.quantity
    else lines.push({ ...item })
  }
  await CheckStock(data.products, lines)

  for (const { product, weightPerUnit, quantity } of data.products) {
    const match = { $elemMatch: { product, weightPerUnit } }
    const { matchedCount } = await Carts.updateOne(
      { _id: cart._id, products: match },
      { $inc: { 'products.$.quantity': quantity } }
    )
    if (matchedCount > 0) continue

    const pushed = await Carts.updateOne(
      { _id: cart._id, products: { $not: match } },
      { $push: { products: { product, weightPerUnit, quantity } } }
    )
    if (pushed.matchedCount === 0) {
      await Carts.updateOne(
        { _id: cart._id, products: match },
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
  if (!cart) throw new ErrorResponse(404, 'CART NOT FOUND')

  const lines = CopyLines(cart)
  const changed = new Set<(typeof lines)[number]>()
  const raised = []
  for (const item of data.products) {
    const line = lines.find(
      ({ product, weightPerUnit }) =>
        product === item.product && weightPerUnit === item.weightPerUnit
    )
    if (!line) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')

    if (item.quantity > line.quantity) raised.push(item)
    line.quantity = item.quantity
    changed.add(line)
  }
  if (raised.length > 0) await CheckStock(raised, lines)

  for (const { product, weightPerUnit, quantity } of changed) {
    const { matchedCount } = await Carts.updateOne(
      { _id: cart._id, products: { $elemMatch: { product, weightPerUnit } } },
      quantity === 0
        ? { $pull: { products: { product, weightPerUnit } } }
        : { $set: { 'products.$.quantity': quantity } }
    )
    if (matchedCount === 0) throw new ErrorResponse(404, 'PRODUCT NOT FOUND')
  }

  const updated = await Carts.findById(cart._id)
  if (!updated) throw new ErrorResponse(500, 'FAILED TO UPDATE CART')

  return updated
}

export { AddItemHelper, GetCartHelper, UpdateCartHelper }
