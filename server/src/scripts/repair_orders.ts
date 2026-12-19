// One-time repair for ADR-005 and F-09. Dry run by default; writes only with --apply.
// Usage: DB_URL=<url> node src/scripts/repair_orders.ts [--apply]
import mongoose from 'mongoose'

import { CartModel as Carts } from '../api/cart/cart.model.ts'
import { DB_URL } from '../core/config.ts'
import { OrderModel as Orders } from '../api/order/order.model.ts'
import { ProductModel as Products } from '../api/product/product.model.ts'

type CartLine = { product: mongoose.Types.ObjectId; quantity: number; addedAt: Date }

const apply = process.argv.includes('--apply')
const counts = {
  ordersChecked: 0,
  ordersPriceFilled: 0,
  ordersPriceLeftEmpty: 0,
  cartsMerged: 0,
  duplicateCartLinesMerged: 0
}

// *************** ORDER LINES ***************
const RepairOrderLines = async () => {
  const orders = await Orders.find({ 'products.price': { $exists: false } })
  for (const order of orders) {
    counts.ordersChecked++
    const products = await Products.find({ _id: { $in: order.products.map((l) => l.product) } })
      .select('name price weightPerUnit')
      .lean()
    const byId = new Map(products.map((product) => [String(product._id), product]))

    // One line: the price is what was paid. More lines: current prices count only if they add up
    let prices: (number | undefined)[]
    const [only] = order.products
    if (order.products.length === 1 && only) {
      prices = [order.totalPrice / only.quantity]
    } else {
      const current = order.products.map((line) => byId.get(String(line.product))?.price)
      const sum = current.reduce<number>(
        (acc, price, i) => acc + (price ?? NaN) * order.products[i]!.quantity,
        0
      )
      prices = sum === order.totalPrice ? current : order.products.map(() => undefined)
    }

    const set: Record<string, unknown> = {}
    order.products.forEach((line, i) => {
      if (line.price === undefined && prices[i] !== undefined)
        set[`products.${i}.price`] = prices[i]
      const product = byId.get(String(line.product))
      if (product && line.name === undefined) set[`products.${i}.name`] = product.name
      if (product && line.weightPerUnit === undefined)
        set[`products.${i}.weightPerUnit`] = product.weightPerUnit
    })

    if (prices.some((price) => price === undefined)) counts.ordersPriceLeftEmpty++
    else counts.ordersPriceFilled++
    if (apply && Object.keys(set).length > 0)
      await Orders.updateOne({ _id: order._id }, { $set: set }, { timestamps: false })
  }
}

// *************** CARTS ***************
const RepairCarts = async () => {
  const carts = await Carts.find().sort({ createdAt: 1 })
  const byUser = new Map<string, typeof carts>()
  for (const cart of carts) {
    const key = String(cart.user)
    byUser.set(key, [...(byUser.get(key) ?? []), cart])
  }

  for (const group of byUser.values()) {
    const [keeper] = group
    if (!keeper) continue

    const lines = new Map<string, CartLine>()
    let lineCount = 0
    for (const cart of group) {
      for (const line of cart.products) {
        lineCount++
        const exist = lines.get(String(line.product))
        if (exist) exist.quantity += line.quantity
        else {
          const { product, quantity, addedAt } = line
          lines.set(String(product), { product, quantity, addedAt })
        }
      }
    }

    const duplicateLines = lineCount - lines.size
    if (group.length === 1 && duplicateLines === 0) continue

    counts.cartsMerged += group.length - 1
    counts.duplicateCartLinesMerged += duplicateLines
    if (!apply) continue

    await Carts.updateOne({ _id: keeper._id }, { $set: { products: [...lines.values()] } })
    await Carts.deleteMany({ _id: { $in: group.slice(1).map((cart) => cart._id) } })
  }
}

const Run = async () => {
  if (!DB_URL) throw new Error('DB_URL is not defined')
  // autoIndex would build indexes even in a dry run
  await mongoose.connect(DB_URL, { autoIndex: false })

  await RepairOrderLines()
  await RepairCarts()
  if (apply) await Carts.createIndexes()

  console.log(apply ? 'APPLIED' : 'DRY RUN (no change written; use --apply)')
  console.log(counts)
}

try {
  await Run()
} finally {
  await mongoose.disconnect()
}
