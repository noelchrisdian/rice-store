import { A11y, Pagination } from 'swiper/modules'
import { Await } from 'react-router'
import { Meter, Skeleton } from '@heroui/react'
import { Star } from 'lucide-react'
import { Suspense } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'

import type { ProductReviews } from '~/api/review/review.type'
import { ReviewCard } from './review_card'
import 'swiper/css'
import 'swiper/css/pagination'

const ReviewSection = ({ reviews }: { reviews: Promise<ProductReviews | null> }) => (
  <Suspense
    fallback={
      <div
        aria-label="Memuat ulasan"
        className="mt-12 grid gap-6 px-4 sm:px-6 lg:mt-16 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-x-12"
        role="status"
      >
        <Skeleton className="h-8 w-32 rounded-lg lg:col-span-2" />
        <Skeleton className="h-60 rounded-2xl" />
        <Skeleton className="h-60 rounded-2xl" />
      </div>
    }
  >
    <Await resolve={reviews}>
      {(result) => {
        if (!result || result.reviews.length === 0) return null
        const { analytics, reviews: items } = result

        return (
          <section
            className="fade-in mt-12 scroll-mt-20 lg:mt-16 lg:scroll-mt-28 lg:px-6"
            id="ulasan"
          >
            <h2 className="px-4 text-[22px] leading-tight font-semibold sm:px-6 lg:px-0 lg:text-[26px]">
              Ulasan
            </h2>
            <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 lg:mt-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-12">
              <div className="px-4 sm:px-6 lg:px-0">
                <div className="flex items-center gap-4">
                  <p className="font-heading text-[32px] leading-none font-semibold tabular-nums">
                    {Number(analytics.average).toLocaleString('id-ID', {
                      minimumFractionDigits: 1
                    })}
                  </p>
                  <p className="leading-snug">
                    dari 5 bintang
                    <span className="block text-muted">{analytics.total} ulasan</span>
                  </p>
                </div>
                <ul className="mt-6 grid gap-2 tabular-nums">
                  {([5, 4, 3, 2, 1] as const).map((star) => (
                    <li className="grid grid-cols-[1.75rem_1fr_auto] items-center gap-3" key={star}>
                      <span aria-hidden className="flex items-center gap-1">
                        {star}
                        <Star className="size-3.5 fill-muted text-muted" />
                      </span>
                      <Meter
                        aria-label={`${star} bintang`}
                        className="block"
                        maxValue={analytics.total}
                        value={analytics[`star${star}`]}
                        valueLabel={`${analytics[`star${star}`]} ulasan`}
                      >
                        <Meter.Track>
                          <Meter.Fill />
                        </Meter.Track>
                      </Meter>
                      <span aria-hidden className="min-w-4 text-right text-muted">
                        {analytics[`star${star}`]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0">
                <Swiper
                  a11y={{
                    containerMessage: 'Ulasan',
                    paginationBulletMessage: 'Geser ke ulasan {{index}}',
                    slideLabelMessage: '{{index}} dari {{slidesLength}}'
                  }}
                  className="review-row product-reviews px-4! py-1! sm:px-6! lg:px-0!"
                  modules={[A11y, Pagination]}
                  pagination={{ clickable: true }}
                  slidesPerView="auto"
                >
                  {items.map((review) => (
                    <SwiperSlide key={review._id}>
                      <ReviewCard review={review} />
                    </SwiperSlide>
                  ))}
                </Swiper>
                {analytics.total > items.length && (
                  <p className="mt-4 px-4 text-sm text-muted sm:px-6 lg:px-0">
                    Menampilkan {items.length} ulasan terbaru
                  </p>
                )}
              </div>
            </div>
          </section>
        )
      }}
    </Await>
  </Suspense>
)

export { ReviewSection }
