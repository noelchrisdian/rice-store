import type { Product } from '~/api/product/product.type'

type CartItem = { product: Product; quantity: number }

type Cart = { products: CartItem[] }

type SavedCart = {
  products: { product: string; quantity: number }[]
}

export type { Cart, CartItem, SavedCart }
