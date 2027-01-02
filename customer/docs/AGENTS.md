# Customer app coding guide

Scope: `customer/`, the shop for buyers. Paths are relative to `customer/` unless they start with `client/` or `server/`.

Labels:

- **Rule**: decided by the owner. Follow it.
- **Proposed**: waiting for the owner. Ask before you write code that depends on it.

## Which file to read

- [LEGACY.md](LEGACY.md): when you rebuild a page, to see what the old page does and which defects it has.
- [server/docs/specs/](../../server/docs/specs/): before you work on addresses, checkout, product photos or reviews.

## One page at a time

**Rule** (owner, 2026-12-25): work on one page, so that the owner can check and change it easily.

1. Write a short specification in `docs/specs/<name>_page.md`. Wait for the approval of the owner before you write code.
2. Build only that page, and the shared parts that it needs.
3. Check it, and send pictures of phone and desktop.
4. Change it until the owner approves it. Then ask for the next page.

## Stack

| Area | Use |
| --- | --- |
| Routing | React Router 8, framework mode, `ssr: false` |
| Interface | HeroUI 3, Tailwind CSS 4, lucide-react |
| Validation | Zod 4 |
| Dates | dayjs |
| Map | Leaflet with react-leaflet |
| Photo carousel and viewer, product and review rows | Swiper |
| Server data | Loaders and actions of React Router, with TanStack Query as the cache |
| API requests | `fetch` |

These libraries changed much in their last major versions, so read the current documentation before you use a part for the first time:

- React Router: `node_modules/react-router/docs/`, which matches the installed version. Use the parts marked `framework`.
- HeroUI: `https://heroui.com/llms-raw.mdx/react/components/<name>`, for example `date-picker`. The list is in `https://heroui.com/react/llms.txt`.

**Rule**: use the HeroUI component if one exists. If not, use an existing library for a complex part, such as Swiper for the photo carousel and viewer, and build a simple part ourselves.

## Structure

**Rule**:

```
customer/
├── app/
│   ├── root.tsx                 HTML page, fonts, loading screen, error page
│   ├── routes.ts                all URLs
│   ├── app.css                  Tailwind, HeroUI and design tokens
│   ├── api/                     requests to the server, one folder for each server module
│   │   └── order/
│   │       ├── order.api.ts     request functions and queries
│   │       ├── order.schema.ts  Zod schemas for forms
│   │       └── order.type.ts    types of the replies
│   ├── pages/                   one folder for each page
│   │   └── cart/
│   │       ├── cart.page.tsx    route file: data, state and page
│   │       └── item.section.tsx a part of this page
│   └── shared/
│       ├── components/          parts that two or more pages use
│       ├── layouts/             page frames, and the session check
│       ├── types/
│       └── utils/
├── docs/
└── public/
```

- `api/` has these modules: `address`, `auth`, `cart`, `order`, `product`, `review`, `user`.
- File names are `snake_case` with a category suffix, as in the server: `price.utils.ts`, `shop.layout.tsx`. Files in `shared/components/` have no suffix: `back_button.tsx`.
- Move a section to `shared/components/` when a second page needs it.
- Import with `~/` from another folder, such as `~/shared/utils/price.utils`, and with `./` from the same folder. Do not write the file extension.
- Put functions that are not components in `.ts` files. During development, the fast refresh treats every function with a capital first letter in a `.tsx` file as a component.

## URLs

**Rule** (owner, 2026-12-27): page URLs are in Indonesian, because buyers see them. The exception is `/checkout`, which is more familiar to buyers (owner, 2026-12-29). File names, code and the API of the server stay in English.

| Page | URL |
| --- | --- |
| Home | `/`, products at `/#produk` |
| Product | `/produk/<slug>` |
| Sign-in, sign-up | `/masuk`, `/daftar`. `?lanjut=<path>` is the page to open after signing in |
| Cart | `/keranjang` |
| Checkout | `/checkout` |
| Orders, one order, invoice | `/pesanan`, `/pesanan/<id>`, `/pesanan/<id>/invoice` |
| Payment result | `/pesanan/konfirmasi?order_id=<order ID>` |
| Account | `/akun` |
| FAQ, terms, privacy | `/faq`, `/syarat-dan-ketentuan`, `/kebijakan-privasi` |

