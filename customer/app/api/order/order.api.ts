import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'

import type { CreatedOrder, Order, OrderInput, OrdersPage } from './order.type'
import { Request } from '~/shared/utils/api.utils'

const CancelOrder = async (id: string) =>
  (await Request<{ data: Order }>(`/customers/orders/${id}/cancel-order`, { method: 'POST' })).data

const CreateOrder = async (order: OrderInput) =>
  (
    await Request<{ data: CreatedOrder }>('/customers/orders', {
      method: 'POST',
      body: JSON.stringify(order)
    })
  ).data

const OrderQuery = (id: string) =>
  queryOptions({
    queryKey: ['orders', id],
    queryFn: async () =>
      (await Request<{ data: Order }>(`/customers/orders/${encodeURIComponent(id)}`)).data,
    staleTime: 0
  })

const OrdersQuery = (range: string, status: string) =>
  infiniteQueryOptions({
    queryKey: ['orders', 'list', range, status],
    queryFn: async ({ pageParam }) =>
      (
        await Request<{ data: OrdersPage }>(
          `/customers/orders?${new URLSearchParams({ limit: '10', page: String(pageParam), range, status })}`
        )
      ).data,
    gcTime: Infinity,
    getNextPageParam: ({ meta }) => (meta.page < meta.totalPages ? meta.page + 1 : undefined),
    initialPageParam: 1,
    staleTime: 0
  })

export { CancelOrder, CreateOrder, OrderQuery, OrdersQuery }
