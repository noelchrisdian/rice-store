import { Await, data, useFetcher, useRouteLoaderData } from 'react-router'
import { Radio, RadioGroup, Skeleton } from '@heroui/react'
import { Sprout, Star, Truck } from 'lucide-react'
import { Suspense, useEffect, useRef, useState } from 'react'

import type { clientLoader as shopLoader } from '~/shared/layouts/shop.layout'
import type { Route } from './+types/product.page'
import { AddedWindow } from './added_window'
import { ApiError } from '~/shared/utils/api.utils'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { FormatPrice } from '~/shared/utils/price.utils'
import { OrderBar, OrderCard } from './order.section'
import { PhotoSection } from './photo.section'
import { ProductQuery, ProductsQuery } from '~/api/product/product.api'
import { ProductReviewsQuery } from '~/api/review/review.api'
import { queryClient } from '~/shared/utils/query.utils'
import { ReviewSection } from './review.section'
import { SaveCartItems } from '~/shared/utils/cart_action.utils'

const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData ? `${loaderData.product.name} - Toko Beras AD` : 'Toko Beras AD' }
]

const clientLoader = async ({ params: { slug } }: Route.ClientLoaderArgs) => {
  const reviews = queryClient.query(ProductReviewsQuery(slug)).catch(() => null)
  const product = await queryClient.query(ProductQuery(slug)).catch((error) => {
    throw error instanceof ApiError && error.status === 404 ? data(null, { status: 404 }) : error
  })
  const others = queryClient
    .query(ProductsQuery())
    .then((products) =>
      products
        .filter((other) => other._id !== product._id && other.sizes[0].stock > 0)
        .slice(0, 3)
    )
    .catch(() => [])

  return { others, product, reviews }
}

const clientAction = ({ params, request }: Route.ClientActionArgs) =>
  SaveCartItems(request, `/produk/${params.slug}`)

const ProductDetails = ({ others, product, reviews }: Route.ComponentProps['loaderData']) => {
  const fetcher = useFetcher<typeof clientAction>()
  const [additions, setAdditions] = useState(0)
  const [open, setOpen] = useState(false)
  const [weight, setWeight] = useState<number>()
  const choices = useRef<HTMLDivElement>(null)
  const { description, images, name, sizes } = product
  const size =
    sizes.length > 1 ? sizes.find(({ weightPerUnit }) => weightPerUnit === weight) : sizes[0]
  const { price, weightPerUnit } = size ?? sizes[0]
  const total = fetcher.data?.total
  const added = sizes.find((saved) => saved.weightPerUnit === fetcher.data?.weightPerUnit)
  const shop = useRouteLoaderData<typeof shopLoader>('shared/layouts/shop.layout')
  const lines = shop?.cartItems.filter((item) => item.product._id === product._id) ?? []

  useEffect(() => {
    if (!fetcher.data?.total) return
    setAdditions((count) => count + 1)
    setOpen(true)
  }, [fetcher.data])

  const CountPackages = (weightPerUnit: number) => {
    const othersKg = lines
      .filter((line) => line.weightPerUnit !== weightPerUnit)
      .reduce((sum, line) => sum + line.quantity * line.weightPerUnit, 0)

    return {
      inCart: lines.find((line) => line.weightPerUnit === weightPerUnit)?.quantity ?? 0,
      stock: Math.max(0, Math.floor((product.stockKg - othersKg) / weightPerUnit))
    }
  }

  const ScrollTo = (target: Element | null, block: ScrollLogicalPosition) =>
    target?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block
    })

  const HandleChoosePress = () => {
    ScrollTo(choices.current, 'center')
    choices.current?.animate({ opacity: [1, 0.4, 1] }, { delay: 200, duration: 400 })
    choices.current
      ?.querySelector<HTMLInputElement>('input:enabled')
      ?.focus({ preventScroll: true })
  }

  const order = { ...CountPackages(weightPerUnit), fetcher, product, size }

  return (
    <div className="mx-auto max-w-7xl lg:pt-28">
      <Breadcrumb page={name} />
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
                      onClick={() => ScrollTo(document.getElementById('ulasan'), 'start')}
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
          <div
            className={`mt-4 flex items-start justify-between gap-6 lg:mt-6 ${sizes.length > 1 && sizes[0].stock > 0 ? 'lg:min-h-64' : ''}`}
          >
            <div>
              <p className="font-heading text-[26px] leading-tight font-semibold tabular-nums">
                {!size && <span className="font-sans text-lg font-normal">Mulai </span>}
                {FormatPrice(price)}
              </p>
              {size && (
                <p
                  className={`mt-1 text-muted tabular-nums ${sizes.length > 1 ? 'size-price' : ''}`}
                >
                  {weightPerUnit} kg, {FormatPrice(price / weightPerUnit)} per kg
                </p>
              )}
              <p className="mt-6 mb-2 font-semibold" id="size">
                Ukuran
              </p>
              <RadioGroup
                aria-labelledby="size"
                className="gap-2"
                onChange={(value) => setWeight(Number(value))}
                orientation="horizontal"
                ref={choices}
                value={size ? String(size.weightPerUnit) : null}
              >
                {sizes.map(({ stock, weightPerUnit }) => (
                  <Radio
                    className="mt-0"
                    isDisabled={stock === 0}
                    key={weightPerUnit}
                    value={String(weightPerUnit)}
                  >
                    <Radio.Content className="h-11 rounded-xl border border-field-border bg-surface px-4 text-base font-semibold outline-offset-2 outline-focus transition-[color,background-color,border-color,box-shadow,scale] duration-150 ease-out-quint data-focus-visible:outline-2 data-focus-visible:outline-solid motion-safe:active:scale-97 pointer-fine:hover:border-accent in-data-selected:border-accent in-data-selected:bg-accent-soft in-data-selected:text-accent-hover in-data-selected:shadow-[inset_0_0_0_1px_var(--accent)]">
                      {weightPerUnit} kg
                    </Radio.Content>
                  </Radio>
                ))}
              </RadioGroup>
            </div>
            <OrderCard key={size?.weightPerUnit} {...order} />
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
                  text: 'Area antar sampai 10 km dari toko kami di Magelang. Ongkos kirim dihitung dari jarak ke alamat Anda.'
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
      <OrderBar {...order} onChoose={HandleChoosePress} />
      {total && added && (
        <AddedWindow
          key={additions}
          onClose={() => setOpen(false)}
          open={open}
          others={others}
          product={product}
          size={added}
          stock={CountPackages(added.weightPerUnit).stock}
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
