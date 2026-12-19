import type { Response } from 'express'

const SendSuccess = <T>(res: Response, data: T, message: string, status: number = 200) => {
  return res.status(status).json({
    data,
    code: status,
    message
  })
}

export { SendSuccess }
