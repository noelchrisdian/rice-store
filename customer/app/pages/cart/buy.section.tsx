import type { MouseEvent } from 'react'
import { buttonVariants, Spinner } from '@heroui/react'
import { Link } from 'react-router'

import type { CartItem } from '~/api/cart/cart.type'
import { FormatPrice } from '~/shared/utils/price.utils'

type BuySectionProps = {
  items: CartItem[]
  onBuy: (event: MouseEvent) => void
  saving: boolean
}

const BuySection = ({ items, onBuy, saving }: BuySectionProps) => {
  const total = FormatPrice(
    items.reduce(
      (sum, { product, quantity }) => sum + (product.stock > 0 ? product.price * quantity : 0),
      0
    )
  )

  return (
    <section className="sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 mt-auto pt-8 sm:mx-auto sm:w-full sm:max-w-120 lg:top-26 lg:bottom-auto lg:mt-0 lg:rounded-2xl lg:bg-surface lg:p-6 lg:shadow-surface">
      <h2 className="hidden text-lg leading-snug font-semibold lg:block">Ringkasan belanja</h2>
      <div className="mt-4 mb-6 hidden items-center justify-between gap-2 lg:flex">
        <p>Total</p>
        <p className="font-heading text-[22px] leading-snug font-semibold tabular-nums">{total}</p>
      </div>
      {items.some(({ product, quantity }) => quantity > product.stock) ? (
        <p className="grid h-13 place-items-center rounded-xl bg-default font-heading font-semibold text-muted lg:h-12">
          Periksa stok beras dulu
        </p>
      ) : (
        <Link
          className={buttonVariants({
            className:
              'relative h-13 w-full justify-between shadow-[0_4px_16px_rgb(20_40_20/0.16)] lg:h-12 lg:justify-center lg:shadow-none'
          })}
          onClick={onBuy}
          to="/checkout"
        >
          <span className={saving ? 'invisible' : undefined}>Beli</span>
          <span className={`tabular-nums lg:hidden ${saving ? 'invisible' : ''}`}>{total}</span>
          {saving && (
            <Spinner className="absolute inset-0 m-auto" color="current" size="sm" />
          )}
        </Link>
      )}
    </section>
  )
}

export { BuySection }
