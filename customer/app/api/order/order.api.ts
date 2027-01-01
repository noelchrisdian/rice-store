import { queryOptions } from '@tanstack/react-query'

import type { CreatedOrder, Order, OrderInput } from './order.type'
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
      (await Request<{ data: Order }>(`/customers/orders/${encodeURIComponent(id)}`)).data
  })

export { CancelOrder, CreateOrder, OrderQuery }
