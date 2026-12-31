import { A11y, Keyboard, Pagination, Zoom } from 'swiper/modules'
import { Modal } from '@heroui/react'
import { Swiper, SwiperSlide } from 'swiper/react'

import type { Product } from '~/api/product/product.type'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/zoom'

type PhotoViewerProps = {
  images: Product['images']
  index: number
  label: string
  onOpenChange: (open: boolean) => void
  open: boolean
}

const PhotoViewer = ({ images, index, label, onOpenChange, open }: PhotoViewerProps) => {
  useBackToClose(open, () => onOpenChange(false))

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onOpenChange}>
      <Modal.Container className="window" size="full">
        <Modal.Dialog aria-label={label} className="bg-foreground p-0 [--focus:white]">
          <Swiper
            a11y={{
              containerMessage: label,
              paginationBulletMessage: 'Geser ke foto {{index}}',
              slideLabelMessage: '{{index}} dari {{slidesLength}}'
            }}
            className="photo-row size-full"
            initialSlide={index}
            keyboard
            modules={[A11y, Keyboard, Pagination, Zoom]}
            pagination={{ clickable: true }}
            zoom
          >
            {images.map(({ imageURL }) => (
              <SwiperSlide key={imageURL}>
                <div className="swiper-zoom-container">
                  <img alt={label} src={imageURL} />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
          <Modal.CloseTrigger
            aria-label="Tutup"
            className="top-[calc(1rem+env(safe-area-inset-top))] z-10 size-11 rounded-full bg-surface text-foreground"
          />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

export { PhotoViewer }
