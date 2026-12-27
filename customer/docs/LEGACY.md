# Old client record

This file describes the old client in `client/`, read at commit `e5d3d0f` on 2026-12-25. Use it to learn what the old app does. It is a record, not a rule for the new app: the rules are in [AGENTS.md](AGENTS.md).

Paths are relative to `client/src/` unless they start with `client/`, `customer/` or `server/`. Admin pages are not described, because the admin app is separate work.

## Old tech stack

| Area | Used |
| --- | --- |
| Core | React 19, JavaScript, Vite 7 with SWC, pnpm |
| Routing | React Router 7 as a library (`createBrowserRouter` with loaders) |
| Server data | TanStack Query 5, Axios |
| UI | Ant Design 5, Tailwind CSS 4, lucide-react, Swiper, Sonner (toasts), respinner (spinners) |
| Forms | Ant Design Form, Zod 4 |
| Other | dayjs, Midtrans Snap (sandbox script in `client/index.html`) |
| Not used by customer pages | socket.io-client, use-debounce |
| Installed but not imported | `@ant-design/icons`, `@tanstack/react-table` |

Environment variables: `VITE_API_URL`, `VITE_MIDTRANS_CLIENT_KEY`. There are no tests.

## Old structure

```
client/src/
├── main.jsx       providers and router
├── index.css      design tokens, Ant Design and Swiper overrides
├── routes/        route objects, loaders, role guards
├── layouts/       auth and form wrappers
├── components/    shared components
├── pages/         one folder for each page
├── services/      API calls and Zod schemas, one file for each domain
└── utils/         formatting, session, upload checks
```

A page is one entry file with several section files. The entry holds the data and state. The sections get props.

Three parts are in the wrong area: the customer profile form is in `pages/admin/users/`, the invoice for both roles is in `pages/customer/orders/`, and the customer order page imports `CustomerSection` from `pages/admin/orders/detail/`.

## Old conventions

**Code**

- File names are lowercase. Components are `PascalCase`. Handlers are `handle…`.
- One `export { … }` block at the end of each file. No default exports.
- Relative imports without an alias, roughly sorted by the imported name.
- Tabs in `.jsx`, 4 spaces in `services/` and `utils/`. No formatter.
- Code is in English. Text for users is in Indonesian.

**Data**

- A route loader fetches first. Some pages pass the result to `useQuery` as `initialData`, and others use only the loader.
- A service returns the reply body `{ data, code, message }`. The caller reads `.data`.
- Filters and pagination are in the URL: `page`, `limit`, `status`, `range`.
- A write uses `mutateAsync` in `try`/`catch`, then shows a toast. The code compares the server message with a text to choose the Indonesian message.
- A 404 from the API becomes `new Response('Not Found', { status: 404 })`, and `errorElement` shows the 404 page. Only the product and order detail routes do this.

**Session**

- The server sets an httpOnly cookie. `getSession` calls `GET /me` and returns `null` for a 401.
- A parent loader protects the customer routes: no session goes to `/sign-in`, and an admin goes to `/admin`.

**Forms**

- Ant Design checks required fields. Then Zod `safeParseAsync` checks the values, and `form.setFields` shows the errors.
- A form with an image sends `FormData`.
- Sign-in and sign-up show a fixed `+62` prefix. The profile form expects the full number with `+62`.

**Styling**

- Colors are CSS variables that Tailwind uses: green `#3D6F2E`, cream `#FDFCF8`, dark green text `#1A2E1A`.
- Fonts: Manrope for text, DM Serif Display for headings.
- Classes with `!` override Ant Design.
- `lg:` is the main breakpoint. The navbar renders twice: top on desktop, bottom on phones.

**Copied code**: the Snap payment call is in 3 files. The modal style and the button classes are in many files. The colors of the order status are in 3 files.

## Old pages

| URL | Access | Behavior |
| --- | --- | --- |
| `/` | Public | Hero, 3 benefits, product carousel, review carousel. Hides products without stock. Shows a sign-up banner when nobody is signed in |
| `/products/:id` | Public | Photo, price, rating, description, reviews, cooking guide. Adding to the cart without a customer session opens a "sign in" window. Desktop has a quantity control. Phones always add 1 |
| `/sign-in` | Public | Phone number and password. A signed-in user goes to the home page of their role |
| `/sign-up` | Public | Name, phone number, email, password, address, optional photo. Then goes to `/sign-in` |
| `/cart` | Customer | Changes quantities immediately and restores them after an error. Quantity 1 minus 1 asks to remove the item. "Bayar" creates the order and opens Midtrans Snap. There is no checkout page |
| `/orders/confirmation?order_id=` | Customer | Payment result. A paid order links to its details. A pending order can be paid again or cancelled |
| `/orders` | Customer | Order cards with status and date filters, and pagination |
| `/orders/:id` | Customer | Status, items, payment, address, delivery, seller. A pending order has a "pay now" bar. A delivered order has a review form for each product that has no review |
| `/orders/:id/invoice` | Customer | Invoice with a print button (`window.print()`) |
| `/account` | Customer | Name, photo, link to the profile form, sign out |
| `/account/change-profile` | Customer | Name, phone number, email, address, photo, optional new password |
| `*` | Public | 404 page |

