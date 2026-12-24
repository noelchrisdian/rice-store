import { model, Schema } from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'

import { CloudinaryUploader } from './multer.service.ts'
import { LogError } from './error_log.service.ts'

type Image = {
  imageURL: string
  imagePublicID: string
}

const ImageCleanupModel = model(
  'ImageCleanup',
  new Schema({ _id: { type: String, required: true } })
)

const DeleteImages = async (ids: string[]): Promise<void> => {
  await Promise.all(
    ids.map(async (id) => {
      try {
        await cloudinary.uploader.destroy(id)
        await ImageCleanupModel.deleteOne({ _id: id })
      } catch (error) {
        LogError(error, { source: 'IMAGE DELETION', reference: id })
        await ImageCleanupModel.updateOne({ _id: id }, {}, { upsert: true }).catch((error) =>
          LogError(error, { source: 'IMAGE CLEANUP', reference: id })
        )
      }
    })
  )
}

const UploadImages = async (files: Express.Multer.File[], folder: string): Promise<Image[]> => {
  const results = await Promise.allSettled(
    files.map((file) => CloudinaryUploader(file.buffer, folder))
  )
  const images = results
    .filter((result) => result.status === 'fulfilled')
    .map(({ value }) => ({ imageURL: value.secure_url, imagePublicID: value.public_id }))

  const failed = results.find((result) => result.status === 'rejected')
  if (failed) {
    await DeleteImages(images.map((image) => image.imagePublicID))
    throw failed.reason
  }

  return images
}

const RetryImageCleanup = async (): Promise<void> => {
  try {
    await DeleteImages(await ImageCleanupModel.distinct('_id'))
  } catch (error) {
    LogError(error, { source: 'IMAGE CLEANUP' })
  }
}

const StartImageCleanupJob = (): NodeJS.Timeout => {
  void RetryImageCleanup()
  return setInterval(RetryImageCleanup, 60 * 60 * 1000).unref()
}

export type { Image }
export { DeleteImages, ImageCleanupModel, RetryImageCleanup, StartImageCleanupJob, UploadImages }
