import type { RouteConfig } from '@react-router/dev/routes'
import { index, layout, route } from '@react-router/dev/routes'

export default [
  layout('shared/layouts/shop.layout.tsx', [index('pages/home/home.page.tsx')]),
  layout('shared/layouts/auth.layout.tsx', [route('masuk', 'pages/sign_in/sign_in.page.tsx')])
] satisfies RouteConfig
