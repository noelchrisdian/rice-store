import { Button, buttonVariants } from '@heroui/react'
import { Check, Clock, X } from 'lucide-react'
import { data, Link, useFetcher } from 'react-router'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import type { Route } from './+types/payment_result.page'
import { CancelOrderToCart } from '~/shared/utils/order_action.utils'
import { CancelWindow } from '~/shared/components/cancel_window'
import { DescribeOrder, LoadOrder } from '~/shared/utils/order.utils'
import { EstimateDelivery } from '~/shared/utils/delivery.utils'
import { FormatPrice } from '~/shared/utils/price.utils'
import { OrderQuery } from '~/api/order/order.api'
import { PayButton } from '~/shared/components/pay_button'
import { PaymentDeadline } from '~/shared/components/payment_deadline'

const meta: Route.MetaFunction = () => [{ title: 'Pembayaran - Toko Beras AD' }]

const clientLoader = async ({ request }: Route.ClientLoaderArgs) => {
  const id = new URL(request.url).searchParams.get('order_id')
  if (!id) throw data(null, { status: 404 })

  return LoadOrder(id)
}

const clientAction = ({ request }: Route.ClientActionArgs) => CancelOrderToCart(request)

const PaymentResultPage = ({ loaderData }: Route.ComponentProps) => {
  const fetcher = useFetcher<typeof clientAction>()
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
  const { _id, createdAt, payment, products, shipping } = order
  const { expired, method, status, ...description } = DescribeOrder(order, now)
  const pending = fetcher.state !== 'idle'
  const total = FormatPrice(description.total)
  const cod = description.cod && payment.status === 'pending'
  const waiting = status === 'Belum dibayar'
  const accepted = cod || ['settlement', 'capture'].includes(payment.status)
  const cancellable = waiting || (cod && shipping.status === 'processing')
  const title = waiting
    ? 'Menunggu pembayaran'
    : cod
      ? 'Pesanan diterima'
      : accepted
        ? 'Pembayaran berhasil'
        : expired
          ? 'Waktu pembayaran habis'
          : 'Pesanan dibatalkan'
  const Icon = waiting ? Clock : accepted ? Check : X

  useEffect(() => {
    if (!pending) setAsking(false)
  }, [pending])

  return (
    <div className="mx-auto min-h-[calc(100svh-4.5rem)] max-w-152 px-4 pt-2 sm:px-6 lg:min-h-0 lg:pt-28">
      <h1 className="sr-only max-lg:hidden">Pembayaran</h1>
      <section className="rounded-2xl bg-surface p-5 shadow-surface lg:p-8">
        <div className="fade-in" key={`icon ${title}`}>
          <div
            className={`grid size-14 place-items-center rounded-full ${waiting ? 'bg-warning-soft text-warning' : accepted ? 'added-icon bg-accent text-accent-foreground' : 'bg-danger-soft text-danger'}`}
          >
            <Icon aria-hidden className="size-7" />
          </div>
        </div>
        <div role="status">
          <h2
            className="fade-in mt-4 text-[26px] leading-tight font-semibold text-balance"
            key={title}
          >
            {title}
          </h2>
        </div>
        <div className="fade-in" key={`content ${title}`}>
          {waiting && payment.expiryTime && (
            <div className="mt-4">
              <PaymentDeadline
                expiryTime={payment.expiryTime}
                onEnd={() => setNow(Date.now())}
              />
            </div>
          )}
          {cod && (
            <p className="mt-2">
              Siapkan <strong className="font-semibold">{total}</strong> tunai saat beras tiba.
            </p>
          )}
          {accepted && !cod && shipping.status === 'processing' && (
            <p className="mt-2">Pesanan Anda sedang kami siapkan.</p>
          )}
          {!waiting && !accepted && (
            <p className="mt-2 text-pretty">
              {expired && 'Pesanan ini sudah dibatalkan. '}Anda bisa memesan beras lagi.
            </p>
          )}

          <dl className="mt-5 grid gap-3 border-t border-separator pt-4">
            {accepted && shipping.status !== 'delivered' && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted">Perkiraan tiba</dt>
                <dd className="text-right font-heading text-lg leading-snug font-semibold tabular-nums">
                  {EstimateDelivery(payment.paidAt ?? createdAt).arrival}
                </dd>
              </div>
            )}
            {accepted && (
              <div>
                <dt className="text-muted">Dikirim ke</dt>
                <dd className="text-pretty wrap-anywhere">{shipping.address.fullAddress}</dd>
              </div>
            )}
            {!cod && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted">Total</dt>
                <dd
                  className={`tabular-nums ${waiting ? 'font-heading text-[22px] leading-snug font-semibold' : ''}`}
                >
                  {total}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted">Metode pembayaran</dt>
              <dd className="text-right">{method}</dd>
            </div>
          </dl>

          <ul aria-label="Beras" className="mt-4 grid gap-3 border-t border-separator pt-4">
            {products.map(({ _id, name, product, quantity, weightPerUnit }) => (
              <li className="flex items-center gap-3" key={_id}>
                <img
                  alt=""
                  className="size-12 shrink-0 rounded-lg bg-surface-secondary object-contain"
                  height={48}
                  src={product?.images[0]?.imageURL}
                  width={48}
                />
                <div className="min-w-0">
                  <p className="leading-snug font-semibold wrap-anywhere">
                    {name} {weightPerUnit}&nbsp;kg
                  </p>
                  <p className="text-muted">{quantity} kemasan</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6 grid gap-3">
            {waiting && payment.url && <PayButton className="h-12" url={payment.url} />}
            {accepted && (
              <Link
                className={buttonVariants({ className: 'h-12', fullWidth: true })}
                to={`/pesanan/${_id}`}
              >
                Lihat pesanan
              </Link>
            )}
            {!waiting && (
              <Link
                className={buttonVariants({
                  className: `h-12 ${accepted ? 'border-field-border text-accent' : ''}`,
                  fullWidth: true,
                  variant: accepted ? 'outline' : 'primary'
                })}
                to="/#produk"
              >
                Belanja lagi
              </Link>
            )}
            {cancellable && (
              <Button
                className="h-12 text-danger"
                fullWidth
                onPress={() => setAsking(true)}
                variant="ghost"
              >
                Batalkan pesanan
              </Button>
            )}
          </div>
          {waiting && (
            <p className="mt-3 text-sm leading-[1.45] text-pretty text-muted">
              Sudah bayar? Halaman ini berubah sendiri setelah pembayaran kami terima.
            </p>
          )}
        </div>
      </section>
      <CancelWindow
        onClose={() => setAsking(false)}
        onConfirm={() => fetcher.submit({ id: _id }, { flushSync: true, method: 'post' })}
        open={asking && cancellable}
        pending={pending}
      />
    </div>
  )
}

export { clientAction, clientLoader, meta, PaymentResultPage as default }
