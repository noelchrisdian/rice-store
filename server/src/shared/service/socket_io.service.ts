import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'

import type { Server as HttpServer } from 'node:http'

import { JWT_SECRET } from '../../core/config.ts'

let io: Server | undefined

const InitializeWebsocket = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: ['http://localhost:5173', 'https://tokoberasad.up.railway.app'],
      methods: ['GET', 'POST'],
      credentials: true
    }
  })

  io?.on('connection', (socket) => {
    socket.on('join:admin', () => {
      const token = /(?:^|;\s*)token=([^;]+)/.exec(socket.request.headers.cookie ?? '')?.[1]
      if (!token) return

      try {
        const payload = jwt.verify(decodeURIComponent(token), JWT_SECRET!)
        if (typeof payload !== 'string' && payload.role === 'admin') socket.join('admin')
      } catch {
        // An invalid or expired token does not join the room
      }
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
