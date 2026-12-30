import { data, redirect } from 'react-router'
import { toast } from '@heroui/react'

import { AddCartItems, UpdateCartItems } from '~/api/cart/cart.api'
import { ApiError } from './api.utils'
import { queryClient } from './query.utils'

const SaveCartItems = async (request: Request, path: string) => {
  const form = await request.formData()
  const quantities = form.getAll('quantity').map(Number)
  const products = form
    .getAll('product')
    .map((product, index) => ({ product: String(product), quantity: quantities[index] ?? 0 }))
  const next = form.get('next')
  const updating = request.method === 'PATCH'
  let total: number

  try {
    const cart = await (updating ? UpdateCartItems : AddCartItems)(products)
    total = cart.products.find((item) => item.product === products[0]?.product)?.quantity ?? 0
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      queryClient.clear()
      return redirect(`/masuk?lanjut=${encodeURIComponent(path)}`)
    }

    const message = error instanceof ApiError ? error.message : ''
    if (['INSUFFICIENT STOCK', 'STOCK NOT FOUND'].includes(message)) {
      toast.danger(
        message === 'STOCK NOT FOUND'
          ? 'Stok beras ini sudah habis'
          : 'Stok tidak cukup untuk menambah lagi'
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['cart'] })
      ])
      return { total: null }
    }

    const removing = products.some((item) => item.quantity === 0)
    toast.danger(
      removing
        ? 'Beras belum terhapus, coba lagi'
        : updating
          ? 'Jumlah belum berubah, coba lagi'
          : 'Beras belum masuk ke keranjang, coba lagi'
    )
    return data({ total: null }, { status: 400 })
  }

  await queryClient.invalidateQueries({ queryKey: ['cart'] })
  return next ? redirect(String(next)) : { total }
}

export { SaveCartItems }
