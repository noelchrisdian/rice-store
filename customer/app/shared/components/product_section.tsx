import { A11y, Keyboard, Pagination } from 'swiper/modules'
import { Await, useRevalidator } from 'react-router'
import { Button, Skeleton } from '@heroui/react'
import { Suspense } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'

import type { Product } from '~/api/product/product.type'
import { ProductCard } from './product_card'
import 'swiper/css'
import 'swiper/css/pagination'

type ProductSectionProps = {
  grid?: boolean
  products: Promise<Product[] | null>
}

const ProductSection = ({ grid, products }: ProductSectionProps) => {
  const { revalidate, state } = useRevalidator()

  return (
    <section className='mt-12 scroll-mt-6 lg:mt-16 lg:scroll-mt-28' id='produk'>
      <div className='mb-4 px-4 sm:px-6'>
        <h2 className='text-[22px] leading-tight font-semibold lg:text-[26px]'>Beras Kami</h2>
      </div>

      <Suspense
        fallback={
          <div
            aria-label='Memuat produk'
            className={
              grid
                ? 'grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 sm:gap-4 sm:px-6 lg:gap-6'
                : 'flex gap-3 overflow-hidden px-4 py-1 sm:gap-4 sm:px-6 lg:gap-6'
            }
            role='status'
          >
            {[1, 2, 3, 4].map((key) => (
              <div
                className='@container flex-[1_0_260px] rounded-2xl bg-surface p-4 shadow-surface'
                key={key}
              >
                <Skeleton className='aspect-square max-h-72 w-full rounded-lg @min-[13rem]:aspect-4/3' />
                <Skeleton className='mt-3 h-6 w-3/5 rounded-lg' />
                <Skeleton className='mt-2 h-6 w-2/5 rounded-lg' />
              </div>
            ))}
          </div>
        }
      >
        <Await resolve={products}>
          {(items) => {
            if (!items) {
              return (
                <div className='px-4 sm:px-6'>
                  <p className='mb-4'>Produk tidak bisa dimuat</p>
                  <Button isPending={state === 'loading'} onPress={() => revalidate()}>
                    Coba lagi
                  </Button>
                </div>
              )
            }
            if (items.length === 0) {
              return <p className='px-4 sm:px-6'>Belum ada beras yang dijual.</p>
            }

            const sorted = [...items].sort(
              (a, b) => Number(b.sizes[0].stock > 0) - Number(a.sizes[0].stock > 0)
            )

            if (grid) {
              return (
                <ul className='fade-in grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 sm:gap-4 sm:px-6 lg:gap-6'>
                  {sorted.map((product) => (
                    <li key={product._id}>
                      <ProductCard product={product} />
                    </li>
                  ))}
                </ul>
              )
            }

            return (
              <Swiper
                a11y={{
                  containerMessage: 'Daftar beras',
                  paginationBulletMessage: 'Geser ke beras {{index}}',
                  slideLabelMessage: '{{index}} dari {{slidesLength}}'
                }}
                className='product-row px-4! py-1! sm:px-6!'
                keyboard
                modules={[A11y, Keyboard, Pagination]}
                pagination={{ clickable: true }}
                slidesPerView='auto'
              >
                {sorted.map((product) => (
                  <SwiperSlide key={product._id}>
                    <ProductCard product={product} />
                  </SwiperSlide>
                ))}
              </Swiper>
            )
          }}
        </Await>
      </Suspense>
    </section>
  )
}

export { ProductSection }