Not reachable: `pages/password/` has three pages for a password reset. They have no route, they import four functions that do not exist in `services/auth.js`, and the server has no reset endpoint.

### Order status text

The payment status comes first. The shipping status counts only for a paid order. The code is in `utils/order.js`.

| Payment status | Shipping status | Text |
| --- | --- | --- |
| `pending` | Any | Belum Lunas |
| `deny`, `cancel`, `expire`, `failure` | Any | Dibatalkan |
| `settlement`, `capture` | `processing` | Diproses |
| `settlement`, `capture` | `shipped` | Dikirim |
| `settlement`, `capture` | `delivered` | Telah Diterima |

The filter of the order list sends `pending`, `failed`, `processing`, `shipped` or `delivered` as `status`, and `today`, `7d`, `30d` or `90d` as `range`.

## Old files

### Entry, routes and layouts

| File | Purpose |
| --- | --- |
| `main.jsx` | Starts the app with TanStack Query, the Ant Design theme and locale, the router and the toasts |
| `index.css` | Color, font and radius tokens, and overrides for Ant Design and Swiper |
| `routes/index.jsx` | Joins the customer and admin routes. Adds sign-in, sign-up and the 404 page |
| `routes/customer.jsx` | Customer routes, their loaders and the role check |
| `layouts/auth.jsx` | Split screen for sign-in and sign-up |
| `layouts/form.jsx` | Back button and page wrapper. Only admin forms use it |

### Components

| File | Purpose |
| --- | --- |
| `components/back.jsx` | Fixed round back button |
| `components/footer.jsx` | Footer. The social links go to the home pages of Facebook, Instagram and X, not to the store |
| `components/loader.jsx` | Full-screen spinner. Only admin pages use it |
| `components/scroll.jsx` | Scrolls to the element in the URL hash, for `/#product` |
| `components/navbar/navbar.jsx` | Loads the session, cart and user. Shows the navbar of the role, or a sign-in button |
| `components/navbar/customer.jsx` | Links to home, cart with the item count, orders and account |

### Pages

| File | Purpose |
| --- | --- |
| `pages/404.jsx` | Not found page. Its link goes to the home page of the role |
| `pages/login/form.jsx` | Sign-in form |
| `pages/register/form.jsx` | Sign-up form |
| `pages/password/forgot.jsx`, `sent.jsx`, `change.jsx` | Password reset, not reachable |
| `pages/customer/home/index.jsx` | Entry of the home page |
| `pages/customer/home/hero.jsx` | Hero text and photo |
| `pages/customer/home/benefit.jsx` | Three fixed benefits |
| `pages/customer/home/product.jsx` | Product carousel |
| `pages/customer/home/review.jsx` | Review carousel that moves automatically |
| `pages/customer/home/register.jsx` | Sign-up banner |
| `pages/customer/product/detail.jsx` | Entry of the product page, and the add-to-cart logic |
| `pages/customer/product/card.jsx` | Desktop order box with quantity and subtotal |
| `pages/customer/product/description.jsx` | Name, rating, price, description, and three fixed claims |
| `pages/customer/product/review.jsx` | Rating totals and the newest reviews |
| `pages/customer/product/cooking.jsx` | Fixed cooking guide in 4 steps |
| `pages/customer/product/modal.jsx` | Two windows: "added to the cart" and "sign in first" |
| `pages/customer/cart/cart.jsx` | Entry of the cart, quantity logic, order creation, Snap payment |
| `pages/customer/cart/item.jsx` | Item list, total and pay button |
| `pages/customer/cart/empty.jsx` | Empty cart |
| `pages/customer/cart/modal.jsx` | Question before an item is removed |
| `pages/customer/checkout.jsx` | The payment result page, not a checkout page |
| `pages/customer/orders/index.jsx` | Entry of the order list, and the empty state |
| `pages/customer/orders/filter.jsx` | Status and date filters |
| `pages/customer/orders/orders.jsx` | Order cards and pagination |
| `pages/customer/orders/invoice.jsx` | Invoice for customers and admins. The store address and contact are fixed text |
| `pages/customer/orders/detail/detail.jsx` | Entry of the order page, review submission, Snap payment |
| `pages/customer/orders/detail/alert.jsx` | "Pay now" bar while the order can be paid |
| `pages/customer/orders/detail/item.jsx` | Products of the order, and the review button |
| `pages/customer/orders/detail/payment.jsx` | Total, payment status and date |
| `pages/customer/orders/detail/delivery.jsx` | Courier, tracking number, fee, dates and proof photo |
| `pages/customer/orders/detail/seller.jsx` | Fixed store address |
| `pages/customer/orders/detail/form.jsx` | Review form: stars and comment |
| `pages/customer/orders/detail/customer.jsx` | Not used, and its icon imports are missing |
| `pages/customer/settings.jsx` | Account menu |
| `pages/admin/users/edit.jsx` | Profile logic for both roles |
| `pages/admin/users/form.jsx` | Profile fields for both roles |
| `pages/admin/orders/detail/customer.jsx` | Contact and address of the buyer, for both roles |

