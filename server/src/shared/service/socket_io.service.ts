import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'

import type { Server as HttpServer } from 'node:http'

import { CLIENT_ORIGIN, JWT_SECRET } from '../../core/config.ts'

let io: Server | undefined

const InitializeWebsocket = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: CLIENT_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true
    }
  })

  io?.on('connection', (socket) => {
    socket.on('join:admin', () => {
      const { origin } = socket.request.headers
      if (origin && origin !== CLIENT_ORIGIN) return

      const token = /(?:^|;\s*)token=([^;]+)/.exec(socket.request.headers.cookie ?? '')?.[1]
      if (!token) return

      try {
        const payload = jwt.verify(decodeURIComponent(token), JWT_SECRET!)
        if (typeof payload !== 'string' && payload.role === 'admin') socket.join('admin')
      } catch {}
    })
  })

  return io
}

const GetIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized')
  }

  return io
}

export { GetIO, InitializeWebsocket }
