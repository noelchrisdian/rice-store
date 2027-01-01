import { data, redirect, replace } from 'react-router'
import { toast } from '@heroui/react'

import type { PurchaseLine } from './purchase.utils'
import { AddCartItems, CartQuery } from '~/api/cart/cart.api'
import { ApiError } from './api.utils'
import { CancelOrder } from '~/api/order/order.api'
import { PlanPurchase } from './purchase.utils'
import { ProductsQuery } from '~/api/product/product.api'
import { queryClient } from './query.utils'

const BuyAgain = async (request: Request) => {
  const { pathname, search } = new URL(request.url)
  const lines: PurchaseLine[] = await request.json()

  try {
    const [products, cart] = await Promise.all([
      queryClient.query({ ...ProductsQuery(), staleTime: 0 }),
      queryClient.query({ ...CartQuery(), staleTime: 0 })
    ])
    const plan = PlanPurchase(lines, products, cart.products)
    if (!plan) {
      toast.danger('Beras ini sedang habis')
      return data(null, { status: 400 })
    }
    if (plan.additions.length > 0) await AddCartItems(plan.additions)
    await queryClient.invalidateQueries({ queryKey: ['cart'] })
    toast[plan.complete ? 'success' : 'warning'](plan.message)
    return redirect('/keranjang')
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      queryClient.clear()
      return replace(`/masuk?lanjut=${encodeURIComponent(pathname + search)}`)
    }
    toast.danger(
      error instanceof ApiError
        ? 'Beras belum masuk keranjang, coba lagi'
        : 'Koneksi terputus, coba lagi'
    )
    return data(null, { status: 400 })
  }
}

const CancelOrderToCart = async (request: Request) => {
  const { pathname, search } = new URL(request.url)
  const id = String((await request.formData()).get('id'))

  try {
    const order = await CancelOrder(id)
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cart'] }),
      queryClient.invalidateQueries({ queryKey: ['orders'], refetchType: 'none' }),
      queryClient.invalidateQueries({ queryKey: ['products'] })
    ])
    if (order.payment.status !== 'cancel') return null
    toast.success('Pesanan dibatalkan')
    return replace('/keranjang')
  } catch (error) {
    if (!(error instanceof ApiError)) {
      toast.danger('Koneksi terputus, coba lagi')
      return data(null, { status: 400 })
    }
    if (error.status === 401) {
      queryClient.clear()
      return replace(`/masuk?lanjut=${encodeURIComponent(pathname + search)}`)
    }
    toast.danger(
      /[a-z]/.test(error.message) ? error.message : 'Pesanan belum dibatalkan, coba lagi'
    )
    return null
  }
}

export { BuyAgain, CancelOrderToCart }
