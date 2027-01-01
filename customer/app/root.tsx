import type { ReactNode } from 'react'
import { buttonVariants, Spinner, Toast, useMediaQuery } from '@heroui/react'
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration
} from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'

import type { Route } from './+types/root'
import { queryClient } from './shared/utils/query.utils'
import './app.css'

const links: Route.LinksFunction = () => [
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
  ...['/fonts/rubik.woff2', '/fonts/nunito_sans.woff2'].map((href) => ({
    rel: 'preload',
    href,
    as: 'font' as const,
    type: 'font/woff2',
    crossOrigin: 'anonymous' as const
  }))
]

const meta: Route.MetaFunction = () => [{ title: 'Toko Beras AD' }]

const Layout = ({ children }: { children: ReactNode }) => (
  <html lang="id" className="light" data-theme="light">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <Meta />
      <Links />
    </head>
    <body className="bg-background font-sans text-foreground">
      {children}
      <ScrollRestoration />
      <Scripts />
    </body>
  </html>
)

const HydrateFallback = () => (
  <main className="grid min-h-dvh place-content-center justify-items-center gap-4">
    <p className="font-heading text-xl font-semibold text-accent">Toko Beras AD</p>
    <Spinner aria-label="Memuat" />
  </main>
)

const ErrorBoundary = ({ error }: Route.ErrorBoundaryProps) => (
  <main className="grid min-h-dvh place-content-center justify-items-center gap-6 p-4 text-center">
    <h1 className="text-[32px] leading-tight font-bold">
      {isRouteErrorResponse(error) && error.status === 404
        ? 'Halaman tidak ditemukan'
        : 'Terjadi kesalahan'}
    </h1>
    <Link className={buttonVariants()} to="/" reloadDocument>
      Kembali ke beranda
    </Link>
  </main>
)

const App = () => {
  const desktop = useMediaQuery('(width >= 64rem)')

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toast.Provider placement={desktop ? 'top' : 'bottom'} />
    </QueryClientProvider>
  )
}

export { ErrorBoundary, HydrateFallback, Layout, links, meta, App as default }
