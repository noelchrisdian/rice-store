import { A11y, Keyboard, Pagination } from 'swiper/modules'
import { Await, useRevalidator } from 'react-router'
import { Button, Skeleton } from '@heroui/react'
import { Suspense } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'

import type { Product } from '~/api/product/product.type'
import { ProductCard } from './product_card'
import 'swiper/css'
import 'swiper/css/pagination'

const ProductSection = ({ products }: { products: Promise<Product[] | null> }) => {
  const { revalidate, state } = useRevalidator()

  return (
    <section className='mt-12 scroll-mt-6 lg:mt-16 lg:scroll-mt-28' id='produk'>
      <div className='mb-4 px-4 sm:px-6'>
        <h2 className='text-[22px] leading-tight font-semibold lg:text-[26px]'>Beras Kami</h2>
        <p className='mt-1 text-muted'>Bandingkan harga per kg di setiap kemasan.</p>
      </div>

      <Suspense
        fallback={
          <div
            aria-label='Memuat produk'
            className='flex gap-3 overflow-hidden px-4 py-1 sm:gap-4 sm:px-6 lg:gap-6'
            role='status'
          >
            {[1, 2, 3, 4].map((key) => (
              <div
                className='flex-[1_0_260px] rounded-2xl bg-surface p-4 shadow-surface'
                key={key}
              >
                <Skeleton className='aspect-4/3 max-h-72 w-full rounded-lg' />
                <Skeleton className='mt-3 h-6 w-3/5 rounded-lg' />
                <Skeleton className='mt-1 h-5 w-4/5 rounded-lg' />
                <Skeleton className='mt-3 h-11 rounded-xl' />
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
                  <p className='mb-4'>Produk tidak bisa dimuat.</p>
                  <Button isPending={state === 'loading'} onPress={() => revalidate()}>
                    Coba lagi
                  </Button>
                </div>
              )
            }
            if (items.length === 0) {
              return <p className='px-4 sm:px-6'>Belum ada beras yang dijual.</p>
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
                {[...items]
                  .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0))
                  .map((product) => (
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
