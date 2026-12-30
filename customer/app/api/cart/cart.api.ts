import { queryOptions } from '@tanstack/react-query'

import type { Cart, SavedCart } from './cart.type'
import { Request } from '~/shared/utils/api.utils'

const AddCartItems = async (products: SavedCart['products']) =>
  (
    await Request<{ data: SavedCart }>('/customers/cart', {
      method: 'POST',
      body: JSON.stringify({ products })
    })
  ).data

const CartQuery = () =>
  queryOptions({
    queryKey: ['cart'],
    queryFn: async () => (await Request<{ data: Cart }>('/customers/cart')).data
  })

const UpdateCartItems = async (products: SavedCart['products']) =>
  (
    await Request<{ data: SavedCart }>('/customers/cart', {
      method: 'PATCH',
      body: JSON.stringify({ products })
    })
  ).data

export { AddCartItems, CartQuery, UpdateCartItems }
