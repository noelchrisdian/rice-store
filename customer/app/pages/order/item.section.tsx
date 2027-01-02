import { Link } from 'react-router'

import type { Order } from '~/api/order/order.type'
import { BuyAgainButton } from '~/shared/components/buy_again_button'
import { FormatPrice } from '~/shared/utils/price.utils'
import { ReviewWindow } from './review_window'

type ItemSectionProps = {
  closed: boolean
  delivered: boolean
  products: Order['products']
}

const ItemSection = ({ closed, delivered, products }: ItemSectionProps) => (
  <section
    className="scroll-mt-16 rounded-2xl bg-surface p-4 shadow-surface lg:scroll-mt-28 lg:p-6"
    id="beras"
  >
    <h2 className="text-lg leading-snug font-semibold">Beras</h2>
    <ul className="mt-4 grid gap-5">
      {products.map(({ _id, name, price, product, quantity, reviewed, weightPerUnit }, index) => {
        const size = <>{weightPerUnit}&nbsp;kg</>
        const first =
          products.findIndex((line) => line.product?._id === product?._id) === index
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
          <li className={`flex gap-3 ${delivered ? 'items-start' : 'items-center'}`} key={_id}>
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
                    {name} {size}
                  </Link>
                ) : (
                  <>
                    {name} {size}
                  </>
                )}
              </h3>
              <div className="flex flex-wrap justify-between gap-x-4 tabular-nums">
                <p className="text-muted">
                  {quantity} x {FormatPrice(price)}
                </p>
                <p className="ml-auto">{FormatPrice(price * quantity)}</p>
              </div>
              {delivered && product && first && (
                <div className="mt-3 flex justify-end">
                  <ReviewWindow
                    name={name}
                    photo={product.images[0]?.imageURL}
                    productId={product._id}
                    reviewed={reviewed}
                  />
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ul>
    {closed && products.some(({ product }) => product) && (
      <div className="mt-5 border-t border-separator pt-5">
        <BuyAgainButton className="lg:w-40" products={products} />
      </div>
    )}
  </section>
)

export { ItemSection }
