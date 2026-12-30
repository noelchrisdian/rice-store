import { Outlet } from 'react-router'

import type { Route } from './+types/shop.layout'
import { CartQuery } from '~/api/cart/cart.api'
import { Footer } from '~/shared/components/footer'
import { Navigation } from '~/shared/components/navigation'
import { queryClient } from '~/shared/utils/query.utils'
import { SessionQuery } from '~/api/auth/auth.api'
import { UserQuery } from '~/api/user/user.api'

const clientLoader = async () => {
  const session = await queryClient.query(SessionQuery()).catch(() => null)
  if (session?.role !== 'customer') {
    return { signedIn: false, avatarURL: undefined, cartCount: 0, cartItems: [] }
  }

  const [cart, user] = await Promise.all([
    queryClient.query(CartQuery()).catch(() => null),
    queryClient.query(UserQuery()).catch(() => null)
  ])
  return {
    signedIn: true,
    avatarURL: user?.avatar?.imageURL,
    cartCount: cart?.products.reduce((total, item) => total + item.quantity, 0) ?? 0,
    cartItems: cart?.products ?? []
  }
}

const ShopLayout = ({ loaderData }: Route.ComponentProps) => (
  <div className="flex min-h-dvh flex-col">
    <Navigation {...loaderData} />
    <main className="grow">
      <Outlet />
    </main>
    <Footer />
  </div>
)

export { clientLoader, ShopLayout as default }
