import mongoose from 'mongoose'

import { DB_URL } from './config.ts'
import { LogError } from '../shared/service/error_log.service.ts'

const ConnectDB = async () => {
  const connection = mongoose.connection

  connection.on('open', (_) => {
    console.log('Database connected')
  })

  connection.on('error', (error) => {
    LogError(error, { source: 'DATABASE' })
  })

  try {
    if (!DB_URL) {
      throw new Error('DB_URL is not defined')
    }

    await mongoose.connect(DB_URL)
  } catch (error) {
    LogError(error, { source: 'DATABASE' })
    process.exit(1)
  }
}

export { ConnectDB }
