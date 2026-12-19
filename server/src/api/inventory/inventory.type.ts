import type { InferSchemaType } from 'mongoose'
import { z } from 'zod'

import type { InventorySchemaModel } from './inventory.model.ts'
import type { Page } from '../../shared/types/pagination.type.ts'
import { InventorySchema } from './inventory.schema.ts'

type Inventory = InferSchemaType<typeof InventorySchemaModel>
type InventoryRequest = z.infer<typeof InventorySchema>

type InventoryPaginationResponse = {
  inventories: Inventory[]
  meta: Page
}

export type { Inventory, InventoryRequest, InventoryPaginationResponse }
