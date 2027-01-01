import { Avatar, Badge } from '@heroui/react'
import { ArrowLeft, House, ReceiptText, ShoppingBag, UserRound, Wheat } from 'lucide-react'
import { Link, NavLink, useLocation, useMatch, useNavigate } from 'react-router'

type NavigationProps = {
  signedIn: boolean
  avatarURL: string | undefined
  cartCount: number
}

const Navigation = ({ signedIn, avatarURL, cartCount }: NavigationProps) => {
  const { hash, pathname } = useLocation()
  const navigate = useNavigate()
  const invoicePage = useMatch('/pesanan/:id/invoice')
  const paymentPage = useMatch('/pesanan/konfirmasi')
  const productPage = useMatch('/produk/:slug')
  const titledPage = [
    useMatch('/keranjang') && { title: 'Keranjang', back: '/' },
    useMatch('/checkout') && { title: 'Checkout', back: '/keranjang' },
    paymentPage && { title: 'Pembayaran', back: '/' },
    useMatch('/pesanan/:id') && { title: 'Detail pesanan', back: '/pesanan' },
    invoicePage && { title: 'Invoice', back: `/pesanan/${invoicePage.params.id}` },
    useMatch('/akun/profil') && { title: 'Ubah profil', back: '/akun' },
    useMatch('/akun/alamat') && { title: 'Alamat pengiriman', back: '/akun' },
    useMatch('/akun/alamat/tambah') && { title: 'Tambah alamat', back: '/akun/alamat' },
    useMatch('/akun/alamat/:id') && { title: 'Ubah alamat', back: '/akun/alamat' }
  ].find((page) => page !== null)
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
            className="cart-count min-h-4.5 min-w-4.5 text-xs font-semibold in-aria-[current]:border-accent in-aria-[current]:bg-surface in-aria-[current]:text-accent"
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
    'flex h-11 items-center gap-2 rounded-full px-3.5 font-semibold transition-[color,background-color,scale] duration-150 ease-out-quint motion-safe:active:scale-97 not-aria-[current]:hover:bg-accent/12 [&.pending:not([aria-current])]:bg-accent/12 aria-[current]:bg-accent aria-[current]:text-accent-foreground [&_svg]:size-5'

  return (
    <>
      {productPage || titledPage ? (
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-background px-1.5 text-accent-hover sm:px-3.5 lg:hidden print:hidden">
          <button
            aria-label="Kembali"
            className="grid size-11 cursor-pointer place-items-center rounded-full transition-[scale] duration-150 ease-out-quint motion-safe:active:scale-90"
            onClick={() =>
              window.history.state?.idx > 0 && !paymentPage
                ? navigate(-1)
                : navigate(titledPage?.back ?? '/#produk')
            }
            type="button"
          >
            <ArrowLeft aria-hidden />
          </button>
          {titledPage ? (
            <h1 className="mx-auto pr-11 text-xl font-semibold text-foreground">
              {titledPage.title}
            </h1>
          ) : (
            <>
              <Link className="font-heading text-xl font-semibold text-accent" to="/">
                Toko Beras AD
              </Link>
              <NavLink
                aria-label="Keranjang"
                className="grid size-11 place-items-center rounded-full transition-[background-color,scale] duration-150 ease-out-quint motion-safe:active:scale-90 [&.pending]:bg-accent/12"
                to="/keranjang"
              >
                {cart.icon}
              </NavLink>
            </>
          )}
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
        className="glass fixed top-7 left-1/2 z-20 hidden h-15 -translate-x-1/2 items-center pr-3 pl-7 whitespace-nowrap lg:flex print:hidden"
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
        {[cart, orders, account].map(({ to, label, icon }) => (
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
        className={`glass fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 h-16 items-center justify-between px-2 sm:mx-auto sm:max-w-md lg:hidden ${productPage || titledPage ? 'hidden' : 'flex'}`}
      >
        {[{ to: '/', label: 'Beranda', icon: <House aria-hidden /> }, cart, orders, account].map(
          ({ to, label, icon }) => (
            <NavLink
              className="flex h-12 min-w-12 items-center justify-center gap-2 rounded-full text-accent-hover transition-[color,background-color,scale] duration-150 ease-out-quint motion-safe:active:scale-97 [&.pending:not([aria-current])]:bg-accent/12 aria-[current=page]:bg-accent aria-[current=page]:px-4.5 aria-[current=page]:font-semibold aria-[current=page]:text-accent-foreground"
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
