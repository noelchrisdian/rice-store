import type { CartItem } from '~/api/cart/cart.type'
import type { Product } from '~/api/product/product.type'

type PurchaseLine = { name: string; product?: string; quantity: number; weightPerUnit: number }

const PlanPurchase = (lines: PurchaseLine[], products: Product[], items: CartItem[]) => {
  const freeKg = new Map(products.map(({ _id, stockKg }) => [_id, stockKg]))
  for (const { product, quantity, weightPerUnit } of items) {
    freeKg.set(product._id, (freeKg.get(product._id) ?? 0) - quantity * weightPerUnit)
  }

  const plan = lines.map(({ name, product = '', quantity, weightPerUnit }) => {
    const size = products
      .find(({ _id }) => _id === product)
      ?.sizes.find((size) => size.weightPerUnit === weightPerUnit)
    const present =
      items.find((item) => item.product._id === product && item.weightPerUnit === weightPerUnit)
        ?.quantity ?? 0
    const free = freeKg.get(product) ?? 0
    const added = size
      ? Math.max(0, Math.min(quantity - present, Math.floor(free / weightPerUnit)))
      : 0
    freeKg.set(product, free - added * weightPerUnit)
    const total = present + added

    return {
      added,
      name: `${name} ${weightPerUnit}\u00a0kg`,
      product,
      quantity,
      soldOut: !size?.stock || total === 0,
      total,
      weightPerUnit
    }
  })
  if (plan.every(({ soldOut }) => soldOut)) return null

  const problems = plan.filter(({ quantity, soldOut, total }) => soldOut || total < quantity)
  const [problem] = problems

  return {
    additions: plan
      .filter(({ added }) => added > 0)
      .map(({ added, product, weightPerUnit }) => ({ product, weightPerUnit, quantity: added })),
    complete: !problem,
    message: !problem
      ? 'Beras sudah ada di keranjang'
      : problems.length > 1
        ? 'Stok beberapa beras tidak cukup, periksa jumlahnya'
        : problem.soldOut
          ? `${problem.name} sedang habis, beras lainnya ada di keranjang`
          : `Stok ${problem.name} tidak cukup, hanya ${problem.total} yang ada di keranjang`
  }
}

export type { PurchaseLine }
export { PlanPurchase }
