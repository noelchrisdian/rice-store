import type { NextFunction, Response } from 'express'
import { getReasonPhrase } from 'http-status-codes'
import { MulterError } from 'multer'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'

import type { UserRequest } from '../types/user.type.ts'
import { ErrorResponse } from '../error/error_response.ts'
import { LogError } from '../service/error_log.service.ts'

const Reply = (res: Response, status: number, message: string, errors?: string[]) => {
  return res.status(status).json({ data: null, code: status, message, errors })
}

const ErrorHandler = (err: unknown, req: UserRequest, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err)

  if (err instanceof ErrorResponse && err.status < 500) {
    return Reply(res, err.status, err.message, err.errors)
  }

  if (err instanceof jwt.JsonWebTokenError) {
    return Reply(res, 401, 'AUTHENTICATION FAILED, PLEASE SIGN IN AGAIN')
  }

  if (err instanceof MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? Reply(res, 413, 'FILE TOO LARGE')
      : Reply(res, 400, 'INVALID FILE UPLOAD')
  }

  if (err instanceof mongoose.mongo.MongoServerError && err.code === 11_000) {
    const [field = 'data'] = Object.keys(err.keyPattern ?? {})
    if (field === 'slug') return Reply(res, 400, 'PRODUCT NAME EXISTED')
    return Reply(res, 400, `${field.replace(/([A-Z])/g, ' $1').toUpperCase()} EXISTED`)
  }

  const status = (err as { status?: unknown } | null)?.status
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return Reply(res, status, getReasonPhrase(status).toUpperCase())
  }

  const { status: code, message } =
    err instanceof ErrorResponse ? err : new ErrorResponse(500, 'INTERNAL SERVER ERROR')
  const errorID = LogError(err, {
    status: code,
    method: req.method,
    route: req.originalUrl.split('?')[0],
    user: req.user?.id
  })
  return res.status(code).json({ data: null, code, message, errorID })
}

export { ErrorHandler }
