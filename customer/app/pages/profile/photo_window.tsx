import type { Area, MediaSize } from 'react-easy-crop'
import { Button, Modal, Slider, useMediaQuery } from '@heroui/react'
import { Image } from 'lucide-react'
import { useRef, useState } from 'react'
import Cropper from 'react-easy-crop'

import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type PhotoWindowProps = {
  onClose: () => void
  onUse: (image: Blob) => void
  open: boolean
  photo: HTMLImageElement
}

const PhotoWindow = ({ onClose, onUse, open, photo }: PhotoWindowProps) => {
  const desktop = useMediaQuery('(width >= 64rem)')
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)
  const [size, setSize] = useState({ circle: 0, fit: 1 })
  const area = useRef<Area>(undefined)
  const frame = useRef<HTMLDivElement>(null)

  useBackToClose(open, onClose)

  const HandleSize = ({ width, height }: MediaSize) => {
    if (!frame.current) return
    const { clientWidth, clientHeight } = frame.current
    const circle = Math.min(clientWidth, clientHeight) - 48
    setSize({ circle, fit: circle / Math.min(width, height) })
  }

  const HandleUse = () => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!area.current || !context) return

    const { x, y, width, height } = area.current
    canvas.width = 512
    canvas.height = 512
    context.fillStyle = 'white'
    context.fillRect(0, 0, 512, 512)
    context.imageSmoothingQuality = 'high'
    context.drawImage(photo, x, y, width, height, 0, 0, 512, 512)
    canvas.toBlob(
      (image) => image && onUse(image),
      'image/jpeg',
      0.9
    )
  }

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onClose}>
      <Modal.Container className="window" placement="center" size={desktop ? 'md' : 'full'}>
        <Modal.Dialog className="p-0 lg:max-w-120 lg:rounded-3xl">
          <Modal.CloseTrigger
            aria-label="Tutup"
            className="top-[calc(0.375rem+env(safe-area-inset-top))] left-1.5 size-11 not-hover:bg-transparent lg:top-3 lg:right-3 lg:left-auto"
          />
          <Modal.Header className="h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center justify-end pb-3.5 lg:h-17 lg:items-start lg:justify-center lg:px-6 lg:pb-0">
            <Modal.Heading className="text-xl leading-snug font-semibold lg:text-lg">
              Atur foto
            </Modal.Heading>
          </Modal.Header>
          <div className="relative min-h-0 grow bg-foreground lg:h-100 lg:shrink" ref={frame}>
            <Cropper
              aspect={1}
              crop={position}
              cropShape="round"
              cropSize={size.circle ? { width: size.circle, height: size.circle } : undefined}
              cropperProps={{ 'aria-label': 'Geser foto dengan tombol panah' }}
              image={photo.src}
              keyboardStep={8}
              maxZoom={size.fit * 3}
              minZoom={size.fit}
              onCropAreaChange={(_area, pixels) => {
                area.current = pixels
              }}
              onCropChange={setPosition}
              onZoomChange={(zoom) => setScale(zoom / size.fit)}
              setMediaSize={HandleSize}
              showGrid={false}
              zoom={size.fit * scale}
            />
          </div>
          <div className="shrink-0 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:px-6 lg:pb-6">
            <div className="flex items-center gap-4 text-muted">
              <Image aria-hidden className="size-4.5 shrink-0" />
              <Slider
                aria-label="Perbesar foto"
                maxValue={3}
                minValue={1}
                onChange={(value) => setScale(Number(value))}
                step={0.01}
                value={scale}
              >
                <Slider.Track>
                  <Slider.Fill />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider>
              <Image aria-hidden className="size-6.5 shrink-0" />
            </div>
            <Button className="mt-3 h-12" fullWidth onPress={HandleUse}>
              Pakai foto
            </Button>
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

export { PhotoWindow }
