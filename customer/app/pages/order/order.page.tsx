import { ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useFetcher } from 'react-router'
import { useQuery } from '@tanstack/react-query'

import type { Route } from './+types/order.page'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { BuyAgain, CancelOrderToCart } from '~/shared/utils/order_action.utils'
import { CancelWindow } from '~/shared/components/cancel_window'
import { DescribeOrder, LoadOrder } from '~/shared/utils/order.utils'
import { ItemSection } from './item.section'
import { OrderQuery } from '~/api/order/order.api'
import { PaymentSection } from './payment.section'
import { SendReview } from './review.utils'
import { StatusSection } from './status.section'

const meta: Route.MetaFunction = ({ params }) => [
  { title: `Pesanan #${params.id.slice(-8).toUpperCase()} - Toko Beras AD` }
]

const clientLoader = ({ params }: Route.ClientLoaderArgs) => LoadOrder(params.id)

const clientAction = ({ params, request }: Route.ClientActionArgs) =>
  request.method === 'DELETE'
    ? CancelOrderToCart(request)
    : request.method === 'PUT'
      ? SendReview(params.id, request)
      : BuyAgain(request)

const OrderPage = ({ loaderData }: Route.ComponentProps) => {
  const fetcher = useFetcher()
  const [asking, setAsking] = useState(false)
  const [now, setNow] = useState(Date.now)
  const { data: order = loaderData } = useQuery({
    ...OrderQuery(loaderData._id),
    refetchInterval: ({ state }) =>
      state.data?.payment.status === 'pending' && state.data.payment.method !== 'cod' && 10_000,
    refetchOnMount: false,
    refetchOnWindowFocus: 'always',
    retry: false
  })
  const { _id, products, shipping } = order
  const description = DescribeOrder(order, now)
  const { cod, status } = description
  const number = `#${_id.slice(-8).toUpperCase()}`
  const pending = fetcher.state !== 'idle'

  useEffect(() => {
    if (!pending) setAsking(false)
  }, [pending])

  return (
    <div className="mx-auto min-h-[calc(100svh-4.5rem)] max-w-7xl lg:min-h-0 lg:pt-28">
      <Breadcrumb page={number} parents={[{ label: 'Pesanan', to: '/pesanan' }]} />
      <h1 className="mb-6 hidden px-6 text-[32px] leading-tight font-semibold lg:block">
        Detail pesanan
      </h1>
      <div className="grid gap-3 px-4 pt-2 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 lg:pt-0 xl:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="grid gap-3">
          <StatusSection
            description={description}
            number={number}
            onCancel={() => setAsking(true)}
            onEnd={() => setNow(Date.now())}
            order={order}
          />
          <ItemSection
            closed={['Selesai', 'Dibatalkan'].includes(status)}
            delivered={status === 'Selesai'}
            products={products}
          />
          <section className="rounded-2xl bg-surface p-4 shadow-surface lg:p-6">
            <h2 className="text-lg leading-snug font-semibold">Alamat pengiriman</h2>
            <p className="mt-3 wrap-anywhere">{shipping.address.recipientName}</p>
            <p className="text-muted tabular-nums">
              {shipping.address.phoneNumber.replace(
                /^\+62(\d{3})(\d{4})(\d+)$/,
                '+62 $1-$2-$3'
              )}
            </p>
            <p className="mt-2 text-pretty wrap-anywhere">{shipping.address.fullAddress}</p>
            {shipping.address.notes && (
              <p className="mt-1 text-sm leading-[1.45] text-muted wrap-anywhere">
                Catatan: {shipping.address.notes}
              </p>
            )}
          </section>
        </div>
        <div className="grid gap-3">
          <PaymentSection description={description} order={order} />
          <a
            className="flex min-h-15 items-center gap-3 rounded-2xl bg-surface px-4 font-semibold shadow-surface transition-colors duration-150 hover:bg-accent-soft focus-visible:rounded-2xl active:bg-accent-soft lg:px-6"
            href={`https://wa.me/6287789833477?text=${encodeURIComponent(`Halo Toko Beras AD, saya ingin bertanya tentang pesanan ${number}.`)}`}
            rel="noreferrer"
            target="_blank"
          >
            <span
              aria-hidden
              className="size-5.5 shrink-0 bg-accent-hover mask-[url(/images/whatsapp.svg)] mask-contain mask-no-repeat"
            />
            <span className="grow">Hubungi toko lewat WhatsApp</span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
          </a>
        </div>
      </div>
      <CancelWindow
        onClose={() => setAsking(false)}
        onConfirm={() => fetcher.submit({ id: _id }, { flushSync: true, method: 'delete' })}
        open={asking && (status === 'Belum dibayar' || (cod && status === 'Diproses'))}
        pending={pending}
      />
    </div>
  )
}

export { clientAction, clientLoader, meta, OrderPage as default }
