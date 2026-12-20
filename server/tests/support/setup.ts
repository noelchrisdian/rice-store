import './database.ts'
import mongoose from 'mongoose'
import { afterAll, beforeAll, beforeEach, vi } from 'vitest'

import { GetIO } from '../../src/shared/service/socket_io.service.ts'
import { ResetCloudinary } from './cloudinary.ts'
import { ResetEvents } from './events.ts'
import { ResetMidtrans } from './midtrans.ts'

beforeAll(async () => {
  await import('../../src/app.ts')
  await mongoose.connection.asPromise()
  if (mongoose.connection.host !== '127.0.0.1') {
    throw new Error(`Tests must use a local database, not ${mongoose.connection.host}`)
  }
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
})

beforeEach(async () => {
  vi.useRealTimers()
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany()))
  ResetCloudinary()
  ResetEvents()
  ResetMidtrans()
})

afterAll(async () => {
  await GetIO().close()
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
