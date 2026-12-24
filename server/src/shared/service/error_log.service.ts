import { model, Schema } from 'mongoose'
import { randomUUID } from 'node:crypto'

const CODE = /^ +at (?:async )?(?:([^\n(]+) \()?[^\n(]*[\\/](src[\\/][^\n]+\.ts:\d+)/gm

type ErrorContext = {
  status?: number
  method?: string
  route?: string
  user?: string
  source?: string
  reference?: string
}

const ErrorLogSchemaModel = new Schema(
  {
    errorID: { type: String, required: true },
    message: String,
    stack: String,
    function: String,
    location: String,
    status: Number,
    method: String,
    route: String,
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    source: String,
    reference: String
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

ErrorLogSchemaModel.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 })

const ErrorLogModel = model('ErrorLog', ErrorLogSchemaModel)

const logged = new WeakMap<object, string>()

const LogError = (error: unknown, context: ErrorContext = {}): string => {
  const known = logged.get(error as object)
  if (known) return known

  const { message, stack, cause } = (error ?? {}) as Partial<Error>
  const lines = [...(stack ?? '').matchAll(CODE)]
  const entry = {
    errorID: randomUUID().slice(0, 8),
    message: `${message ?? error}${cause instanceof Error ? `: ${cause.message}` : ''}`,
    stack,
    function: lines.find(([, name]) => name)?.[1],
    location: lines[0]?.[2],
    ...context
  }
  if (error instanceof Object) logged.set(error, entry.errorID)

  console.error(JSON.stringify({ level: 'error', ...entry }))
  ErrorLogModel.create(entry).catch((saveError) =>
    console.error(`FAILED TO SAVE ERROR LOG (${entry.errorID}) : ${saveError}`)
  )

  return entry.errorID
}

const HandleCrash = (error: unknown): void => {
  LogError(error, { source: 'CRASH' })
  setTimeout(() => process.exit(1), 2000)
}

export { ErrorLogModel, HandleCrash, LogError }
