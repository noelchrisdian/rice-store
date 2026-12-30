import { Button, Spinner } from '@heroui/react'
import { Check } from 'lucide-react'
import { Link, useFetcher } from 'react-router'
import { ViewTransition } from 'react'

import type { Product } from '~/api/product/product.type'
import type { SaveCartItems } from '~/shared/utils/cart_action.utils'
import { FormatPrice } from '~/shared/utils/price.utils'

const ProductCard = ({ product }: { product: Product }) => {
  const fetcher = useFetcher<typeof SaveCartItems>()
  const { _id, images, name, price, slug, stock, weightPerUnit } = product

  return (
    <article className="@container relative flex h-full flex-col rounded-2xl bg-surface p-4 shadow-surface has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent">
      <ViewTransition default="none" name={`photo-${slug}`} share="product-photo">
        <img
          alt={name}
          className="mb-3 aspect-square max-h-72 @min-[13rem]:aspect-4/3 w-full rounded-lg object-contain"
          height={300}
          loading="lazy"
          src={images[0]?.imageURL}
          width={400}
        />
      </ViewTransition>
      <h3 className="leading-snug font-semibold sm:text-lg">
        <Link
          className="outline-none transition-colors duration-150 after:absolute after:inset-0 hover:text-accent"
          to={`/produk/${slug}`}
        >
          {name}
        </Link>
      </h3>
      <div className="mt-auto flex flex-col justify-between gap-2 pt-3 @min-[13rem]:flex-row">
        <p className="flex items-center font-heading text-lg leading-snug font-semibold tabular-nums lg:text-[19px]">
          {FormatPrice(price)}
        </p>
        {stock > 0 ? (
          <fetcher.Form className="relative z-10" method="post">
            <input name="product" type="hidden" value={_id} />
            <input name="quantity" type="hidden" value={1} />
            <Button
              aria-label={`Tambah ${name} ${weightPerUnit} kg ke keranjang`}
              className="w-full"
              isPending={fetcher.state !== 'idle'}
              type="submit"
            >
              {({ isPending }) => {
                const added = !isPending && fetcher.data?.total
                return (
                  <>
                    <span className={isPending ? 'invisible' : added ? 'added-label' : undefined}>
                      Tambah
                    </span>
                    {isPending && <Spinner className="absolute" color="current" size="sm" />}
                    {added && <Check aria-hidden className="added-check absolute" />}
                  </>
                )
              }}
            </Button>
          </fetcher.Form>
        ) : (
          <p className="flex h-11 items-center font-semibold text-muted">Stok habis</p>
        )}
      </div>
    </article>
  )
}

export { ProductCard }
