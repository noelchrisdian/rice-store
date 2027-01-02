import { buttonVariants, Chip } from '@heroui/react'
import { Link, NavLink } from 'react-router'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

import type { Order } from '~/api/order/order.type'
import { BuyAgainButton } from '~/shared/components/buy_again_button'
import { DescribeOrder } from '~/shared/utils/order.utils'
import { FormatPrice } from '~/shared/utils/price.utils'
import { PayButton } from '~/shared/components/pay_button'
import 'dayjs/locale/id'

dayjs.extend(utc)

const COLORS = {
  'Belum dibayar': 'warning',
  Diproses: 'default',
  Dikirim: 'default',
  Selesai: 'accent',
  Dibatalkan: 'danger'
} as const

const OrderCard = ({ order }: { order: Order }) => {
  const { _id, createdAt, payment, products, shipping } = order
  const { arrival, status, total } = DescribeOrder(order)
  const unpaid = status === 'Belum dibayar'
  const reviewable =
    status === 'Selesai' &&
    shipping.deliveredAt &&
    dayjs().diff(shipping.deliveredAt, 'day') < 7 &&
    products.some(({ product, reviewed }) => product && !reviewed)
  const date = dayjs(createdAt).utcOffset(7).locale('id').format('D MMMM YYYY')
  const deadline =
    unpaid &&
    dayjs(payment.expiryTime).utcOffset(7).locale('id').format('D MMMM, HH.mm[\u00a0WIB]')

  return (
    <article className="relative rounded-2xl bg-surface p-5 shadow-surface transition-[scale] duration-150 ease-out-quint has-[h2_a:focus-visible]:outline-2 has-[h2_a:focus-visible]:outline-offset-2 has-[h2_a:focus-visible]:outline-accent motion-safe:has-[h2_a:active]:scale-98 motion-safe:has-[h2_a.pending]:scale-98 lg:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-separator pb-4">
        <time className="text-muted tabular-nums" dateTime={createdAt}>
          {date}
        </time>
        {(deadline || arrival) && (
          <p className="tabular-nums max-lg:order-last max-lg:basis-full">
            {deadline ? `Bayar sebelum ${deadline}` : `Perkiraan tiba ${arrival}`}
          </p>
        )}
        <Chip className="ml-auto font-semibold" color={COLORS[status]} size="lg" variant="soft">
          {status}
        </Chip>
      </div>
      <div className="pt-4 lg:flex lg:items-center lg:gap-4">
        <div className="flex min-w-0 items-center gap-4 lg:grow">
          <img
            alt=""
            className="size-18 shrink-0 rounded-lg bg-surface-secondary object-contain"
            height={72}
            loading="lazy"
            src={products[0]?.product?.images[0]?.imageURL}
            width={72}
          />
          <div className="min-w-0">
            <h2 className="leading-snug font-semibold wrap-anywhere lg:text-lg">
              <NavLink
                className="outline-none transition-colors duration-150 after:absolute after:inset-0 after:rounded-2xl hover:text-accent [&.pending]:text-accent"
                to={`/pesanan/${_id}`}
              >
                {products[0]?.name} {products[0]?.weightPerUnit}&nbsp;kg
              </NavLink>
            </h2>
            {products.length > 1 && (
              <p className="mt-1 text-muted">+{products.length - 1} lainnya</p>
            )}
          </div>
        </div>
        <div className="mt-5 flex min-h-11 flex-wrap items-center justify-between gap-3 lg:mt-0 lg:flex-nowrap lg:gap-4">
          <div className="lg:text-right">
            <p className="text-sm leading-[1.45] text-muted">Total</p>
            <p className="font-heading text-lg leading-snug font-semibold tabular-nums lg:text-[19px]">
              {FormatPrice(total)}
            </p>
          </div>
          <div className="relative z-10 ml-auto empty:max-lg:hidden lg:w-40">
            {unpaid && payment.url && (
              <PayButton
                className="max-sm:px-4"
                description={`pesanan ${date}`}
                url={payment.url}
              />
            )}
            {reviewable && (
              <Link
                className={buttonVariants({
                  className: 'border-field-border text-accent',
                  fullWidth: true,
                  variant: 'outline'
                })}
                to={`/pesanan/${_id}#beras`}
              >
                Beri ulasan
                <span className="sr-only"> pesanan {date}</span>
              </Link>
            )}
            {!reviewable &&
              ['Selesai', 'Dibatalkan'].includes(status) &&
              products.some(({ product }) => product) && (
                <BuyAgainButton
                  className="h-11!"
                  description={`pesanan ${date}`}
                  products={products}
                />
              )}
          </div>
        </div>
      </div>
    </article>
  )
}

export { OrderCard }
