import type { CartItem } from '~/api/cart/cart.type'

type CartLine = ReturnType<typeof DescribeCart>[number]

const DescribeCart = (items: CartItem[], changes: Record<string, number> = {}) => {
  const lines = items
    .map((item) => {
      const id = `${item.product._id}-${item.weightPerUnit}`
      return { ...item, id, quantity: changes[id] ?? item.quantity }
    })
    .filter(({ quantity }) => quantity > 0)

  return lines.map((line) => {
    const { product, quantity, weightPerUnit } = line
    const soldOut = weightPerUnit > product.stockKg
    const available = lines.filter(
      (other) => other.product._id === product._id && other.weightPerUnit <= product.stockKg
    )
    const usedKg = available.reduce((sum, other) => sum + other.quantity * other.weightPerUnit, 0)
    const stock = soldOut
      ? 0
      : quantity + Math.floor((product.stockKg - usedKg) / weightPerUnit)
    const left = available.length > 1 ? `${product.stockKg} kg` : stock

    return {
      ...line,
      problem:
        quantity > stock ? (soldOut ? 'Stok habis' : `Stok tinggal ${left}`) : undefined,
      soldOut,
      stock
    }
  })
}

export type { CartLine }
export { DescribeCart }
