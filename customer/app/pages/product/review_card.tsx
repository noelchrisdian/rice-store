import { Avatar } from '@heroui/react'
import { useState } from 'react'
import { UserRound } from 'lucide-react'
import dayjs from 'dayjs'

import type { ProductReview } from '~/api/review/review.type'
import { PhotoViewer } from './photo_viewer'
import { Stars } from '~/shared/components/stars'
import 'dayjs/locale/id'

const ReviewCard = ({ review }: { review: ProductReview }) => {
  const [expanded, setExpanded] = useState(false)
  const [long, setLong] = useState(false)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const { comment, createdAt, images, rating, user } = review

  return (
    <article className="h-full rounded-2xl bg-surface p-5 shadow-surface">
      <div className="flex items-center gap-3">
        <Avatar className="size-10 rounded-full">
          <Avatar.Image alt="" className="object-cover" src={user?.avatar?.imageURL} />
          <Avatar.Fallback className="bg-surface-secondary text-accent-hover">
            <UserRound aria-hidden className="size-5" />
          </Avatar.Fallback>
        </Avatar>
        <div className="min-w-0">
          <h3 className="truncate leading-snug font-semibold">{user?.name ?? 'Pelanggan'}</h3>
          <time className="block text-sm text-muted" dateTime={createdAt}>
            {dayjs(createdAt).locale('id').format('D MMMM YYYY')}
          </time>
        </div>
      </div>
      <div className="mt-4">
        <Stars rating={rating} />
      </div>
      {comment && (
        <p
          className={`mt-2 wrap-anywhere ${expanded ? '' : 'line-clamp-6'}`}
          ref={(node) => {
            if (node && !expanded) setLong(node.scrollHeight > node.clientHeight + 1)
          }}
        >
          {comment}
        </p>
      )}
      {long && !expanded && (
        <button
          className="flex h-11 cursor-pointer items-center font-semibold text-accent hover:text-accent-hover"
          onClick={() => setExpanded(true)}
          type="button"
        >
          Selengkapnya
        </button>
      )}
      {images.length > 0 && (
        <>
          <ul className="mt-4 flex gap-2">
            {images.map(({ imageURL }, position) => (
              <li key={imageURL}>
                <button
                  aria-label="Perbesar foto ulasan"
                  className="block cursor-zoom-in rounded-lg transition-[scale] duration-150 ease-out-quint motion-safe:active:scale-97 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  onClick={() => {
                    setIndex(position)
                    setOpen(true)
                  }}
                  type="button"
                >
                  <img
                    alt=""
                    className="size-18 rounded-lg bg-surface-secondary object-cover"
                    height={72}
                    loading="lazy"
                    src={imageURL}
                    width={72}
                  />
                </button>
              </li>
            ))}
          </ul>
          <PhotoViewer
            images={images}
            index={index}
            label="Foto ulasan"
            onOpenChange={setOpen}
            open={open}
          />
        </>
      )}
    </article>
  )
}

export { ReviewCard }
