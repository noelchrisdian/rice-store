import { queryOptions } from '@tanstack/react-query'

import type { Address } from './address.type'
import type { AddressInput } from './address.schema'
import { Request } from '~/shared/utils/api.utils'

const AddressesQuery = () =>
  queryOptions({
    queryKey: ['addresses'],
    queryFn: async () => (await Request<{ data: Address[] }>('/customers/addresses')).data
  })

const CreateAddress = (address: AddressInput) =>
  Request<{ data: { _id: string } }>('/customers/addresses', {
    method: 'POST',
    body: JSON.stringify(address)
  })

const DeleteAddress = (id: string) =>
  Request(`/customers/addresses/${id}`, { method: 'DELETE' })

const SetDefaultAddress = (id: string) =>
  Request(`/customers/addresses/${id}/default`, { method: 'PATCH' })

const UpdateAddress = (id: string, address: AddressInput) =>
  Request<{ data: { _id: string } }>(`/customers/addresses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(address)
  })

export { AddressesQuery, CreateAddress, DeleteAddress, SetDefaultAddress, UpdateAddress }
