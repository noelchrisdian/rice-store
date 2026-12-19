import type { Request } from 'express'

type UserRole = 'admin' | 'customer'

type UserAuthentication = {
  id: string
  role: UserRole
}

interface UserRequest extends Request {
  user?: UserAuthentication
}

export type { UserAuthentication, UserRequest }
