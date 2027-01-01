import { data, replace } from 'react-router'
import { toast } from '@heroui/react'
import { z } from 'zod'

import { ApiError } from '~/shared/utils/api.utils'
import { CreateReview } from '~/api/review/review.api'
import { queryClient } from '~/shared/utils/query.utils'
import { ReviewSchema } from '~/api/review/review.schema'

const ShrinkPhoto = async (file: Blob) => {
  const photo = new Image()
  photo.src = URL.createObjectURL(file)

  try {
    await photo.decode()
    const { naturalHeight, naturalWidth } = photo
    const scale = Math.min(1, 1600 / Math.max(naturalHeight, naturalWidth))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(naturalWidth * scale)
    canvas.height = Math.round(naturalHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('CANVAS NOT AVAILABLE')

    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.imageSmoothingQuality = 'high'
    context.drawImage(photo, 0, 0, canvas.width, canvas.height)
    const image = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85)
    )
    if (!image) throw new Error('PHOTO NOT CONVERTED')
    return image
  } finally {
    URL.revokeObjectURL(photo.src)
  }
}

const SendReview = async (orderId: string, request: Request) => {
  const form = await request.formData()
  const Reject = (errors: Partial<Record<string, string[]>> | undefined, message?: string) =>
    data({ errors, message, finished: false }, { status: 400 })

  const input = ReviewSchema.safeParse({
    rating: form.get('rating'),
    comment: form.get('comment'),
    images: form.getAll('images')
  })
  if (!input.success) return Reject(z.flattenError(input.error).fieldErrors)

  let images: Blob[]
  try {
    images = await Promise.all(input.data.images.map(ShrinkPhoto))
  } catch {
    return Reject({ images: ['Foto ini tidak bisa dibuka, pilih foto lain'] })
  }

  try {
    await CreateReview(orderId, String(form.get('product')), { ...input.data, images })
    toast.success('Ulasan terkirim, terima kasih')
  } catch (error) {
    if (!(error instanceof ApiError)) return Reject(undefined, 'Koneksi terputus, coba lagi')
    if (error.status === 401) {
      queryClient.clear()
      return replace(`/masuk?lanjut=/pesanan/${orderId}`)
    }
    if (['PRODUCT REVIEWED', 'REVIEW EXISTED'].includes(error.message)) {
      toast('Beras ini sudah diulas')
    } else if (error.message === 'PRODUCT NOT FOUND') {
      toast('Beras ini sudah tidak dijual, jadi tidak bisa diulas')
    } else {
      return Reject(undefined, 'Ulasan belum terkirim, coba lagi')
    }
  }

  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['orders'], refetchType: 'none' }),
    queryClient.invalidateQueries({ queryKey: ['reviews'] })
  ])
  return data({ errors: undefined, message: undefined, finished: true })
}

export { SendReview }
