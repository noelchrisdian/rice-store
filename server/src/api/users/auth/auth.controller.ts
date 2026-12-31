import type { NextFunction, Request, Response } from 'express'

import type { UserRequest } from '../../../shared/types/user.type.ts'
import { NODE_ENV } from '../../../core/config.ts'
import { SendSuccess } from '../../../shared/utils/response.utils.ts'
import {
  SignInHelper,
  SignUpHelper,
  UpdatePasswordHelper,
  UpdateUserHelper
} from './auth.helper.ts'
import { SignInSchema, UpdatePasswordSchema, UpdateUserSchema, UserSchema } from '../user.schema.ts'
import { ValidationInput } from '../../../shared/utils/input_validation.utils.ts'

const SignIn = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(SignInSchema, req.body)
    const { token, user } = await SignInHelper(data)

    res.cookie('token', token, {
      httpOnly: true,
      secure: NODE_ENV === 'production',
      sameSite: NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 6 * 60 * 60 * 1000
    })

    SendSuccess(
      res,
      {
        name: user.name,
        role: user.role,
        avatar: {
          imageURL: user.avatar?.imageURL
        }
      },
      'Sign in successful'
    )
  } catch (error) {
    next(error)
  }
}

const SignOut = async (_req: Request, res: Response) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: NODE_ENV === 'production',
    sameSite: NODE_ENV === 'production' ? 'none' : 'lax'
  })

  SendSuccess(res, {}, 'Sign out successful')
}

const SignUp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(UserSchema, req.body)
    const user = await SignUpHelper(data, req.file)
    SendSuccess(res, user, 'Sign up successful', 201)
  } catch (error) {
    next(error)
  }
}

const UpdatePassword = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(UpdatePasswordSchema, req.body)
    await UpdatePasswordHelper(data, req.user!)
    SendSuccess(res, {}, 'Password has been updated')
  } catch (error) {
    next(error)
  }
}

const UpdateUser = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const data = await ValidationInput(UpdateUserSchema, req.body)
    const user = await UpdateUserHelper(data, req.user!, req.file)
    SendSuccess(res, user, `User ${user.name} has been updated`)
  } catch (error) {
    next(error)
  }
}

export { SignIn, SignOut, SignUp, UpdatePassword, UpdateUser }
