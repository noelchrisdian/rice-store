import { NavLink } from 'react-router'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

import type { DescribeOrder } from '~/shared/utils/order.utils'
import type { Order } from '~/api/order/order.type'
import { FormatPrice } from '~/shared/utils/price.utils'
import 'dayjs/locale/id'

type PaymentSectionProps = {
  description: ReturnType<typeof DescribeOrder>
  order: Order
}

dayjs.extend(utc)

const PaymentSection = ({ description, order }: PaymentSectionProps) => {
  const { _id, payment, shipping, totalPrice } = order
  const { method, old, total } = description

  return (
    <section className="rounded-2xl bg-surface p-4 shadow-surface lg:p-6">
      <h2 className="text-lg leading-snug font-semibold">Pembayaran</h2>
      <dl className="mt-3 grid gap-3 tabular-nums">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Metode pembayaran</dt>
          <dd className="text-right">{method}</dd>
        </div>
        {payment.paidAt && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Dibayar</dt>
            <dd className="text-right">
              {dayjs(payment.paidAt)
                .utcOffset(7)
                .locale('id')
                .format('D MMMM YYYY, HH.mm[\u00a0WIB]')}
            </dd>
          </div>
        )}
        <div className="mt-1 flex justify-between gap-4 border-t border-separator pt-4">
          <dt className="text-muted">Harga beras</dt>
          <dd>{FormatPrice(totalPrice)}</dd>
        </div>
        {!old && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Ongkos kirim</dt>
            <dd>{FormatPrice(shipping.fee ?? 0)}</dd>
          </div>
        )}
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-separator pt-4">
          <dt>Total</dt>
          <dd className="font-heading text-[22px] leading-snug font-semibold">
            {FormatPrice(total)}
          </dd>
        </div>
        {old && Boolean(shipping.fee) && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Ongkos kirim (tunai)</dt>
            <dd>{FormatPrice(shipping.fee ?? 0)}</dd>
          </div>
        )}
      </dl>
      {['settlement', 'capture'].includes(payment.status) && (
        <div className="mt-3 flex justify-end">
          <NavLink
            className="relative font-semibold text-accent underline underline-offset-4 transition-[color,opacity,scale] duration-150 ease-out-quint after:absolute after:-inset-x-2 after:-inset-y-2.5 hover:text-accent-hover motion-safe:active:scale-97 [&.pending]:opacity-50"
            to={`/pesanan/${_id}/invoice`}
          >
            Lihat invoice
          </NavLink>
        </div>
      )}
    </section>
  )
}

export { PaymentSection }
