import type { CartItem } from '~/api/cart/cart.type'
import { FormatPrice } from '~/shared/utils/price.utils'

const ItemSection = ({ items }: { items: CartItem[] }) => (
  <section className="rounded-2xl bg-surface p-4 shadow-surface lg:p-6">
    <h2 className="text-lg leading-snug font-semibold">Beras</h2>
    <ul className="mt-4 grid gap-4">
      {items.map(({ product: { _id, images, name, price, stock }, quantity }) => (
        <li className="flex items-center gap-3" key={_id}>
          <img
            alt=""
            className="size-14 shrink-0 rounded-lg bg-surface-secondary object-contain"
            height={56}
            src={images[0]?.imageURL}
            width={56}
          />
          <div className="flex min-w-0 grow flex-wrap items-center gap-x-3">
            <div className="min-w-0 flex-[1_1_8rem]">
              <h3 className="leading-snug font-semibold wrap-anywhere">{name}</h3>
              <p className="text-muted">{quantity} kemasan</p>
              {quantity > stock && (
                <p className="font-semibold text-danger">
                  {stock > 0 ? `Stok tinggal ${stock}` : 'Stok habis'}
                </p>
              )}
            </div>
            <p className="font-heading font-semibold tabular-nums">
              {FormatPrice(price * quantity)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  </section>
)

export { ItemSection }
