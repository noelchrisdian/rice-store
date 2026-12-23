import { z } from 'zod'

import { ObjectIdSchema } from '../../shared/types/id_schema.type.ts'

const OrderSchema = z.object({ address: ObjectIdSchema }).strict()

export { OrderSchema }
