import 'dotenv/config'
import type { Request, Response } from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { json, urlencoded } from 'express'
import { createServer } from 'http'

import type { UserRequest } from './shared/types/user.type.ts'
import { Authenticated, Authorize } from './shared/middleware/auth.middleware.ts'
import { ConnectDB } from './core/db.ts'
import { CLIENT_ORIGIN, PORT } from './core/config.ts'
import { ErrorHandler } from './shared/middleware/error_handler.middleware.ts'
import { HandleCrash } from './shared/service/error_log.service.ts'
import { InitializeWebsocket } from './shared/service/socket_io.service.ts'
import { Limiter } from './shared/middleware/limiter.middleware.ts'
import { MidtransWebhook } from './api/order/order.controller.ts'
import { router as AdminRouter } from './api/users/admin/admin.router.ts'
import { router as AuthRouter } from './api/users/auth/auth.router.ts'
import { router as CustomerRouter } from './api/users/customer/customer.router.ts'
import { router as GlobalRouter } from './api/users/global/global.router.ts'
import { StartImageCleanupJob } from './shared/service/image.service.ts'
import { StartOrderExpiryJob } from './api/order/order.helper.ts'
import { VerifyOrigin } from './shared/middleware/origin.middleware.ts'

const app = express()
const port = PORT

process.on('uncaughtException', HandleCrash)

const server = createServer(app)
InitializeWebsocket(server)

ConnectDB()

app
  .set('trust proxy', 1)
  .use(json())
  .use(urlencoded({ extended: true }))
  .use(express.static('public'))
  .use(cookieParser())
  .use(
    cors({
      origin: CLIENT_ORIGIN,
      credentials: true
    })
  )

app
  .get('/', (_req: Request, res: Response) => {
    res.send('Welcome to AD Rice Store API')
  })
  .get('/me', Authenticated, (req: UserRequest, res: Response) => {
    res.json({
      id: req.user!.id,
      role: req.user!.role
    })
  })

app.post('/midtrans-notification', MidtransWebhook)

app
  .use(Limiter)
  .use(VerifyOrigin)
  .use('/', AuthRouter)
  .use('/', GlobalRouter)
  .use('/admin', Authenticated, Authorize('admin'), AdminRouter)
  .use('/customers', Authenticated, Authorize('customer'), CustomerRouter)
  .use(ErrorHandler)

server.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`)
  StartOrderExpiryJob()
  StartImageCleanupJob()
})
