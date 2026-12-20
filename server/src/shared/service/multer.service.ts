import multer from 'multer'
import { Readable } from 'stream'
import { v2 as cloudinary } from 'cloudinary'
import type { UploadApiResponse } from 'cloudinary'

import { CLOUDINARY_CONFIG } from '../../core/config.ts'
import { ErrorResponse } from '../error/error_response.ts'

cloudinary.config({
  cloud_name: CLOUDINARY_CONFIG.CLOUD_NAME,
  api_key: CLOUDINARY_CONFIG.API_KEY,
  api_secret: CLOUDINARY_CONFIG.API_SECRET
})

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new ErrorResponse(400, 'INVALID FILE FORMAT'))
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }
})

const CloudinaryUploader = (buffer: Buffer, folder: string): Promise<UploadApiResponse> => {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `rice-store/${folder}` },
      (error, result) => {
        if (result) {
          resolve(result)
        } else {
          reject(error ?? new Error('UPLOAD FAILED'))
        }
      }
    )

    Readable.from(buffer).pipe(stream)
  })
}

export { CloudinaryUploader, upload }
