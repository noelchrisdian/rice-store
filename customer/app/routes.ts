import type { RouteConfig } from '@react-router/dev/routes'
import { index, layout, route } from '@react-router/dev/routes'

export default [
  layout('shared/layouts/shop.layout.tsx', [
    index('pages/home/home.page.tsx'),
    route('produk/:slug', 'pages/product/product.page.tsx'),
    layout('shared/layouts/buyer.layout.tsx', [
      route('keranjang', 'pages/cart/cart.page.tsx'),
      route('checkout', 'pages/checkout/checkout.page.tsx'),
      route('pesanan', 'pages/orders/orders.page.tsx'),
      route('pesanan/:id', 'pages/order/order.page.tsx'),
      route('pesanan/:id/invoice', 'pages/invoice/invoice.page.tsx'),
      route('pesanan/konfirmasi', 'pages/payment_result/payment_result.page.tsx'),
      route('akun', 'pages/account/account.page.tsx'),
      route('akun/profil', 'pages/profile/profile.page.tsx'),
      route('akun/alamat', 'pages/addresses/addresses.page.tsx'),
      route('akun/alamat/:id', 'pages/address_form/address_form.page.tsx')
    ])
  ]),
  layout('shared/layouts/auth.layout.tsx', [
    route('masuk', 'pages/sign_in/sign_in.page.tsx'),
    route('daftar', 'pages/sign_up/sign_up.page.tsx')
  ])
] satisfies RouteConfig
