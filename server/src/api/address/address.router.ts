import { Router } from 'express'

import {
  CreateAddress,
  DeleteAddress,
  GetAddresses,
  SetDefaultAddress,
  UpdateAddress
} from './address.controller.ts'

const router: Router = Router()

router
  .get('/', GetAddresses)
  .post('/', CreateAddress)
  .patch('/:id', UpdateAddress)
  .patch('/:id/default', SetDefaultAddress)
  .delete('/:id', DeleteAddress)

export { router }
