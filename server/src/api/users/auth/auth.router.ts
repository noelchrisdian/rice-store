import { Router } from 'express'

import { Authenticated } from '../../../shared/middleware/auth.middleware.ts'
import { SignIn, SignOut, SignUp, UpdatePassword, UpdateUser } from './auth.controller.ts'
import { PasswordLimiter, SignInLimiter } from '../../../shared/middleware/limiter.middleware.ts'
import { upload } from '../../../shared/service/multer.service.ts'

const router: Router = Router()

router
  .post('/sign-in', SignInLimiter, SignIn)
  .post('/sign-out', SignOut)
  .post('/sign-up', SignInLimiter, upload.single('image'), SignUp)
  .put('/change-password', Authenticated, PasswordLimiter, UpdatePassword)
  .put('/change-profile', Authenticated, upload.single('image'), PasswordLimiter, UpdateUser)

export { router }
