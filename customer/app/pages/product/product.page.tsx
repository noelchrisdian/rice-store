import { Await, data, Link, useFetcher, useRouteLoaderData } from 'react-router'
import { ChevronRight, Sprout, Star, Truck } from 'lucide-react'
import { Skeleton } from '@heroui/react'
import { Suspense, useEffect, useState } from 'react'

import type { clientLoader as shopLoader } from '~/shared/layouts/shop.layout'
import type { Route } from './+types/product.page'
import { AddedWindow } from './added_window'
import { ApiError } from '~/shared/utils/api.utils'
import { FormatPrice } from '~/shared/utils/price.utils'
import { OrderBar, OrderCard } from './order.section'
import { PhotoSection } from './photo.section'
import { ProductQuery, ProductsQuery } from '~/api/product/product.api'
import { ProductReviewsQuery } from '~/api/review/review.api'
import { queryClient } from '~/shared/utils/query.utils'
import { ReviewSection } from './review.section'
import { SaveCartItem } from '~/shared/utils/cart_action.utils'

const meta: Route.MetaFunction = ({ loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.product.name} ${loaderData.product.weightPerUnit} kg - Toko Beras AD`
      : 'Toko Beras AD'
  }
]

const clientLoader = async ({ params: { slug } }: Route.ClientLoaderArgs) => {
  const reviews = queryClient.query(ProductReviewsQuery(slug)).catch(() => null)
  const product = await queryClient.query(ProductQuery(slug)).catch((error) => {
    throw error instanceof ApiError && error.status === 404 ? data(null, { status: 404 }) : error
  })
  const others = queryClient
    .query(ProductsQuery())
    .then((products) =>
      products.filter((other) => other._id !== product._id && other.stock > 0).slice(0, 3)
    )
    .catch(() => [])

  return { others, product, reviews }
}

const clientAction = ({ params, request }: Route.ClientActionArgs) =>
  SaveCartItem(request, `/produk/${params.slug}`)

const ProductDetails = ({ others, product, reviews }: Route.ComponentProps['loaderData']) => {
  const fetcher = useFetcher<typeof clientAction>()
  const [additions, setAdditions] = useState(0)
  const [open, setOpen] = useState(false)
  const { description, images, name, price, weightPerUnit } = product
  const total = fetcher.data?.total
  const shop = useRouteLoaderData<typeof shopLoader>('shared/layouts/shop.layout')
  const inCart = shop?.cartItems.find((item) => item.product._id === product._id)?.quantity ?? 0

  useEffect(() => {
    if (!fetcher.data?.total) return
    setAdditions((count) => count + 1)
    setOpen(true)
  }, [fetcher.data])

  const HandleReviewsPress = () =>
    document.getElementById('ulasan')?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    })

  return (
    <div className="mx-auto max-w-7xl lg:pt-28">
      <nav aria-label="Jejak halaman" className="mb-4 hidden px-6 text-sm leading-6 lg:block">
        <ol className="flex items-center gap-2">
          <li>
            <Link
              className="relative text-muted transition-colors duration-150 after:absolute after:-inset-2.5 hover:text-accent"
              to="/"
            >
              Beranda
            </Link>
          </li>
          <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted" />
          <li aria-current="page" className="truncate font-semibold">
            {name}
          </li>
        </ol>
      </nav>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:items-start lg:gap-12">
        <PhotoSection images={images} name={name} slug={product.slug} />
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-semibold wrap-anywhere lg:text-[32px]">
            {name}
          </h1>
          <Suspense fallback={<Skeleton className="mt-2 h-6 w-32 rounded-lg" />}>
            <Await resolve={reviews}>
              {(result) =>
                result &&
                (result.analytics.total > 0 ? (
                  <p className="fade-in mt-2 flex h-6 items-center gap-1.5">
                    <Star aria-hidden className="size-4.5 fill-accent text-accent" />
                    <span className="font-semibold tabular-nums">
                      {Number(result.analytics.average).toLocaleString('id-ID', {
                        minimumFractionDigits: 1
                      })}
                    </span>
                    <button
                      className="relative cursor-pointer underline underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-2.5 hover:text-accent"
                      onClick={HandleReviewsPress}
                      type="button"
                    >
                      {result.analytics.total} ulasan
                    </button>
                  </p>
                ) : (
                  <p className="fade-in mt-2 text-muted">Belum ada ulasan</p>
                ))
              }
            </Await>
          </Suspense>
          <div className="mt-4 flex items-start justify-between gap-6 lg:mt-6">
            <div>
              <p className="font-heading text-[26px] leading-tight font-semibold tabular-nums">
                {FormatPrice(price)}
              </p>
              <p className="mt-1 text-muted">
                {weightPerUnit} kg, {FormatPrice(price / weightPerUnit)} per kg
              </p>
              <p className="mt-6 mb-2 font-semibold">Ukuran</p>
              <p className="inline-flex h-11 items-center rounded-xl border-2 border-accent bg-accent-soft px-5 font-semibold text-accent-hover">
                {weightPerUnit} kg
              </p>
            </div>
            <OrderCard fetcher={fetcher} inCart={inCart} product={product} />
          </div>
          <section className="mt-8 rounded-2xl bg-surface p-5 shadow-surface lg:mt-6 lg:p-6">
            {description && (
              <div className="mb-5 border-b border-separator pb-5 lg:mb-6 lg:pb-6">
                <h2 className="text-lg leading-snug font-semibold">Tentang beras ini</h2>
                <p className="mt-2 text-pretty whitespace-pre-line wrap-anywhere">{description}</p>
              </div>
            )}
            <ul className="grid gap-4">
              {[
                { Icon: Sprout, text: '100% organik, ditanam tanpa pestisida.' },
                {
                  Icon: Truck,
                  text: 'Area antar sampai 10 km dari toko kami di Magelang. Ongkos kirim dibayar tunai saat beras tiba.'
                }
              ].map(({ Icon, text }) => (
                <li className="flex gap-3" key={text}>
                  <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
                  {text}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <ReviewSection reviews={reviews} />
      <OrderBar fetcher={fetcher} inCart={inCart} product={product} />
      {total && (
        <AddedWindow
          key={additions}
          onClose={() => setOpen(false)}
          open={open}
          others={others}
          product={product}
          total={total}
        />
      )}
    </div>
  )
}

const ProductPage = ({ loaderData }: Route.ComponentProps) => (
  <ProductDetails key={loaderData.product._id} {...loaderData} />
)

export { clientAction, clientLoader, meta, ProductPage as default }
