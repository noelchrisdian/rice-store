import type { Product } from '~/api/product/product.type'

type CartItem = {
  product: Pick<Product, '_id' | 'images' | 'name' | 'slug' | 'stockKg'>
  weightPerUnit: number
  price: number
  quantity: number
}

type Cart = { products: CartItem[] }

type SavedCart = {
  products: { product: string; weightPerUnit: number; quantity: number }[]
}

export type { Cart, CartItem, SavedCart }
