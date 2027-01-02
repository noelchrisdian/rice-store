import { Button, Chip } from '@heroui/react'
import { Check, Download } from 'lucide-react'
import { replace } from 'react-router'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

import type { Route } from './+types/invoice.page'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { DescribeOrder, LoadOrder } from '~/shared/utils/order.utils'
import { FormatPrice } from '~/shared/utils/price.utils'
import 'dayjs/locale/id'

dayjs.extend(utc)

const meta: Route.MetaFunction = ({ params }) => [
  { title: `Invoice ${params.id.slice(-8).toUpperCase()} - Toko Beras AD` }
]

const clientLoader = async ({ params }: Route.ClientLoaderArgs) => {
  const order = await LoadOrder(params.id)
  if (!['settlement', 'capture'].includes(order.payment.status)) {
    throw replace(`/pesanan/${order._id}`)
  }
  return order
}

const InvoicePage = ({ loaderData: order }: Route.ComponentProps) => {
  const { _id, createdAt, payment, products, shipping, totalPrice } = order
  const { method, old, total } = DescribeOrder(order)
  const number = `#${_id.slice(-8).toUpperCase()}`
  const details = [
    { label: 'Dipesan', value: dayjs(createdAt).utcOffset(7).locale('id').format('D MMMM YYYY') },
    {
      label: 'Dibayar',
      value: dayjs(payment.paidAt).utcOffset(7).locale('id').format('D MMMM YYYY')
    },
    { label: 'Metode pembayaran', value: method }
  ]

  return (
    <div className="mx-auto min-h-[calc(100svh-4.5rem)] max-w-236 lg:min-h-0 lg:pt-28 print:min-h-0 print:max-w-none print:pt-0">
      <style>{'@page { size: A4; margin: 0 }'}</style>
      <Breadcrumb
        page="Invoice"
        parents={[
          { label: 'Pesanan', to: '/pesanan' },
          { label: number, to: `/pesanan/${_id}` }
        ]}
      />
      <div className="grid gap-5 px-4 pt-2 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-y-6 lg:pt-0 print:block print:p-0">
        <h1 className="hidden text-[32px] leading-tight font-semibold lg:block print:hidden">
          Invoice
        </h1>
        <Button
          className="max-lg:order-last max-lg:h-12 max-lg:w-full print:hidden"
          onPress={() => window.print()}
        >
          <Download aria-hidden className="size-5" />
          Simpan PDF
        </Button>
        <div className="receipt lg:col-span-2">
          <article className="bg-surface px-4 py-6 tabular-nums sm:p-6 lg:p-8 print:box-decoration-clone print:p-[15mm] print:text-sm">
            <div className="grid grid-cols-[1fr_auto] items-start gap-x-4 border-b border-separator pb-4">
              <p className="font-heading text-xl leading-snug font-semibold text-accent wide:text-2xl">
                Toko Beras AD
              </p>
              <div className="text-right wide:row-span-2">
                <p className="text-sm leading-[1.45] text-muted">Invoice</p>
                <p className="font-heading font-semibold">{number}</p>
              </div>
              <div className="col-span-2 mt-2 wide:col-span-1 wide:mt-1">
                <address className="not-italic">
                  Jalan Mrica 3 T26, Lembah Hijau
                  <br />
                  Magelang 56172, Jawa Tengah
                </address>
                <p>
                  WhatsApp{' '}
                  <a
                    className="relative whitespace-nowrap underline underline-offset-4 transition-colors duration-150 after:absolute after:-inset-x-2 after:-inset-y-2.5 hover:text-accent print:no-underline"
                    href={`https://wa.me/6287789833477?text=${encodeURIComponent(`Halo Toko Beras AD, saya ingin bertanya tentang pesanan ${number}.`)}`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    +62 877-8983-3477
                  </a>
                </p>
              </div>
            </div>

            <div className="grid gap-4.5 border-b border-separator py-4 wide:grid-cols-[minmax(0,1fr)_17.5rem] wide:gap-8 wide:py-5">
              <div>
                <p className="text-muted">Untuk</p>
                <p className="font-semibold wrap-anywhere">{shipping.address.recipientName}</p>
                <p className="text-pretty wrap-anywhere">{shipping.address.fullAddress}</p>
                <p>
                  {shipping.address.phoneNumber.replace(
                    /^\+62(\d{3})(\d{4})(\d+)$/,
                    '+62 $1-$2-$3'
                  )}
                </p>
              </div>
              <dl className="grid content-start gap-2.5">
                {details.map(({ label, value }) => (
                  <div className="flex justify-between gap-4" key={label}>
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div
              aria-hidden
              className="hidden grid-cols-[minmax(0,1fr)_4rem_7.5rem_7.5rem] border-b border-separator pt-5 pb-3 text-right text-sm leading-[1.45] text-muted wide:grid"
            >
              <span className="text-left">Beras</span>
              <span>Jumlah</span>
              <span>Harga</span>
              <span>Subtotal</span>
            </div>
            <ul>
              {products.map(({ _id, name, price, quantity, weightPerUnit }) => (
                <li
                  className="grid break-inside-avoid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 border-b border-separator py-3.5 text-right wide:grid-cols-[minmax(0,1fr)_4rem_7.5rem_7.5rem] wide:gap-x-0"
                  key={_id}
                >
                  <p className="col-span-2 text-left font-semibold wrap-anywhere wide:col-span-1">
                    {name} {weightPerUnit}&nbsp;kg
                  </p>
                  <p className="text-left text-muted wide:contents wide:text-right wide:text-foreground">
                    <span>{quantity}</span>
                    <span className="wide:sr-only"> x </span>
                    <span>{FormatPrice(price)}</span>
                  </p>
                  <p>{FormatPrice(price * quantity)}</p>
                </li>
              ))}
            </ul>

            <div className="break-inside-avoid pt-4 wide:ml-auto wide:w-70">
              <dl className="grid gap-2.5">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Harga beras</dt>
                  <dd>{FormatPrice(totalPrice)}</dd>
                </div>
                {!old && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Ongkos kirim</dt>
                    <dd>{FormatPrice(shipping.fee ?? 0)}</dd>
                  </div>
                )}
                <div className="mt-1 flex items-center justify-between gap-4 border-t border-separator pt-3.5">
                  <dt>Total</dt>
                  <dd className="font-heading text-[22px] leading-snug font-semibold">
                    {FormatPrice(total)}
                  </dd>
                </div>
              </dl>
              <Chip
                className="paid-stamp mt-2.5 ml-auto flex w-fit gap-1 font-semibold print:bg-transparent print:px-0"
                color="accent"
                size="lg"
                variant="soft"
              >
                <Check aria-hidden className="size-4" />
                Lunas
              </Chip>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

export { clientLoader, InvoicePage as default, meta }
