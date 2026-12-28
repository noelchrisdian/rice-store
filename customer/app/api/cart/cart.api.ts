import { queryOptions } from '@tanstack/react-query'

import type { Cart, SavedCart } from './cart.type'
import { Request } from '~/shared/utils/api.utils'

const AddCartItem = async (product: string, quantity: number) =>
  (
    await Request<{ data: SavedCart }>('/customers/cart', {
      method: 'POST',
      body: JSON.stringify({ products: [{ product, quantity }] })
    })
  ).data

const CartQuery = () =>
  queryOptions({
    queryKey: ['cart'],
    queryFn: async () => (await Request<{ data: Cart }>('/customers/cart')).data
  })

const UpdateCartItem = async (product: string, quantity: number) =>
  (
    await Request<{ data: SavedCart }>('/customers/cart', {
      method: 'PATCH',
      body: JSON.stringify({ products: [{ product, quantity }] })
    })
  ).data

export { AddCartItem, CartQuery, UpdateCartItem }
