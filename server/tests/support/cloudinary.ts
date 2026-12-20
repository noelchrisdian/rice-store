import { v2 as cloudinary } from 'cloudinary'
import { Writable } from 'node:stream'
import { vi } from 'vitest'

const images = {
  upload:
    vi.fn<(folder: string, file: Buffer) => Promise<{ secure_url: string; public_id: string }>>(),
  destroy: vi.fn<(publicID: string) => Promise<{ result: string }>>()
}

const ResetCloudinary = () => {
  let count = 0
  images.upload.mockReset().mockImplementation(async (folder) => {
    count += 1
    return {
      secure_url: `http://images.test/${folder}/${count}.png`,
      public_id: `${folder}/${count}`
    }
  })
  images.destroy.mockReset().mockResolvedValue({ result: 'ok' })

  vi.spyOn(cloudinary.uploader, 'destroy').mockImplementation(((publicID: string) =>
    images.destroy(publicID)) as never)
  vi.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(((
    options: { folder: string },
    callback: (error?: unknown, result?: unknown) => void
  ) => {
    const chunks: Buffer[] = []
    return new Writable({
      write: (chunk, _encoding, done) => {
        chunks.push(Buffer.from(chunk))
        done()
      },
      final: (done) => {
        images.upload(options.folder, Buffer.concat(chunks)).then(
          (result) => callback(undefined, result),
          (error) => callback(error)
        )
        done()
      }
    })
  }) as never)
}

export { images, ResetCloudinary }
