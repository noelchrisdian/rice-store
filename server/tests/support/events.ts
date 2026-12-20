import { vi } from 'vitest'

import { GetIO } from '../../src/shared/service/socket_io.service.ts'

const events: { room: string; name: string; data: { orderID: string; type: string } }[] = []

const ResetEvents = () => {
  events.length = 0
  vi.spyOn(GetIO(), 'to').mockImplementation(
    (room) =>
      ({
        emit: (name: string, data: { orderID: unknown; type: string }) => {
          events.push({
            room: String(room),
            name,
            data: { orderID: String(data.orderID), type: data.type }
          })
          return true
        }
      }) as unknown as ReturnType<ReturnType<typeof GetIO>['to']>
  )
}

export { events, ResetEvents }
