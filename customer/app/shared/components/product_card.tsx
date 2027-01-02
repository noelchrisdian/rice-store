import { Link } from 'react-router'
import { ViewTransition } from 'react'

import type { Product } from '~/api/product/product.type'
import { FormatPrice } from '~/shared/utils/price.utils'

const ProductCard = ({ product: { images, name, sizes, slug } }: { product: Product }) => (
  <article className="@container relative flex h-full flex-col rounded-2xl bg-surface p-4 shadow-surface transition-[scale] duration-150 ease-out-quint has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent motion-safe:has-[a:active]:scale-98">
    <ViewTransition default="none" name={`photo-${slug}`} share="moving-photo">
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
    {sizes[0].stock > 0 ? (
      <p className="mt-auto pt-2 font-heading text-lg leading-snug font-semibold tabular-nums lg:text-[19px]">
        {sizes.length > 1 && <span className="font-sans text-base font-normal">Mulai </span>}
        {FormatPrice(sizes[0].price)}
      </p>
    ) : (
      <p className="mt-auto pt-2 text-lg leading-snug font-semibold text-muted lg:text-[19px]">
        Stok habis
      </p>
    )}
  </article>
)

export { ProductCard }
