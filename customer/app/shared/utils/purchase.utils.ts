import type { CartItem } from '~/api/cart/cart.type'
import type { Product } from '~/api/product/product.type'

type PurchaseLine = { name: string; product?: string; quantity: number }

const PlanPurchase = (lines: PurchaseLine[], products: Product[], items: CartItem[]) => {
  const plan = lines.map(({ name, product = '', quantity }) => {
    const stock = products.find(({ _id }) => _id === product)?.stock ?? 0
    const present = items.find((item) => item.product._id === product)?.quantity ?? 0
    const total = Math.max(present, Math.min(quantity, stock))
    return { added: total - present, name, product, quantity, stock, total }
  })
  if (plan.every(({ stock }) => stock === 0)) return null

  const problems = plan.filter(({ quantity, stock, total }) => stock === 0 || total < quantity)
  const [problem] = problems

  return {
    additions: plan
      .filter(({ added }) => added > 0)
      .map(({ added, product }) => ({ product, quantity: added })),
    complete: !problem,
    message: !problem
      ? 'Beras sudah ada di keranjang'
      : problems.length > 1
        ? 'Stok beberapa beras tidak cukup, periksa jumlahnya'
        : problem.stock === 0
          ? `${problem.name} sedang habis, beras lainnya ada di keranjang`
          : `Stok ${problem.name} tidak cukup, hanya ${problem.total} yang ada di keranjang`
  }
}

export type { PurchaseLine }
export { PlanPurchase }
