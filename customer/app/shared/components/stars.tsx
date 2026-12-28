import { Star } from 'lucide-react'

const Stars = ({ rating }: { rating: number }) => (
  <div aria-label={`${rating} dari 5 bintang`} className="flex gap-0.5" role="img">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        className={
          star <= rating ? 'size-4.5 fill-accent text-accent' : 'size-4.5 text-field-border'
        }
        key={star}
      />
    ))}
  </div>
)

export { Stars }
