import { Router } from 'express'

import {
  CreateInventory,
  FindInventory,
  GetInventories,
  UpdateInventory
} from './inventory.controller.ts'

const router: Router = Router()

router
  .get('/:productId/inventories', GetInventories)
  .post('/:productId/inventories', CreateInventory)
  .get('/:productId/inventories/:inventoryId', FindInventory)
  .put('/:productId/inventories/:inventoryId', UpdateInventory)

export { router }