The server has two of these page URLs in `server/src/api/order/order.utils.ts`, for the links from Midtrans: `/pesanan/konfirmasi` and `/produk/<slug>`. If you change them here, change them there too.

## Principles

- **Rule**: keep it simple (KISS). Use the ponytail skill when you write code.
- **Rule**: do not repeat logic (DRY), but do not abstract early. Make a separate function or constant only when it is used two or more times.
- **Rule**: write a one-line check or call in place, even if it repeats. Do not make a function that only wraps or renames it.
- **Rule**: no code comments. Use clear names, and put reasons in these documents.
- **Rule**: code is in English. Text that users see is in Indonesian.
- **Rule**: use dayjs for date formatting, arithmetic and differences. `new Date()` is fine for the current time.

## Names

- **Rule**: PascalCase for all functions, including event handlers and functions inside components: `CreateOrder`, `HandleSubmit`. Also for components, types and Zod schemas.
- **Rule**: camelCase for variables. `SCREAMING_SNAKE_CASE` for constants.
- **Rule**: name booleans, and functions that return them, for the state, without `is` or `has`: `loading`, `paid`.

Names that a library fixes stay as they are:

| Name | Reason |
| --- | --- |
| `useCart` and other hooks | React finds hooks by the prefix `use` |
| `clientLoader`, `clientAction`, `clientMiddleware`, `links`, `meta` | React Router reads these exports |
| `isRequired`, `isDisabled`, `onPress` | Properties of HeroUI |
| `onSelect` and other callback properties of our components | The usual form in React. The function that you pass has a PascalCase name: `onSelect={HandleSelect}` |

## Imports

**Rule**: as in the server.

1. Two groups with a blank line between them: first packages, then our own files.
2. In each group, `import type` lines first, then the other imports.
3. Sort the lines from A to Z by the first imported name. Sort the names inside the braces too.
4. Use `import type` when all the imported names are types.
5. Imports without a name, such as a CSS file, go last.

```tsx
import type { ReactNode } from 'react'
import { Button } from '@heroui/react'
import { ShoppingBag } from 'lucide-react'
import { useFetcher } from 'react-router'

import type { CartItem } from '~/api/cart/cart.type'
import type { Route } from './+types/cart.page'
import { FormatPrice } from '~/shared/utils/price.utils'
import { GetCart } from '~/api/cart/cart.api'
import { ItemSection } from './item.section'
```

## Exports

**Rule**: all exports are at the end of the file. First `export type { … }`, then one `export { … }` block. Sort each block from A to Z.

React Router needs a default export in route files and layouts. Put it last in the same block:

```tsx
export { clientAction, clientLoader, ErrorBoundary, CartPage as default }
```

`routes.ts` and the configuration files use `export default`, because their tools need it.

## Format

**Rule**: as in the server. 2 spaces, single quotes, no semicolons, no trailing commas, lines up to 100 characters. Write functions as arrow functions: `const FormatPrice = (price: number): string => …`.

## Types

- **Rule**: use `type`, not `interface`.
- Use the generated `Route` types for loader data, parameters and actions: `import type { Route } from './+types/cart.page'`.
- Get form types from the schema with `z.infer`.
- Dates in API replies are text, so their type is `string`.
- A product inside an order can be `null`, because an admin can delete it.

## Data

**Rule**: request functions are only in `api/`. Pages do not call `fetch`.

**Rule**, the cache:

- Load the data of a page in `clientLoader`, with `queryClient.query(CartQuery())`. The page reads only `loaderData`. Do not use `useQuery` or `useMutation`.
- Write each query once in `api/<module>/<module>.api.ts` with `queryOptions`. One key always has one shape of data: `['products']` for the list and `['products', slug]` for one product.
- For a loading view in a part of the page, return the promise from `clientLoader` and use `Suspense` with `Await`. `HydrateFallback` is possible only in `root.tsx`.
- Data is fresh for 60 seconds. Use `staleTime: 0` where old data can cost the buyer money or confuse them: checkout, the payment result and an unpaid order.
- Change data in `clientAction`, then `await queryClient.invalidateQueries({ queryKey: ['cart'] })` for all data that changed. For example, a new order changes the cart, the orders and the products. React Router then loads the page data again.
- Call `queryClient.clear()` after sign-in and sign-out, so that a buyer never sees the data of another person.

