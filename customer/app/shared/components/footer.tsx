import { MapPin } from 'lucide-react'
import { Link, useMatch } from 'react-router'

const Footer = () => {
  const actionPage = [
    useMatch('/produk/:slug'),
    useMatch('/keranjang'),
    useMatch('/checkout'),
    useMatch('/pesanan/:id'),
    useMatch('/pesanan/:id/invoice'),
    useMatch('/akun/:page/*')
  ].some(Boolean)

  return (
    <footer
      className={`[--focus:white] bg-foreground pt-9 text-separator lg:mt-18 lg:pt-14 lg:pb-8 print:hidden ${actionPage ? 'mt-8 pb-[calc(2rem+env(safe-area-inset-bottom))]' : 'mt-14 pb-[calc(7rem+env(safe-area-inset-bottom))]'}`}
    >
      <div className="mx-auto grid max-w-7xl gap-7 px-4 sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
        <div>
          <p className="flex min-h-11 items-center font-heading text-xl font-semibold text-white">
            Toko Beras AD
          </p>
          <address className="-my-0.5 not-italic">
            Jalan Mrica 3 T26, Lembah Hijau
            <br />
            Magelang 56172, Jawa Tengah
          </address>
          <p className="mt-2.5">Buka Senin–Sabtu, 08.00–16.00</p>
          <a
            className="inline-flex min-h-11 items-center gap-2.5 underline underline-offset-4 transition-colors duration-150 hover:text-white"
            href="https://www.google.com/maps/search/?api=1&query=-7.505165,110.207374"
            rel="noreferrer"
            target="_blank"
          >
            <MapPin aria-hidden className="size-5" />
            Lihat di peta
          </a>
        </div>

        <ul>
          {[
            { to: '/faq', label: 'FAQ' },
            { to: '/syarat-dan-ketentuan', label: 'Syarat dan ketentuan' },
            { to: '/kebijakan-privasi', label: 'Kebijakan privasi' }
          ].map(({ to, label }) => (
            <li key={to}>
              <Link
                className="inline-flex min-h-11 items-center transition-colors duration-150 hover:text-white"
                to={to}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <ul className="-ml-2.75 flex">
          {['Instagram', 'Facebook', 'WhatsApp'].map((name) => (
            <li key={name}>
              <a
                className="grid size-11 place-items-center rounded-full transition-colors duration-150 hover:bg-white/10"
                href={`https://www.${name.toLowerCase()}.com`}
                rel="noreferrer"
                target="_blank"
              >
                <img alt={name} height={22} src={`/images/${name.toLowerCase()}.svg`} width={22} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}

export { Footer }
