import type { ZodType } from 'zod'

import { ErrorResponse } from '../error/error_response.ts'

const ValidationInput = async <Input, Output>(
  schema: ZodType<Output, Input>,
  payload: Input
): Promise<Output> => {
  const parse = await schema.safeParseAsync(payload)
  if (!parse.success) {
    const errors = parse.error.issues.map((error) => error.message)
    throw new ErrorResponse(400, 'INVALID DATA TYPE', errors)
  }

  return parse.data
}

export { ValidationInput }