**Rule**, the pages (owner, 2026-12-27):

- Use `useFetcher` when the buyer stays on the page, such as a new quantity in the cart.
- `root.tsx` has the `ErrorBoundary` for the complete app, with a separate text for a 404.
- Return validation errors from the action with `data({ errors }, { status: 400 })`. With this status, React Router does not load the page data again.

**Proposed**, the pages:

- Filters and page numbers are in the URL.

**Rule**: protect pages with `clientMiddleware` in their layout. A loader of a parent route does not protect its child routes, because React Router runs them at the same time.

`root.tsx` also runs during the build, without a browser. Use `window` there only inside effects and event handlers.

## Validation

- **Rule**: validate forms with Zod. Use the same limits as the server schema, with Indonesian messages.
- **Rule**: put `.trim()` before `.min(…)` for names, addresses and review comments, as in the server.
- Send only the fields that the server schema has. The server rejects unknown fields with a 400.

## Server contract

The base for each module is `server/src/api/<module>/`. The router file has the URLs, the schema file has the body.

- **Replies**: `{ data, code, message }`. `GET /me` is different: it returns `{ id, role }` directly.
- **Session**: an httpOnly cookie that ends after 6 hours. Send every request with cookies. A 401 means that nobody is signed in. An admin can sign in with the same endpoint, but this app is only for the role `customer`.
- **Errors**: messages about orders and payment are in Indonesian and can be shown directly. Other messages are uppercase English codes. Check the HTTP status first, and the text only if the status is not sufficient.
- **Request limits** for each IP address in 15 minutes: 300 in total, 50 cart changes, 10 for sign-in and sign-up together. Join fast clicks on plus and minus into one request.
- **Development address**: the server accepts writes only from the address in its setting `CLIENT_URL`, which is `http://localhost:5173` on your computer. Set `strictPort` in the Vite configuration, so that the app does not start on another port.
- **Product URL**: use the `slug`. Reviews of an order use the product ID.
- **Product photos**: use `images`. The first is the main photo. Some replies still have the old `image`; ignore it.
- **Sizes**: a product has `sizes` with `weightPerUnit`, `price` and `stock` (packages), and one shared `stockKg`. Each cart request needs `{ product, weightPerUnit, quantity }` for each line. `DescribeCart` calculates the limit of each cart line.
- **Checkout**: `POST /customers/orders` needs `{ address, paymentMethod, total }`. `paymentMethod` is `qris`, `gopay`, `shopeepay`, `bca`, `bri`, `bni`, `mandiri` or `cod`. `total` is the amount that the buyer sees, rice and fee. A 409 means that it changed: load the cart and the addresses again. Preselect the default address. The server does not choose one.
- **COD**: the reply has only `orderID`. The payment status stays `pending` until the delivery, so check `payment.method` before you show "Menunggu pembayaran". The buyer can cancel until the order is shipped.
- **Payment**: the reply to checkout has the link to the payment page in `snap.redirect_url`. The order keeps it in `payment.url`, so the buyer can pay later. An unpaid order expires at `payment.expiryTime`, 24 hours after the order. Cancelling puts the rice back into the cart, expiring does not.
- **Payment return URL**: Midtrans sends the buyer to `/pesanan/konfirmasi?order_id=<order ID>`. The server sets this path.
- **Shipping fee**: `GET /customers/addresses` has the `distance` in km and the `fee` of each address. An order has it in `shipping.fee`. It is not part of `totalPrice`, so the buyer pays `totalPrice + shipping.fee`. Do not calculate it in the app.
- **Order lines**: use the `name`, `price` and `weightPerUnit` of the line, not of the product.
- **Delivery address of an order**: `shipping.address`. Do not use the saved address.
