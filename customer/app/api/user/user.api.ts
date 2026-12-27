import { queryOptions } from '@tanstack/react-query'

import type { User } from './user.type'
import { Request } from '~/shared/utils/api.utils'

const UserQuery = () =>
  queryOptions({
    queryKey: ['user'],
    queryFn: async () => (await Request<{ data: User }>('/customers/user')).data
  })

export { UserQuery }
