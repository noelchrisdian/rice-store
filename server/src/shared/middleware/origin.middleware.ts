import type { NextFunction, Request, Response } from 'express'

import { CLIENT_ORIGIN } from '../../core/config.ts'
import { ErrorResponse } from '../error/error_response.ts'

const VerifyOrigin = (req: Request, _res: Response, next: NextFunction) => {
  const { origin } = req.headers
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && origin !== CLIENT_ORIGIN) {
    throw new ErrorResponse(403, 'ORIGIN NOT ALLOWED')
  }

  next()
}

export { VerifyOrigin }
