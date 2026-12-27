import { Outlet } from 'react-router'

import type { Route } from './+types/shop.layout'
import { CartQuery } from '~/api/cart/cart.api'
import { Footer } from '~/shared/components/footer'
import { Navigation } from '~/shared/components/navigation'
import { queryClient } from '~/shared/utils/query.utils'
import { SessionQuery } from '~/api/auth/auth.api'
import { UserQuery } from '~/api/user/user.api'

const clientLoader = async () => {
  const session = await queryClient.fetchQuery(SessionQuery()).catch(() => null)
  if (session?.role !== 'customer') return { signedIn: false, avatarURL: undefined, cartCount: 0 }

  const [cart, user] = await Promise.all([
    queryClient.fetchQuery(CartQuery()).catch(() => null),
    queryClient.fetchQuery(UserQuery()).catch(() => null)
  ])
  return {
    signedIn: true,
    avatarURL: user?.avatar?.imageURL,
    cartCount: cart?.products.reduce((total, item) => total + item.quantity, 0) ?? 0
  }
}

const ShopLayout = ({ loaderData }: Route.ComponentProps) => (
  <>
    <Navigation {...loaderData} />
    <main>
      <Outlet />
    </main>
    <Footer />
  </>
)

export { clientLoader, ShopLayout as default }
