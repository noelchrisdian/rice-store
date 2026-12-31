import { queryOptions } from '@tanstack/react-query'

import type { Account, Session } from './auth.type'
import type {
  SignInInput,
  SignUpInput,
  UpdatePasswordInput,
  UpdateUserInput
} from './auth.schema'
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

const UpdatePassword = (input: UpdatePasswordInput) =>
  Request('/change-password', { method: 'PUT', body: JSON.stringify(input) })

const UpdateUser = (input: UpdateUserInput) => {
  const body = new FormData()
  Object.entries(input).forEach(([field, value]) => body.append(field, value))
  return Request('/change-profile', { method: 'PUT', body })
}

export { SessionQuery, SignIn, SignOut, SignUp, UpdatePassword, UpdateUser }
