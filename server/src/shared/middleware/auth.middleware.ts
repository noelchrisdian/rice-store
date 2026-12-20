import type { NextFunction, Response } from 'express'
import jwt from 'jsonwebtoken'

import type { UserAuthentication, UserRequest } from '../types/user.type.ts'
import { JWT_SECRET } from '../../core/config.ts'
import { ErrorResponse } from '../error/error_response.ts'

const Authenticated = async (req: UserRequest, _res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.token
    if (!token) throw new ErrorResponse(401, 'AUTHENTICATION FAILED, PLEASE SIGN IN AGAIN')

    const payload = jwt.verify(token, JWT_SECRET!) as UserAuthentication
    req.user = {
      id: payload.id,
      role: payload.role
    }

    next()
  } catch (error) {
    next(error)
  }
}

const Authorize = (role: string) => (req: UserRequest, _res: Response, next: NextFunction) => {
  if (req.user?.role === role) {
    return next()
  }

  throw new ErrorResponse(403, `ONLY ${role === 'admin' ? 'ADMINISTRATORS' : 'CUSTOMERS'}`)
}

export { Authenticated, Authorize }
