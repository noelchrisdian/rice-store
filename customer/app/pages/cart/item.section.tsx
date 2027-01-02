import { flushSync } from 'react-dom'
import { Link } from 'react-router'
import { Trash2 } from 'lucide-react'
import { useRef } from 'react'

import type { CartLine } from '~/shared/utils/cart.utils'
import { FormatPrice } from '~/shared/utils/price.utils'
import { QuantityField } from '~/shared/components/quantity_field'

type ItemSectionProps = {
  items: CartLine[]
  onChange: (id: string, quantity: number) => void
  onRemove: (item: CartLine) => void
  returned: string
}

const ItemSection = ({ items, onChange, onRemove, returned }: ItemSectionProps) => {
  const list = useRef<HTMLUListElement>(null)

  const HandleRemove = (item: CartLine) => {
    const rows = [...(list.current?.children ?? [])]
    const tops = rows.map((row) => row.getBoundingClientRect().top)
    flushSync(() => onRemove(item))
    list.current?.animate({ pointerEvents: ['none', 'none'] }, 300)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    rows.forEach((row, index) => {
      const distance = (tops[index] ?? 0) - row.getBoundingClientRect().top
      if (row.isConnected && distance) {
        row.animate(
          { translate: [`0 ${distance}px`, '0 0'] },
          { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
        )
      }
    })
  }

  return (
    <ul
      className="divide-y divide-separator overflow-clip rounded-2xl bg-surface px-4 shadow-surface lg:px-6"
      ref={list}
    >
      {items.map((item) => {
        const { id, price, problem, product, quantity, soldOut, stock, weightPerUnit } = item
        const { images, slug } = product
        const name = `${product.name} ${weightPerUnit}\u00a0kg`

        return (
          <li
            className={`cart-item ${returned === id ? 'animate-[arrive_250ms_var(--ease-out-quint)] motion-reduce:[animation-name:appear]' : ''}`}
            key={id}
          >
            <Link
              aria-hidden
              className={`transition-[scale] duration-150 ease-out-quint [grid-area:photo] motion-safe:active:scale-97 ${soldOut ? 'opacity-50' : ''}`}
              tabIndex={-1}
              to={`/produk/${slug}`}
            >
              <img
                alt=""
                className="aspect-square w-full rounded-lg bg-surface-secondary object-contain"
                height={96}
                src={images[0]?.imageURL}
                width={96}
              />
            </Link>
            <h2 className={`min-w-0 leading-snug font-semibold wrap-anywhere [grid-area:name] lg:text-lg ${problem ? 'lg:self-end' : 'lg:row-end-3'}`}>
              <Link
                className="inline-block transition-[color,scale] duration-150 ease-out-quint hover:text-accent motion-safe:active:scale-97"
                to={`/produk/${slug}`}
              >
                {name}
              </Link>
            </h2>
            {!soldOut && (
              <>
                <p className="mt-1 font-heading text-lg leading-snug font-semibold tabular-nums [grid-area:price] lg:mt-0 lg:text-right lg:text-[19px]">
                  {FormatPrice(price * quantity)}
                </p>
                <div className="mt-3 [grid-area:quantity] lg:mt-0">
                  <QuantityField
                    label={`Jumlah ${name}`}
                    max={Math.max(quantity, stock)}
                    onChange={(value) => onChange(id, Math.max(1, Math.min(value, stock)))}
                    value={quantity}
                  />
                </div>
              </>
            )}
            {problem && (
              <p className="mt-2 font-semibold text-danger [grid-area:note] lg:mt-1 lg:self-start">
                {problem}, {soldOut ? 'hapus dari keranjang' : 'kurangi atau hapus'}
              </p>
            )}
            <button
              aria-label={`Hapus ${name}`}
              className="-m-3 grid size-11 cursor-pointer place-items-center justify-self-end rounded-full text-muted transition-[color,scale] duration-150 ease-out-quint [grid-area:remove] hover:text-danger motion-safe:active:scale-90"
              onClick={() => HandleRemove(item)}
              type="button"
            >
              <Trash2 aria-hidden className="size-5" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export { ItemSection }
