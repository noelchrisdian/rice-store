import type { ReactNode } from 'react'
import { Button, toast } from '@heroui/react'
import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

import type { DescribeOrder } from '~/shared/utils/order.utils'
import type { Order } from '~/api/order/order.type'
import { FormatPrice } from '~/shared/utils/price.utils'
import { PayButton } from '~/shared/components/pay_button'
import { PaymentDeadline } from '~/shared/components/payment_deadline'
import { PhotoViewer } from '~/shared/components/photo_viewer'
import 'dayjs/locale/id'

type StatusSectionProps = {
  description: ReturnType<typeof DescribeOrder>
  number: string
  onCancel: () => void
  onEnd: () => void
  order: Order
}

dayjs.extend(utc)

const Row = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className="text-muted">{label}</dt>
    <dd className="text-right wrap-anywhere">{children}</dd>
  </div>
)

const StatusSection = ({ description, number, onCancel, onEnd, order }: StatusSectionProps) => {
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState(false)
  const { createdAt, payment, shipping } = order
  const { arrival, cod, confirmedAt, expired, status, total } = description
  const unpaid = status === 'Belum dibayar'
  const courier = shipping.deliveryMethod === 'courier'
  const photo = shipping.proofImage?.imageURL
  const steps = [
    { label: 'Diproses', time: confirmedAt },
    { label: 'Dikirim', time: shipping.shippedAt },
    { label: 'Selesai', time: shipping.deliveredAt }
  ]
  const reached = steps.findIndex(({ label }) => label === status) + 1
  const title = {
    'Belum dibayar': 'Menunggu pembayaran',
    Diproses: 'Beras sedang kami siapkan',
    Dikirim: 'Beras dalam perjalanan',
    Selesai: 'Beras sudah sampai',
    Dibatalkan: expired ? 'Waktu pembayaran habis' : 'Pesanan dibatalkan'
  }[status]

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1200)
    return () => clearTimeout(timer)
  }, [copied])

  const HandleCopy = async () => {
    try {
      await navigator.clipboard.writeText(number)
      setCopied(true)
    } catch {
      toast.danger('Nomor pesanan belum disalin, coba lagi')
    }
  }

  return (
    <section className="rounded-2xl bg-surface p-4 shadow-surface lg:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-separator pb-3">
        <div>
          <p className="font-heading font-semibold tabular-nums">{number}</p>
          <p className="text-sm leading-[1.45] text-muted tabular-nums">
            Dipesan{' '}
            {dayjs(createdAt)
              .utcOffset(7)
              .locale('id')
              .format('D MMMM YYYY, HH.mm[\u00a0WIB]')}
          </p>
        </div>
        <Button
          aria-label="Salin nomor pesanan"
          className="-mr-3 shrink-0 px-3 text-accent"
          onPress={HandleCopy}
          variant="ghost"
        >
          {copied ? (
            <Check aria-hidden className="added-icon size-5" />
          ) : (
            <Copy aria-hidden className="size-5" />
          )}
          Salin
        </Button>
        <span className="sr-only" role="status">
          {copied && 'Nomor pesanan disalin'}
        </span>
      </div>
      <div role="status">
        <h2
          className="fade-in mt-4 text-[22px] leading-tight font-semibold text-balance"
          key={title}
        >
          {title}
        </h2>
      </div>
      <div className="fade-in" key={`content ${title}`}>
        {unpaid && payment.expiryTime && (
          <div className="mt-2">
            <PaymentDeadline expiryTime={payment.expiryTime} onEnd={onEnd} />
          </div>
        )}
        {expired && <p className="mt-1">Pesanan ini sudah dibatalkan.</p>}
        {cod && ['Diproses', 'Dikirim'].includes(status) && (
          <p className="mt-1">
            Siapkan <strong className="font-semibold">{FormatPrice(total)}</strong> tunai saat
            beras tiba.
          </p>
        )}
        {reached > 0 && (
          <div className="relative mt-5">
            <div aria-hidden className="absolute inset-x-3.5 top-3.25 h-0.5 bg-separator">
              <div
                className={`step-line h-full bg-accent ${reached === 3 ? 'w-full' : reached === 2 ? 'w-1/2' : 'w-0'}`}
              />
            </div>
            <ol className="relative grid grid-cols-3">
              {steps.map(({ label, time }, index) => {
                const current = index === reached - 1
                const finished = index < reached && (!current || label === 'Selesai')

                return (
                  <li
                    aria-current={current ? 'step' : undefined}
                    className={`flex flex-col ${index === 0 ? 'items-start' : index === 1 ? 'items-center text-center' : 'items-end text-right'}`}
                    key={label}
                  >
                    <span
                      className={`grid size-7 place-items-center rounded-full ${current ? 'step-mark' : ''} ${finished ? 'bg-accent text-accent-foreground' : current ? 'border-2 border-accent bg-accent-soft' : 'border-2 border-field-border bg-surface'}`}
                    >
                      {finished ? (
                        <Check aria-hidden className="size-4.5" />
                      ) : (
                        current && <span className="size-2.5 rounded-full bg-accent" />
                      )}
                    </span>
                    <span
                      className={`mt-2 leading-snug ${index < reached ? 'font-semibold' : 'text-muted'}`}
                    >
                      {label}
                    </span>
                    {index < reached && time && (
                      <span className="text-sm leading-[1.45] text-muted tabular-nums">
                        {dayjs(time).utcOffset(7).locale('id').format('D MMMM')}
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        )}
        {reached > 0 && (arrival || courier) && (
          <dl className="mt-4 grid gap-3 border-t border-separator pt-4">
            {arrival && (
              <Row label="Perkiraan tiba">
                <span className="font-heading text-lg leading-snug font-semibold tabular-nums">
                  {arrival}
                </span>
              </Row>
            )}
            {courier && shipping.courier && <Row label="Kurir">{shipping.courier}</Row>}
            {courier && shipping.trackingNumber && (
              <Row label="Nomor resi">{shipping.trackingNumber}</Row>
            )}
          </dl>
        )}
        {reached > 0 && photo && (
          <>
            <h3 className="mt-5 mb-2 font-sans font-semibold">Foto pengiriman</h3>
            <button
              aria-label="Perbesar foto pengiriman"
              className="block w-full cursor-zoom-in rounded-xl transition-[scale] duration-150 ease-out-quint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:active:scale-97 lg:w-60"
              onClick={() => setOpen(true)}
              type="button"
            >
              <img
                alt=""
                className="h-40 w-full rounded-xl bg-surface-secondary object-cover lg:h-45"
                height={180}
                src={photo}
                width={240}
              />
            </button>
            <PhotoViewer
              images={[{ imageURL: photo }]}
              index={0}
              label="Foto pengiriman"
              onOpenChange={setOpen}
              open={open}
            />
          </>
        )}
        {unpaid && (
          <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-separator pt-4 lg:hidden">
            <p className="text-muted">Total</p>
            <p className="font-heading text-[22px] leading-snug font-semibold tabular-nums">
              {FormatPrice(total)}
            </p>
          </div>
        )}
        {(unpaid || (cod && status === 'Diproses')) && (
          <div className="mt-5 grid gap-3 lg:flex lg:gap-2">
            {unpaid && payment.url && <PayButton className="h-12 lg:w-60" url={payment.url} />}
            <Button
              className={`h-12 text-danger lg:w-auto ${unpaid && payment.url ? '' : 'lg:-ml-5'}`}
              fullWidth
              onPress={onCancel}
              variant="ghost"
            >
              Batalkan pesanan
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

export { StatusSection }
