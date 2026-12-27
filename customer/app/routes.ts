import type { RouteConfig } from '@react-router/dev/routes'
import { index, layout } from '@react-router/dev/routes'

export default [
  layout('shared/layouts/shop.layout.tsx', [index('pages/home/home.page.tsx')])
] satisfies RouteConfig
