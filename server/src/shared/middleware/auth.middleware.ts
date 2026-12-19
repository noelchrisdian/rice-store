import type { NextFunction, Response } from 'express'
import jwt from 'jsonwebtoken'

import type { UserAuthentication, UserRequest } from '../types/user.type.ts'
import { JWT_SECRET } from '../../core/config.ts'
import { ErrorResponse } from '../error/error_response.ts'

const Authenticated = async (req: UserRequest, _res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.token
    if (!token) throw new ErrorResponse(401, 'Authentication failed, please sign in again')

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
  if (req?.user?.role === role) {
    return next()
  }

  throw new ErrorResponse(403, `Only ${role === 'admin' ? 'administrators' : 'customers'}`)
}

export { Authenticated, Authorize }
