import { BadgeCheck, Coins, ThumbsUp } from 'lucide-react'
import { buttonVariants, toast } from '@heroui/react'
import { data, Link, redirect } from 'react-router'

import type { Route } from './+types/home.page'
import { AddCartItem } from '~/api/cart/cart.api'
import { ApiError } from '~/shared/utils/api.utils'
import { ProductSection } from './product.section'
import { ProductsQuery } from '~/api/product/product.api'
import { queryClient } from '~/shared/utils/query.utils'
import { ReviewSection } from './review.section'
import { ReviewsQuery } from '~/api/review/review.api'

const clientLoader = () => ({
  products: queryClient.fetchQuery(ProductsQuery()).catch(() => null),
  reviews: queryClient.fetchQuery(ReviewsQuery()).catch(() => [])
})

const clientAction = async ({ request }: Route.ClientActionArgs) => {
  const product = String((await request.formData()).get('product'))

  try {
    await AddCartItem(product)
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      queryClient.clear()
      return redirect('/sign-in?next=/')
    }

    toast.danger(
      error instanceof ApiError && error.message === 'INSUFFICIENT STOCK'
        ? 'Stok tidak cukup untuk menambah lagi.'
        : 'Beras belum masuk ke keranjang. Coba lagi.'
    )
    return data(null, { status: 400 })
  }

  await queryClient.invalidateQueries({ queryKey: ['cart'] })
  return null
}

const HomePage = ({ loaderData }: Route.ComponentProps) => (
  <>
    <section className="relative isolate mx-4 [--focus:white] flex h-98 flex-col items-start justify-end overflow-hidden rounded-3xl p-5 text-white sm:mx-6 lg:mx-auto lg:mt-4 lg:h-135 lg:w-[calc(100%-2rem)] lg:max-w-352 lg:justify-center lg:px-22 lg:pt-18 lg:pb-0">
      <img
        alt=""
        className="absolute bottom-[-3%] left-[52%] -z-20 h-[170%] w-auto max-w-none translate-x-[-52%] lg:inset-0 lg:size-full lg:translate-x-0 lg:object-cover lg:object-[50%_66%]"
        fetchPriority="high"
        sizes="(width >= 64rem) 1408px, 1000px"
        src="/images/banner_1920.webp"
        srcSet="/images/banner_1280.webp 1280w, /images/banner_1920.webp 1920w"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(16_34_12/0.94)_34%,rgb(16_34_12/0.76)_66%,rgb(16_34_12/0)_94%)] lg:bg-[linear-gradient(90deg,rgb(16_34_12/0.88),rgb(16_34_12/0.72)_660px,rgb(16_34_12/0.1)_1100px)]" />
      <h1 className="text-[min(32px,8.2vw)] leading-[1.1] font-bold lg:max-w-[11em] lg:text-[50px]">
        Beras Pilihan untuk Setiap Hidangan
      </h1>
      <p className="mt-2.5 mb-4.5 max-w-[27em] text-[17px] lg:mt-4 lg:mb-6.5 lg:text-[19px]">
        Kualitas beras terbaik yang terjaga kemurniannya, solusi cepat kebutuhan harian beras Anda
      </p>
      <Link
        className={buttonVariants({
          className: 'h-13 bg-white px-7 text-accent-hover hover:bg-accent-soft'
        })}
        to="#produk"
      >
        Pilih beras
      </Link>
    </section>

    <div className="mx-auto max-w-7xl">
      <ProductSection products={loaderData.products} />

      <section className="mt-12 px-4 sm:px-6 lg:mt-16">
        <h2 className="mb-5 text-center text-[22px] leading-tight font-semibold lg:mb-7 lg:text-[26px]">
          Kenapa harus Toko Beras AD?
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-6">
          {[
            {
              Icon: BadgeCheck,
              title: '100% Organik',
              text: 'Beras kami ditanam tanpa pestisida.'
            },
            {
              Icon: Coins,
              title: 'Harga Terjangkau',
              text: 'Harga per kg tertulis di setiap produk, jadi mudah dibandingkan.'
            },
            { Icon: ThumbsUp, title: 'Hasil Panen Terbaik', text: 'Nasinya harum dan pulen.' }
          ].map(({ Icon, title, text }) => (
            <li
              className="flex gap-4 rounded-2xl bg-surface p-5 shadow-surface sm:flex-col lg:flex-row lg:p-6"
              key={title}
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <Icon aria-hidden className="size-6.5" />
              </span>
              <div>
                <h3 className="text-lg leading-snug font-semibold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="relative mx-4 mt-12 overflow-hidden rounded-3xl bg-accent-soft sm:mx-6 lg:mt-16">
        <div className="px-5 pt-7 lg:absolute lg:top-0 lg:left-0 lg:max-w-[46%] lg:px-12 lg:pt-13">
          <h2 className="text-[22px] leading-tight font-semibold lg:text-[26px]">
            Kami mengantar pesanan Anda sampai ke rumah
          </h2>
          <p className="mt-2 text-[17px] lg:mt-3.5 lg:text-[19px]">
            Area antar sampai 10 km dari toko kami di Magelang. Ongkos kirim dibayar tunai saat
            beras tiba.
          </p>
        </div>
        <img
          alt=""
          className="h-59 w-full object-cover object-bottom-right sm:h-auto"
          height={420}
          loading="lazy"
          src="/images/delivery.svg"
          width={1232}
        />
      </section>

      <ReviewSection reviews={loaderData.reviews} />
    </div>
  </>
)

export { clientAction, clientLoader, HomePage as default }
