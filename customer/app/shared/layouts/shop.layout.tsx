import { Outlet } from 'react-router'

import type { Route } from './+types/shop.layout'
import { CartQuery } from '~/api/cart/cart.api'
import { Footer } from '~/shared/components/footer'
import { Navigation } from '~/shared/components/navigation'
import { queryClient } from '~/shared/utils/query.utils'
import { SessionQuery } from '~/api/auth/auth.api'

const clientLoader = async () => {
  const session = await queryClient.fetchQuery(SessionQuery()).catch(() => null)
  if (session?.role !== 'customer') return { signedIn: false, cartCount: 0 }

  const cart = await queryClient.fetchQuery(CartQuery()).catch(() => null)
  return {
    signedIn: true,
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
