import { A11y, Pagination } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import { useState, ViewTransition } from 'react'

import type { Product } from '~/api/product/product.type'
import { PhotoViewer } from '~/shared/components/photo_viewer'
import 'swiper/css'
import 'swiper/css/pagination'

const PhotoSection = ({ images, name, slug }: Pick<Product, 'images' | 'name' | 'slug'>) => {
  const [failed, setFailed] = useState<string[]>([])
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)

  return (
    <ViewTransition default="none" name={`photo-${slug}`} share="moving-photo">
      <div className="w-full min-w-0 rounded-2xl bg-surface shadow-surface sm:mx-auto sm:max-w-[min(24rem,45svh)] lg:max-w-none">
        <Swiper
          a11y={{
            containerMessage: `Foto ${name}`,
            paginationBulletMessage: 'Geser ke foto {{index}}',
            slideLabelMessage: '{{index}} dari {{slidesLength}}'
          }}
          className="photo-row rounded-2xl"
          modules={[A11y, Pagination]}
          pagination={{ clickable: true }}
        >
          {images.map(({ imageURL }, position) => (
            <SwiperSlide key={imageURL}>
              {failed.includes(imageURL) ? (
                <p className="grid aspect-square w-full place-items-center bg-surface-secondary p-4 text-center text-muted">
                  {name}
                </p>
              ) : (
                <button
                  aria-label={`Perbesar foto ${name}`}
                  className="block w-full cursor-zoom-in rounded-2xl -outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
                  onClick={() => {
                    setIndex(position)
                    setOpen(true)
                  }}
                  type="button"
                >
                  <img
                    alt=""
                    className="aspect-square w-full object-contain"
                    fetchPriority={position === 0 ? 'high' : undefined}
                    height={600}
                    onError={() => setFailed((urls) => [...urls, imageURL])}
                    src={imageURL}
                    width={600}
                  />
                </button>
              )}
            </SwiperSlide>
          ))}
        </Swiper>
        <PhotoViewer
          images={images}
          index={index}
          label={`Foto ${name}`}
          onOpenChange={setOpen}
          open={open}
        />
      </div>
    </ViewTransition>
  )
}

export { PhotoSection }
