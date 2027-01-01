import { Link } from 'react-router'

import type { Order } from '~/api/order/order.type'
import { BuyAgainButton } from '~/shared/components/buy_again_button'
import { FormatPrice } from '~/shared/utils/price.utils'

type ItemSectionProps = {
  closed: boolean
  products: Order['products']
}

const ItemSection = ({ closed, products }: ItemSectionProps) => (
  <section className="rounded-2xl bg-surface p-4 shadow-surface lg:p-6">
    <h2 className="text-lg leading-snug font-semibold">Beras</h2>
    <ul className="mt-4 grid gap-4">
      {products.map(({ _id, name, price, product, quantity }) => {
        const photo = (
          <img
            alt=""
            className="size-14 rounded-lg bg-surface-secondary object-contain"
            height={56}
            src={product?.images[0]?.imageURL}
            width={56}
          />
        )

        return (
          <li className="flex items-center gap-3" key={_id}>
            {product ? (
              <Link
                aria-hidden
                className="shrink-0 transition-[scale] duration-150 ease-out-quint motion-safe:active:scale-97"
                tabIndex={-1}
                to={`/produk/${product.slug}`}
              >
                {photo}
              </Link>
            ) : (
              <div className="shrink-0">{photo}</div>
            )}
            <div className="min-w-0 grow">
              <h3 className="leading-snug font-semibold wrap-anywhere">
                {product ? (
                  <Link
                    className="inline-block transition-[color,scale] duration-150 ease-out-quint hover:text-accent motion-safe:active:scale-97"
                    to={`/produk/${product.slug}`}
                  >
                    {name}
                  </Link>
                ) : (
                  name
                )}
              </h3>
              <div className="flex flex-wrap justify-between gap-x-4 tabular-nums">
                <p className="text-muted">
                  {quantity} x {FormatPrice(price)}
                </p>
                <p>{FormatPrice(price * quantity)}</p>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
    {closed && products.some(({ product }) => product) && (
      <BuyAgainButton className="mt-5 lg:w-40" products={products} />
    )}
  </section>
)

export { ItemSection }
