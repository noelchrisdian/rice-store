import type { ChangeEvent, SubmitEvent } from 'react'
import { Check, ImagePlus, Star, X } from 'lucide-react'
import { flushSync } from 'react-dom'
import { Label, Modal, Radio, RadioGroup, useMediaQuery } from '@heroui/react'
import { useEffect, useRef, useState } from 'react'
import { useFetcher } from 'react-router'

import type { SendReview } from './review.utils'
import { FormAlert } from '~/shared/components/form_alert'
import { FormField } from '~/shared/components/form_field'
import { ReviewSchema } from '~/api/review/review.schema'
import { SubmitButton } from '~/shared/components/submit_button'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type ReviewWindowProps = {
  name: string
  photo: string | undefined
  productId: string
  reviewed: boolean
}

const RATINGS = ['Buruk', 'Kurang', 'Cukup', 'Bagus', 'Sangat bagus']

const ReviewWindow = ({ name, photo, productId, reviewed }: ReviewWindowProps) => {
  const fetcher = useFetcher<typeof SendReview>()
  const desktop = useMediaQuery('(width >= 64rem)')
  const [comment, setComment] = useState('')
  const [images, setImages] = useState<{ file: File; url: string }[]>([])
  const [imageError, setImageError] = useState<string>()
  const [open, setOpen] = useState(false)
  const [previousRating, setPreviousRating] = useState(0)
  const [rating, setRating] = useState(0)
  const add = useRef<HTMLButtonElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const label = useRef<HTMLParagraphElement>(null)
  const photos = useRef<HTMLUListElement>(null)
  const picker = useRef<HTMLInputElement>(null)

  const { errors, finished, message } = fetcher.data ?? {}
  const pending = fetcher.state !== 'idle'
  const ratingError = rating ? undefined : errors?.rating?.[0]
  const commentErrors =
    errors?.comment &&
    ReviewSchema.shape.comment
      .safeParse(comment)
      .error?.issues.map(({ message }) => message)

  const HandleClose = () => {
    if (!pending) setOpen(false)
  }

  useBackToClose(open, HandleClose)

  useEffect(() => {
    if (pending || !finished) return
    setOpen(false)
    const timer = setTimeout(() => label.current?.focus(), 200)
    return () => clearTimeout(timer)
  }, [finished, pending])

  useEffect(() => {
    if (errors) {
      setImageError(errors.images?.[0])
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid] input, textarea[aria-invalid]')
        ?.focus()
    }
  }, [errors])

  const HandleOpen = () => {
    setPreviousRating(rating)
    setOpen(true)
  }

  const HandleRate = (value: string) => {
    setPreviousRating(rating)
    setRating(Number(value))
  }

  const HandlePick = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    event.target.value = ''
    if (files.length === 0) return

    const free = 3 - images.length
    setImages([
      ...images,
      ...files.slice(0, free).map((file) => ({ file, url: URL.createObjectURL(file) }))
    ])
    setImageError(files.length > free ? 'Maksimal 3 foto' : undefined)
  }

  const HandleBroken = (url: string) => {
    setImages((current) => current.filter((image) => image.url !== url))
    setImageError('Foto ini tidak bisa dibuka, pilih foto lain')
  }

  const HandleRemove = (url: string, index: number) => {
    flushSync(() => {
      setImages(images.filter((image) => image.url !== url))
      setImageError(undefined)
    })
    URL.revokeObjectURL(url)
    add.current?.focus()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const moved = [...(photos.current?.children ?? [])].slice(index, Math.min(images.length, 2))
    moved.forEach((tile) =>
      tile.animate(
        { translate: ['6rem 0', '0 0'] },
        { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      )
    )
  }

  const HandleSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    if (pending) return
    const body = new FormData()
    body.append('product', productId)
    body.append('rating', String(rating))
    body.append('comment', comment)
    images.forEach(({ file }) => body.append('images', file))
    fetcher.submit(body, { encType: 'multipart/form-data', flushSync: true, method: 'put' })
  }

  return (
    <>
      {reviewed ? (
        <p className="flex items-center gap-1.5 text-muted outline-none" ref={label} tabIndex={-1}>
          <Check aria-hidden className={`size-4.5 ${finished ? 'added-icon' : ''}`} />
          Sudah diulas
        </p>
      ) : (
        <button
          aria-label={`Beri ulasan ${name}`}
          className="relative cursor-pointer rounded-lg font-semibold text-accent underline underline-offset-4 outline-offset-2 outline-focus transition-[color,scale] duration-150 ease-out-quint after:absolute after:-inset-x-2 after:-inset-y-2.5 hover:text-accent-hover focus-visible:outline-2 motion-safe:active:scale-97"
          onClick={HandleOpen}
          type="button"
        >
          Beri ulasan
        </button>
      )}
      <Modal.Backdrop isOpen={open} onOpenChange={HandleClose}>
        <Modal.Container className="window" placement="center" size={desktop ? 'md' : 'full'}>
          <Modal.Dialog className="p-0 lg:max-w-120 lg:rounded-3xl">
            <Modal.CloseTrigger
              aria-label="Tutup"
              className="top-[calc(0.375rem+env(safe-area-inset-top))] left-1.5 size-11 not-hover:bg-transparent lg:top-2.5 lg:right-3 lg:left-auto"
            />
            <Modal.Header className="h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center justify-end pb-3.5 lg:h-16 lg:items-start lg:justify-center lg:px-6 lg:pb-0">
              <Modal.Heading className="text-xl leading-snug font-semibold lg:text-lg">
                Beri ulasan
              </Modal.Heading>
            </Modal.Header>
            <form
              className="grid min-h-0 content-start gap-5 overflow-y-auto overscroll-contain px-4 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))] lg:px-6 lg:pt-1 lg:pb-6"
              noValidate
              onSubmit={HandleSubmit}
              ref={form}
            >
              <div className="flex items-center gap-3">
                <img
                  alt=""
                  className="size-14 shrink-0 rounded-lg bg-surface-secondary object-contain"
                  height={56}
                  src={photo}
                  width={56}
                />
                <p className="font-heading leading-snug font-semibold wrap-anywhere">{name}</p>
              </div>

              <RadioGroup
                className="gap-0"
                isDisabled={pending}
                isInvalid={Boolean(ratingError)}
                onChange={HandleRate}
                orientation="horizontal"
                value={rating ? String(rating) : null}
              >
                <Label>Penilaian</Label>
                <span aria-hidden className="fade-in ml-2" key={rating}>
                  {RATINGS[rating - 1]}
                </span>
                <div className="-ml-1.5 flex basis-full">
                  {RATINGS.map((word, index) => (
                    <Radio
                      aria-label={`${index + 1} bintang, ${word}`}
                      className={
                        index < rating
                          ? 'text-accent'
                          : `${ratingError ? 'text-danger' : 'text-field-border'} pointer-fine:[&:is(:hover,:has(~:hover))_svg]:fill-accent-soft`
                      }
                      key={word}
                      value={String(index + 1)}
                    >
                      <Radio.Content className="grid size-12 place-items-center rounded-lg text-current -outline-offset-2 outline-focus transition-[scale] duration-150 ease-out-quint data-focus-visible:outline-2 data-focus-visible:outline-solid motion-safe:active:scale-90">
                        <Star
                          aria-hidden
                          className={`size-9 transition-colors duration-150 ${index < rating ? 'fill-current' : ''} ${index < rating && index >= previousRating ? 'star-fill' : ''}`}
                          strokeWidth={1.5}
                          style={{ animationDelay: `${(index - previousRating) * 30}ms` }}
                        />
                      </Radio.Content>
                    </Radio>
                  ))}
                </div>
                {ratingError && (
                  <p className="field-error mt-0.5 basis-full" data-visible>
                    {ratingError}
                  </p>
                )}
              </RadioGroup>

              <FormField
                errors={commentErrors}
                isDisabled={pending}
                label="Ulasan"
                onChange={setComment}
                placeholder="Contoh: nasinya pulen dan wangi"
                rows={4}
                value={comment}
              />

              <div>
                <p className="font-semibold" id="review-photos">
                  Foto{' '}
                  <span className="text-sm font-normal text-muted">(opsional, maksimal 3)</span>
                </p>
                <ul aria-labelledby="review-photos" className="mt-3 flex gap-4" ref={photos}>
                  {images.map(({ url }, index) => (
                    <li className="relative size-20 rounded-lg bg-surface-secondary" key={url}>
                      <img
                        alt=""
                        className="size-20 rounded-lg object-cover opacity-0 transition-opacity duration-200 ease-out data-loaded:opacity-100"
                        height={80}
                        onError={() => HandleBroken(url)}
                        onLoad={({ currentTarget }) => {
                          currentTarget.dataset.loaded = ''
                        }}
                        src={url}
                        width={80}
                      />
                      <button
                        aria-label={`Hapus foto ${index + 1}`}
                        className="absolute -top-2 -right-2 grid size-7 cursor-pointer place-items-center rounded-full border-2 border-surface bg-foreground text-surface outline-offset-2 outline-focus transition-[scale] duration-150 ease-out-quint after:absolute after:-inset-2.5 focus-visible:outline-2 disabled:cursor-default motion-safe:active:scale-90"
                        disabled={pending}
                        onClick={() => HandleRemove(url, index)}
                        type="button"
                      >
                        <X aria-hidden className="size-3.5" />
                      </button>
                    </li>
                  ))}
                  {images.length < 3 && (
                    <li className="fade-in">
                      <button
                        aria-label="Tambah foto"
                        className="grid size-20 cursor-pointer place-content-center justify-items-center gap-0.5 rounded-lg border border-dashed border-field-border text-sm font-semibold text-accent outline-offset-2 outline-focus transition-[background-color,scale] duration-150 ease-out-quint hover:bg-surface-secondary focus-visible:outline-2 disabled:cursor-default disabled:opacity-50 motion-safe:active:scale-97"
                        disabled={pending}
                        onClick={() => picker.current?.click()}
                        ref={add}
                        type="button"
                      >
                        <ImagePlus aria-hidden className="size-6" />
                        Tambah
                      </button>
                    </li>
                  )}
                </ul>
                <input
                  accept="image/*"
                  aria-label="Pilih foto"
                  hidden
                  multiple
                  onChange={HandlePick}
                  ref={picker}
                  type="file"
                />
                {imageError && (
                  <p className="field-error mt-2" data-visible role="alert">
                    {imageError}
                  </p>
                )}
              </div>

              <div>
                <FormAlert message={message} pending={pending} />
                <p className={`mb-3 text-xs text-muted ${message ? 'mt-5' : ''}`}>
                  Ulasan tidak bisa diubah setelah dikirim
                </p>
                <SubmitButton isPending={pending} label="Kirim ulasan" />
              </div>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  )
}

export { ReviewWindow }
