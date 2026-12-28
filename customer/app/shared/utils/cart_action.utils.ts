import { data, redirect } from 'react-router'
import { toast } from '@heroui/react'

import { AddCartItem, UpdateCartItem } from '~/api/cart/cart.api'
import { ApiError } from './api.utils'
import { queryClient } from './query.utils'

const SaveCartItem = async (request: Request, path: string) => {
  const form = await request.formData()
  const product = String(form.get('product'))
  const quantity = Number(form.get('quantity'))
  const next = form.get('next')
  const updating = request.method === 'PATCH'
  let total: number | undefined

  try {
    const cart = await (updating ? UpdateCartItem : AddCartItem)(product, quantity)
    total = cart.products.find((item) => item.product === product)?.quantity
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

    toast.danger(
      updating
        ? 'Jumlah belum berubah, coba lagi'
        : 'Beras belum masuk ke keranjang, coba lagi'
    )
    return data({ total: null }, { status: 400 })
  }

  await queryClient.invalidateQueries({ queryKey: ['cart'] })
  return next ? redirect(String(next)) : { total: total ?? quantity }
}

export { SaveCartItem }
