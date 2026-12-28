import { queryOptions } from '@tanstack/react-query'

import type { Account, Session } from './auth.type'
import type { SignInInput, SignUpInput } from './auth.schema'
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

const SignIn = async (input: SignInInput) =>
  (
    await Request<{ data: Account }>('/sign-in', {
      method: 'POST',
      body: JSON.stringify(input)
    })
  ).data

const SignOut = () => Request('/sign-out', { method: 'POST' })

const SignUp = (input: SignUpInput) =>
  Request('/sign-up', { method: 'POST', body: JSON.stringify(input) })

export { SessionQuery, SignIn, SignOut, SignUp }
