import type { MouseEvent } from 'react'
import { toast } from '@heroui/react'
import { useEffect, useRef, useState } from 'react'
import { useFetcher, useNavigate } from 'react-router'

import type { CartItem } from '~/api/cart/cart.type'
import type { Route } from './+types/cart.page'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { BuySection } from './buy.section'
import { CartQuery } from '~/api/cart/cart.api'
import { ItemSection } from './item.section'
import { ProductSection } from '~/shared/components/product_section'
import { ProductsQuery } from '~/api/product/product.api'
import { queryClient } from '~/shared/utils/query.utils'
import { SaveCartItems } from '~/shared/utils/cart_action.utils'

const meta: Route.MetaFunction = () => [{ title: 'Keranjang - Toko Beras AD' }]

const clientLoader = async () => {
  const products = queryClient.query(ProductsQuery()).catch(() => null)
  return { cart: await queryClient.query({ ...CartQuery(), staleTime: 0 }), products }
}

const clientAction = ({ request }: Route.ClientActionArgs) => SaveCartItems(request, '/keranjang')

const CartPage = ({ loaderData }: Route.ComponentProps) => {
  const fetcher = useFetcher<typeof clientAction>()
  const { submit: SubmitUndo } = useFetcher()
  const navigate = useNavigate()
  const [changes, setChanges] = useState<Record<string, number>>({})
  const [returned, setReturned] = useState('')
  const removed = useRef<CartItem[]>([])
  const sent = useRef<Record<string, number>>({})
  const timer = useRef<number>(undefined)

  const items = loaderData.cart.products
    .map(({ product, quantity }) => ({ product, quantity: changes[product._id] ?? quantity }))
    .filter(({ quantity }) => quantity > 0)

  useEffect(() => {
    if (fetcher.state !== 'idle' || !fetcher.data) return
    const removals = removed.current
    removed.current = []

    if (fetcher.data.total === null) {
      clearTimeout(timer.current)
      setChanges({})
      return
    }

    setChanges((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([id, quantity]) => sent.current[id] !== quantity)
      )
    )
    removals.forEach(({ product, quantity }) => {
      const id = toast(`${product.name} dihapus`, {
        indicator: null,
        timeout: 5000,
        actionProps:
          quantity > product.stock
            ? undefined
            : {
                children: 'Urungkan',
                className: 'border-field-border text-accent',
                onPress: () => {
                  toast.close(id)
                  setReturned(product._id)
                  SubmitUndo(
                    { product: product._id, quantity },
                    { action: '/keranjang', method: 'post' }
                  )
                },
                variant: 'outline'
              }
      })
    })
  }, [fetcher.data, fetcher.state, SubmitUndo])

  const Save = (values: Record<string, number>, next?: string) => {
    clearTimeout(timer.current)
    sent.current = values
    const form = new FormData()
    Object.entries(values).forEach(([product, quantity]) => {
      form.append('product', product)
      form.append('quantity', String(quantity))
    })
    if (next) form.append('next', next)
    fetcher.submit(form, { action: '/keranjang', method: 'patch' })
  }

  const HandleChange = (id: string, quantity: number) => {
    const values = { ...changes, [id]: quantity }
    setChanges(values)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => Save(values), 500)
  }

  const HandleRemove = (item: CartItem) => {
    const values = { ...changes, [item.product._id]: 0 }
    removed.current.push(item)
    setChanges(values)
    Save(values)
  }

  const HandleBuy = (event: MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    if (Object.keys(changes).length > 0) Save(changes, '/checkout')
    else navigate('/checkout')
  }

  return (
    <div className="mx-auto flex min-h-[calc(100svh-4.5rem)] max-w-7xl flex-col lg:min-h-0 lg:pt-28">
      <Breadcrumb page="Keranjang" />
      <h1
        className={`hidden lg:block ${items.length > 0 ? 'mb-6 px-6 text-[32px] leading-tight font-semibold' : 'sr-only'}`}
      >
        Keranjang
      </h1>
      {items.length > 0 ? (
        <div className="flex grow flex-col px-4 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_22.5rem]">
          <ItemSection
            items={items}
            onChange={HandleChange}
            onRemove={HandleRemove}
            returned={returned}
          />
          <BuySection
            items={items}
            onBuy={HandleBuy}
            saving={Boolean(fetcher.formData?.get('next'))}
          />
        </div>
      ) : (
        <div className="fade-in">
          <section className="px-4 pt-4 sm:px-6 lg:pt-0">
            <h2 className="text-[22px] leading-tight font-semibold lg:text-[32px]">
              Keranjang masih kosong
            </h2>
            <p className="mt-2">Beras yang Anda pilih akan muncul di sini.</p>
          </section>
          <ProductSection grid products={loaderData.products} />
        </div>
      )}
    </div>
  )
}

export { clientAction, clientLoader, meta, CartPage as default }