### Services

| File | Purpose |
| --- | --- |
| `services/auth.js` | Sign in, sign out, sign up. `reset` calls an endpoint that does not exist |
| `services/carts.js` | Read the cart, add an item, change a quantity (0 removes the item) |
| `services/orders.js` | Customer: list, detail, create, cancel. `createInvoice` is not used |
| `services/products.js` | Customer: `getGlobalProducts`, `getGlobalProduct` |
| `services/reviews.js` | Customer: home reviews, product reviews, create a review |
| `services/users.js` | Customer: read and update the profile |

### Utils

| File | Purpose |
| --- | --- |
| `utils/axios.js` | `getSession`, and two Axios instances with the same settings: cookies on, 15-second timeout |
| `utils/date.js` | Indonesian date, with or without time |
| `utils/price.js` | Rupiah format, and whole-number input for admin forms |
| `utils/percentage.js` | Percentage for the rating bars |
| `utils/order.js` | Payment and order status text |
| `utils/logout.js` | Signs out, clears the query cache, goes to `/` |
| `utils/upload.js` | Accepts JPEG, PNG and WebP up to 4 MB |

## Differences from the server

The old client does not match the server on this branch. What the new app must follow is in [AGENTS.md](AGENTS.md#server-contract).

| Subject | Old client | Server now |
| --- | --- | --- |
| Checkout | `POST /customers/orders` without a body | Needs `{ "address": "<address ID>" }`. The client preselects the default address |
| Addresses | One text field on the user | `/customers/addresses`: up to 10, with a map position, at most 10 km from the store |
| Sign-up and profile | Send `address` | Reject it with a 400 |
| Product URL | `/products/:id` | `GET /products/:slug` and `GET /products/:slug/reviews` |
| Product photos | `image` | `images`, up to 5. The first is the main photo. Do not use the old `image` |
| Reviews | Stars and comment | Also up to 3 photos, in the `images` field of `FormData` |
| Address of an order | `user.address` | `shipping.address`, with recipient, phone number, position and notes |
| Delivery | Always a courier | `shipping.deliveryMethod`: `self-delivery` has no courier or tracking number. Older orders have no method |

## Old defects

"Tested" means that a command confirmed it. "Read" means that it comes only from the code.

| Defect | Where | Evidence |
| --- | --- | --- |
| The production build drops the Google Fonts, so Manrope and DM Serif Display do not load | `index.css` | Tested |
| `font-heading` and the `tracking-…` classes have no effect | `index.css` | Tested in the built CSS |
| An unpaid order shows the current time as its payment date | `pages/customer/orders/detail/payment.jsx` | Tested |
| Each cart change refreshes every query, because of the old `invalidateQueries([…])` syntax | `pages/customer/cart/cart.jsx` | Tested |
| All JavaScript is one file of 1.8 MB (563 kB compressed). The unused `client/public/Hero 3.jpg` is 16 MB | Build | Tested |
| The order page first shows empty data, because the loader and the query return different shapes | `pages/customer/orders/detail/detail.jsx` | Read |
| The payment result page is empty for a cancelled, expired or unknown order, and while it loads | `pages/customer/checkout.jsx` | Read |
| After a payment on the payment result page, nothing loads the new status | `pages/customer/checkout.jsx` | Read |
| If the payment token is missing, the cart shows a warning but still opens Snap | `pages/customer/cart/cart.jsx` | Read |
| A pending payment shows the "failed" icon | `pages/customer/orders/detail/payment.jsx` | Read |
| An API error on most routes shows the default error screen of React Router | `routes/customer.jsx` | Read |
| Icon buttons have no accessible name, and many photos have no `alt` | Navbar, cart, home, reviews | Read |
| Every product shows the same claims: "100% Organik", no pesticides, and a stable glycemic index | `pages/customer/product/description.jsx`, `pages/customer/home/benefit.jsx` | Read |
