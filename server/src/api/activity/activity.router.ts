import { Router } from 'express'

import { GetActivities } from './activity.controller.ts'

const router: Router = Router()

router.get('/', GetActivities)

export { router }
