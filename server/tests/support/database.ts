import { randomUUID } from 'node:crypto'
import { inject } from 'vitest'

const url = new URL(inject('mongoUri'))
url.pathname = `/test-${randomUUID()}`
process.env.DB_URL = url.href
