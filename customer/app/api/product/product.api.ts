import { queryOptions } from '@tanstack/react-query'

import type { Product } from './product.type'
import { queryClient } from '~/shared/utils/query.utils'
import { Request } from '~/shared/utils/api.utils'

const ProductQuery = (slug: string) =>
  queryOptions({
    queryKey: ['products', slug],
    queryFn: async () =>
      (await Request<{ data: Product }>(`/products/${encodeURIComponent(slug)}`)).data,
    initialData: () =>
      queryClient
        .getQueryData(ProductsQuery().queryKey)
        ?.find((product) => product.slug === slug),
    initialDataUpdatedAt: () => queryClient.getQueryState(['products'])?.dataUpdatedAt
  })

const ProductsQuery = () =>
  queryOptions({
    queryKey: ['products'],
    queryFn: async () => (await Request<{ data: Product[] }>('/products')).data
  })

export { ProductQuery, ProductsQuery }
