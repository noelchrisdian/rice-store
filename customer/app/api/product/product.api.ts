import { queryOptions } from '@tanstack/react-query'

import type { Product } from './product.type'
import { Request } from '~/shared/utils/api.utils'

const ProductsQuery = () =>
  queryOptions({
    queryKey: ['products'],
    queryFn: async () => (await Request<{ data: Product[] }>('/products')).data
  })

export { ProductsQuery }
