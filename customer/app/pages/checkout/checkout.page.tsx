import type { ShouldRevalidateFunctionArgs } from 'react-router'
import { data, replace, useFetcher, useNavigate } from 'react-router'
import { useEffect, useState } from 'react'

import type { CheckoutChoice, OrderInput } from '~/api/order/order.type'
import type { Route } from './+types/checkout.page'
import { AddressesQuery } from '~/api/address/address.api'
import { AddressSection } from './address.section'
import { ApiError } from '~/shared/utils/api.utils'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { CartQuery } from '~/api/cart/cart.api'
import { CreateOrder } from '~/api/order/order.api'
import { DescribeCart } from '~/shared/utils/cart.utils'
import { ItemSection } from './item.section'
import { PaymentSection } from './payment.section'
import { queryClient } from '~/shared/utils/query.utils'
import { SummarySection } from './summary.section'

const meta: Route.MetaFunction = () => [{ title: 'Checkout - Toko Beras AD' }]

const clientLoader = async () => {
  const [cart, addresses] = await Promise.all([
    queryClient.query({ ...CartQuery(), staleTime: 0 }),
    queryClient.query({ ...AddressesQuery(), staleTime: 0 })
  ])
  if (cart.products.length === 0) throw replace('/keranjang')
  return { addresses, items: DescribeCart(cart.products) }
}

const shouldRevalidate = ({ actionResult, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) =>
  !actionResult?.order && defaultShouldRevalidate

const clientAction = async ({ request }: Route.ClientActionArgs) => {
  const input: OrderInput = await request.json()

  try {
    const order = await CreateOrder(input)
    queryClient.removeQueries({ queryKey: ['checkout'] })
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cart'] }),
      queryClient.invalidateQueries({ queryKey: ['orders'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] })
    ])
    return { message: undefined, order }
  } catch (error) {
    if (!(error instanceof ApiError)) {
      return data({ message: 'Koneksi terputus, coba lagi', order: undefined }, { status: 400 })
    }
    if ([401, 403].includes(error.status)) {
      queryClient.clear()
      return replace('/masuk?lanjut=/checkout')
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cart'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] })
    ])
    return {
      message: /[a-z]/.test(error.message) ? error.message : 'Pesanan belum dibuat, coba lagi',
      order: undefined
    }
  }
}

const CheckoutPage = ({ loaderData: { addresses, items } }: Route.ComponentProps) => {
  const fetcher = useFetcher<typeof clientAction>()
  const navigate = useNavigate()
  const [choice, setChoice] = useState(
    () => queryClient.getQueryData<CheckoutChoice>(['checkout']) ?? {}
  )
  const { message, order } = fetcher.data ?? {}
  const pending = fetcher.state !== 'idle' || Boolean(order)
  const address =
    addresses.find(({ _id }) => _id === choice.address) ??
    addresses.find((saved) => saved.default)

  useEffect(() => {
    if (!order) return
    const OpenPayment = async () => {
      await navigate(`/pesanan/konfirmasi?order_id=${order.orderID}`, { replace: true })
      if (order.snap) window.location.assign(order.snap.redirect_url)
    }
    OpenPayment()
  }, [navigate, order])

  const Choose = (change: CheckoutChoice) => {
    if (pending) return
    const next = { ...choice, ...change }
    queryClient.setQueryData(['checkout'], next)
    setChoice(next)
    fetcher.reset()
  }

  const HandleOrder = (total: number) => {
    if (pending || !address || !choice.paymentMethod) return
    fetcher.submit(
      { address: address._id, paymentMethod: choice.paymentMethod, total },
      { encType: 'application/json', flushSync: true, method: 'post' }
    )
  }

  return (
    <div className="mx-auto min-h-[calc(100svh-4.5rem)] max-w-7xl lg:min-h-0 lg:pt-28">
      <Breadcrumb page="Checkout" parents={[{ label: 'Keranjang', to: '/keranjang' }]} />
      <h1 className="mb-6 hidden px-6 text-[32px] leading-tight font-semibold lg:block">
        Checkout
      </h1>
      <div className="flex flex-col gap-3 px-4 pt-2 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 lg:pt-0 xl:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="grid gap-3">
          <AddressSection
            address={address}
            addresses={addresses}
            cod={choice.paymentMethod === 'cod'}
            onChoose={(id) => Choose({ address: id })}
            pending={pending}
          />
          <ItemSection items={items} />
          <PaymentSection
            method={choice.paymentMethod}
            onChoose={(paymentMethod) => Choose({ paymentMethod })}
            pending={pending}
          />
        </div>
        <SummarySection
          address={address}
          items={items}
          message={message}
          method={choice.paymentMethod}
          onOrder={HandleOrder}
          pending={pending}
        />
      </div>
    </div>
  )
}

export { clientAction, clientLoader, meta, shouldRevalidate, CheckoutPage as default }
