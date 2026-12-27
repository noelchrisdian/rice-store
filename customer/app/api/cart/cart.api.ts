import { queryOptions } from '@tanstack/react-query'

import type { Cart } from './cart.type'
import { Request } from '~/shared/utils/api.utils'

const AddCartItem = (product: string) =>
  Request('/customers/cart', {
    method: 'POST',
    body: JSON.stringify({ products: [{ product, quantity: 1 }] })
  })

const CartQuery = () =>
  queryOptions({
    queryKey: ['cart'],
    queryFn: async () => (await Request<{ data: Cart }>('/customers/cart')).data
  })

export { AddCartItem, CartQuery }
