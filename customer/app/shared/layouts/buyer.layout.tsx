import { Outlet, redirect, replace } from 'react-router'

import type { Route } from './+types/buyer.layout'
import { ApiError } from '~/shared/utils/api.utils'
import { queryClient } from '~/shared/utils/query.utils'
import { SessionQuery } from '~/api/auth/auth.api'

const clientMiddleware: Route.ClientMiddlewareFunction[] = [
  async ({ request }, next) => {
    const { pathname, search } = new URL(request.url)
    const path = pathname + search
    const alreadyHere = window.location.pathname + window.location.search === path
    const signIn = (alreadyHere ? replace : redirect)(`/masuk?lanjut=${encodeURIComponent(path)}`)

    const session = await queryClient.query(SessionQuery())
    if (session?.role !== 'customer') throw signIn

    const results = await next()
    const expired = Object.values(results).some(
      ({ result }) => result instanceof ApiError && result.status === 401
    )
    if (expired) {
      queryClient.clear()
      throw signIn
    }
  }
]

const BuyerLayout = () => <Outlet />

export { BuyerLayout as default, clientMiddleware }
