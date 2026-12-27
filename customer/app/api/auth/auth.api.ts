import { queryOptions } from '@tanstack/react-query'

import type { Session } from './auth.type'
import { ApiError, Request } from '~/shared/utils/api.utils'

const SessionQuery = () =>
  queryOptions({
    queryKey: ['session'],
    queryFn: async () => {
      try {
        return await Request<Session>('/me')
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    }
  })

export { SessionQuery }
