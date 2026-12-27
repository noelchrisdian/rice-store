import { A11y, Keyboard } from 'swiper/modules'
import { Await } from 'react-router'
import { Star } from 'lucide-react'
import { Suspense } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'

import type { Review } from '~/api/review/review.type'
import 'swiper/css'

const ReviewSection = ({ reviews }: { reviews: Promise<Review[]> }) => (
  <Suspense>
    <Await resolve={reviews}>
      {(items) => {
        const commented = items.filter((review) => review.comment)
        if (commented.length === 0) return null

        return (
          <section className="mt-12 lg:mt-16">
            <h2 className="mb-4 px-4 text-[22px] leading-tight font-semibold sm:px-6 lg:text-[26px]">
              Apa Kata Pelanggan?
            </h2>
            <Swiper
              a11y={{
                containerMessage: 'Ulasan pelanggan',
                slideLabelMessage: '{{index}} dari {{slidesLength}}'
              }}
              className="review-row px-4! py-1! sm:px-6!"
              keyboard
              modules={[A11y, Keyboard]}
              slidesPerView="auto"
            >
              {commented.map(({ _id, comment, rating, user }) => (
                <SwiperSlide key={_id}>
                  <figure className="flex h-full flex-col rounded-2xl bg-surface p-4 shadow-surface">
                    <div
                      aria-label={`${rating} dari 5 bintang`}
                      className="flex gap-0.5"
                      role="img"
                    >
                      {Array.from({ length: rating }, (_, index) => (
                        <Star className="size-4.5 fill-accent text-accent" key={index} />
                      ))}
                    </div>
                    <blockquote className="my-2.5 line-clamp-6 wrap-anywhere">{comment}</blockquote>
                    <figcaption className="mt-auto font-heading font-semibold">
                      {user?.name ?? 'Pelanggan'}
                    </figcaption>
                  </figure>
                </SwiperSlide>
              ))}
            </Swiper>
          </section>
        )
      }}
    </Await>
  </Suspense>
)

export { ReviewSection }
