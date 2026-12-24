import jwt from 'jsonwebtoken'
import type { AddressInfo } from 'node:net'

import { GetIO } from '../../src/shared/service/socket_io.service.ts'

type RequestOptions = {
  user?: { _id: unknown; role: string }
  body?: unknown
  headers?: Record<string, string>
}

let client = 0

const Request = async (method: string, path: string, options: RequestOptions = {}) => {
  const { user, body, headers } = options
  const { port } = (
    GetIO() as unknown as { httpServer: { address: () => AddressInfo } }
  ).httpServer.address()
  const raw = body instanceof FormData || typeof body === 'string'

  client++
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: {
      'x-forwarded-for': `10.${(client >> 16) & 255}.${(client >> 8) & 255}.${client & 255}`,
      ...(body !== undefined &&
        !(body instanceof FormData) && { 'content-type': 'application/json' }),
      ...(user && {
        cookie: `token=${jwt.sign({ id: String(user._id), role: user.role }, process.env.JWT_SECRET!, { expiresIn: '6h' })}`
      }),
      ...headers
    },
    ...(body !== undefined && { body: raw ? body : JSON.stringify(body) })
  })

  const text = await response.text()
  const json: any = response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text
  return { status: response.status, headers: response.headers, body: json }
}

const Form = (
  fields: Record<string, string>,
  image: File | null = new File(['image'], 'a.png', { type: 'image/png' })
) => {
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.append(name, value)
  if (image) form.append('image', image)
  return form
}

const ImagesForm = (fields: Record<string, string>, files: (string | File)[] = ['image']) => {
  const form = Form(fields, null)
  for (const file of files) {
    form.append(
      'images',
      typeof file === 'string' ? new File([file], 'a.png', { type: 'image/png' }) : file
    )
  }
  return form
}

export { Form, ImagesForm, Request }
