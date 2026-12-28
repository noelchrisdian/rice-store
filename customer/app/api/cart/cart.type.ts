type Cart = {
  products: { product: { _id: string }; quantity: number }[]
}

type SavedCart = {
  products: { product: string; quantity: number }[]
}

export type { Cart, SavedCart }
