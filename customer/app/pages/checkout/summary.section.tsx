import { Button, Spinner } from '@heroui/react'

import type { Address } from '~/api/address/address.type'
import type { CartItem } from '~/api/cart/cart.type'
import type { PaymentMethod } from '~/api/order/order.type'
import { FormAlert } from '~/shared/components/form_alert'
import { FormatDistance } from '~/shared/utils/delivery.utils'
import { FormatPrice } from '~/shared/utils/price.utils'

type SummarySectionProps = {
  address: Address | undefined
  items: CartItem[]
  message: string | undefined
  method: PaymentMethod | undefined
  onOrder: (total: number) => void
  pending: boolean
}

const SummarySection = ({
  address,
  items,
  message,
  method,
  onOrder,
  pending
}: SummarySectionProps) => {
  const price = items.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0)
  const delivery = address && address.distance <= 10 ? address : undefined
  const total = price + (delivery?.fee ?? 0)
  const missing = items.some(({ product, quantity }) => quantity > product.stock)
    ? 'Ubah jumlah di keranjang dulu'
    : !address
      ? 'Tambah alamat dulu'
      : !delivery
        ? 'Ganti alamat dulu'
        : !method
          ? 'Pilih metode pembayaran'
          : undefined

  return (
    <div className="contents lg:sticky lg:top-26 lg:block lg:rounded-2xl lg:bg-surface lg:p-6 lg:shadow-surface">
      <section className="rounded-2xl bg-surface p-4 shadow-surface lg:rounded-none lg:p-0 lg:shadow-none">
        <h2 className="text-lg leading-snug font-semibold">Ringkasan pembayaran</h2>
        <dl className="mt-4 grid gap-3">
          <div className="flex justify-between gap-4">
            <dt>Harga beras</dt>
            <dd className="tabular-nums">{FormatPrice(price)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>
              Ongkos kirim
              {delivery && (
                <span className="text-muted tabular-nums"> {FormatDistance(delivery.distance)}</span>
              )}
            </dt>
            <dd className={delivery ? 'tabular-nums' : 'text-muted'}>
              {delivery ? FormatPrice(delivery.fee) : 'Pilih alamat dulu'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-separator pt-4">
            <dt>Total</dt>
            <dd className="font-heading text-[22px] leading-snug font-semibold tabular-nums">
              {FormatPrice(total)}
            </dd>
          </div>
        </dl>
      </section>
      <div className="sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 mt-3 grid gap-3 sm:mx-auto sm:w-full sm:max-w-120 lg:static lg:mt-6">
        {!missing && (
          <div className="rounded-xl bg-surface empty:hidden">
            <FormAlert message={message} pending={pending} />
          </div>
        )}
        {missing ? (
          <p className="grid h-13 place-items-center rounded-xl bg-default font-heading font-semibold text-muted lg:h-12">
            {missing}
          </p>
        ) : (
          <Button
            className="order-button h-13 justify-between shadow-[0_4px_16px_rgb(20_40_20/0.16)] data-pending:opacity-100 lg:h-12 lg:justify-center lg:shadow-none"
            fullWidth
            isPending={pending}
            onPress={() => onOrder(total)}
          >
            <span className={pending ? 'invisible' : undefined}>
              {method === 'cod' ? 'Pesan' : 'Bayar'}
            </span>
            <span className={`tabular-nums lg:hidden ${pending ? 'invisible' : ''}`}>
              {FormatPrice(total)}
            </span>
            {pending && (
              <Spinner className="absolute inset-0 m-auto" color="current" size="sm" />
            )}
          </Button>
        )}
      </div>
    </div>
  )
}

export { SummarySection }
