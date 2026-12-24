import type { Image } from '../../shared/service/image.service.ts'
import { ErrorResponse } from '../../shared/error/error_response.ts'

const MAX_PRODUCT_IMAGES = 5

const ArrangeImages = <Added>(
  current: Image[],
  added: Added[],
  imageOrder = [...current.map((image) => image.imagePublicID), ...added.map(() => 'new')]
): (Image | Added)[] => {
  const kept = imageOrder.filter((id) => id !== 'new')

  if (imageOrder.length === 0) throw new ErrorResponse(400, 'IMAGE IS REQUIRED')
  if (imageOrder.length > MAX_PRODUCT_IMAGES)
    throw new ErrorResponse(400, `TOO MANY IMAGES, MAXIMUM IS ${MAX_PRODUCT_IMAGES}`)
  if (new Set(kept).size !== kept.length || imageOrder.length - kept.length !== added.length)
    throw new ErrorResponse(400, 'INVALID IMAGE ORDER')
  if (!kept.every((id) => current.some((image) => image.imagePublicID === id)))
    throw new ErrorResponse(400, 'IMAGE NOT FOUND')

  let next = 0
  return imageOrder.map((id) =>
    id === 'new' ? added[next++]! : current.find((image) => image.imagePublicID === id)!
  )
}

const CreateProductSlug = (name: string): string =>
  name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export { ArrangeImages, CreateProductSlug, MAX_PRODUCT_IMAGES }
