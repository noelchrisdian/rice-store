import { Avatar, Badge } from '@heroui/react'
import { ArrowLeft, House, ReceiptText, ShoppingBag, UserRound, Wheat } from 'lucide-react'
import { Link, NavLink, useLocation, useMatch, useNavigate } from 'react-router'

type NavigationProps = {
  signedIn: boolean
  avatarURL: string | undefined
  cartCount: number
}

const Navigation = ({ signedIn, avatarURL, cartCount }: NavigationProps) => {
  const { hash, key, pathname } = useLocation()
  const navigate = useNavigate()
  const productPage = useMatch('/produk/:slug')
  const account = signedIn
    ? {
        to: '/akun',
        label: 'Akun',
        icon: (
          <Avatar className="size-7 rounded-full ring-2 ring-accent [&_svg]:size-5">
            <Avatar.Image alt="" className="object-cover" src={avatarURL} />
            <Avatar.Fallback className="bg-surface text-accent-hover">
              <UserRound aria-hidden />
            </Avatar.Fallback>
          </Avatar>
        )
      }
    : { to: '/masuk', label: 'Masuk', icon: <UserRound aria-hidden /> }
  const cart = {
    to: '/keranjang',
    label: 'Keranjang',
    icon: (
      <Badge.Anchor>
        <ShoppingBag aria-hidden />
        {cartCount > 0 && (
          <Badge
            aria-hidden
            className="cart-count min-h-4.5 min-w-4.5 text-xs font-semibold"
            color="accent"
            key={cartCount}
            size="sm"
          >
            {cartCount}
          </Badge>
        )}
      </Badge.Anchor>
    )
  }
  const orders = { to: '/pesanan', label: 'Pesanan', icon: <ReceiptText aria-hidden /> }

  const desktopItem =
    'flex h-11 items-center gap-2 rounded-full px-3.5 font-semibold transition-[color,background-color,scale] duration-150 ease-out-quint motion-safe:active:scale-97 not-aria-[current]:hover:bg-accent/12 aria-[current]:bg-accent aria-[current]:text-accent-foreground [&_svg]:size-5'

  return (
    <>
      {productPage ? (
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-background px-1.5 text-accent-hover sm:px-3.5 lg:hidden">
          <button
            aria-label="Kembali"
            className="grid size-11 cursor-pointer place-items-center rounded-full transition-[scale] duration-150 ease-out-quint motion-safe:active:scale-90"
            onClick={() => (key === 'default' ? navigate('/#produk') : navigate(-1))}
            type="button"
          >
            <ArrowLeft aria-hidden />
          </button>
          <Link className="font-heading text-xl font-semibold text-accent" to="/">
            Toko Beras AD
          </Link>
          <Link
            aria-label="Keranjang"
            className="grid size-11 place-items-center rounded-full transition-[scale] duration-150 ease-out-quint motion-safe:active:scale-90"
            to="/keranjang"
          >
            {cart.icon}
          </Link>
        </header>
      ) : (
        <header className="lg:hidden">
          <Link
            className="flex h-14 items-center px-4 font-heading text-xl font-semibold text-accent sm:px-6"
            to="/"
          >
            Toko Beras AD
          </Link>
        </header>
      )}

      <nav
        aria-label="Navigasi utama"
        className="glass fixed top-7 left-1/2 z-20 hidden h-15 -translate-x-1/2 items-center pr-3 pl-7 whitespace-nowrap lg:flex"
      >
        <Link className="mr-5 font-heading text-xl font-semibold text-accent-hover" to="/">
          Toko Beras AD
        </Link>
        <Link
          aria-current={
            pathname === '/' && hash === '#produk' ? 'location' : productPage ? 'true' : undefined
          }
          className={desktopItem}
          to="/#produk"
        >
          <Wheat aria-hidden />
          Produk
        </Link>
        {[orders, cart, account].map(({ to, label, icon }) => (
          <NavLink className={desktopItem} key={to} to={to}>
            {icon}
            <span className={to === '/keranjang' && cartCount > 0 ? 'ml-1.5' : undefined}>
              {label}
            </span>
          </NavLink>
        ))}
      </nav>

      <nav
        aria-label="Navigasi utama"
        className={`glass fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 h-16 items-center justify-between px-2 sm:mx-auto sm:max-w-md lg:hidden ${productPage ? 'hidden' : 'flex'}`}
      >
        {[{ to: '/', label: 'Beranda', icon: <House aria-hidden /> }, cart, orders, account].map(
          ({ to, label, icon }) => (
            <NavLink
              className="flex h-12 min-w-12 items-center justify-center gap-2 rounded-full text-accent-hover transition-[color,background-color,scale] duration-150 ease-out-quint motion-safe:active:scale-97 aria-[current=page]:bg-accent aria-[current=page]:px-4.5 aria-[current=page]:font-semibold aria-[current=page]:text-accent-foreground"
              key={to}
              to={to}
            >
              {({ isActive }) => (
                <>
                  {icon}
                  <span className={isActive ? undefined : 'sr-only'}>{label}</span>
                </>
              )}
            </NavLink>
          )
        )}
      </nav>

      <p className="sr-only" role="status">
        {cartCount > 0 && `${cartCount} kemasan di keranjang`}
      </p>
    </>
  )
}

export { Navigation }
