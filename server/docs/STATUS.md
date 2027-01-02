# Status

Project progress only. Decisions, findings and open questions are in [ADR.md](ADR.md).

Last update: 2027-01-02. Branch: `client-customer-rebuild`.

## Progress

| Stage | State |
| --- | --- |
| Analyze `cart`, `inventory`, `order` and their dependencies | Done |
| Audit the reference modules | Done by reading, type check and offline probes |
| Owner review | Done |
| Record decisions in `ADR.md` | Done |
| Update `AGENTS.md` with the accepted decisions | Done |
| Application code changes | Done and tested locally. Deployment not confirmed |
| Migrate `product` to TypeScript | Done |
| Migrate `review` to TypeScript | Done |
| Migrate `users` and `app` to TypeScript | Done. The server has no `.js` files |

## Approved work

| Work | Source | State |
| --- | --- | --- |
| Remove the old convention `.txt` file | ADR-001 | Done by the owner |
| Fix the broken `id_schema` imports and ID validation | F-01, X-03 | Done |
| Hash the password on profile update | X-01 | Done |
| Remove the password from responses | X-02 | Done |
| Use one error class, map library errors, log unknown errors | ADR-002 | Done |
| Cancel Snap sessions, add the expiry job, flag late payments | ADR-004 | Done |
| Move Midtrans calls and emits out of the transaction block | F-13 | Done |
| Authenticate the admin socket room | F-05 | Done |
| Store name, price and weight on the order line | ADR-005 (F-08) | Done |
| Block expired stock | ADR-006 | Done |
| Merge equal cart products, one cart for each user | F-09 | Done |
| Repair existing data: plain-text passwords, old order lines, duplicate carts | X-01, ADR-005, F-09 | Not needed. The database holds only test data (owner, 2026-12-19). The scripts were removed without a run on it |
| Reject a quantity above the stock in `AddItem` | ADR-007 | Done |
| Validate cart products and handle deleted products | F-07 | Done |
| Validate pagination | ADR-003 | Done |
| Reject empty values | F-11 | Done |
| Check the product in the inventory update | F-12 | Done |
| Fix the admin order and user list filters | X-04 | Done |
| Check the HTTP status in the client, not the text | F-15 | Done |
| Fix the type check errors; migrate `product.model` and `user.model` | F-14 | Done |
| Validate the product ID in the public routes | P-07 | Done |
| Remove the order from the webhook reply | P-04 | Done |
| Allow a retry after a denied payment, handle reversed payments, keep the payment history | ADR-009 (P-05) | Done |
| Accept only whole-number prices | P-06 | Done |
| Server audit fixes: S-01 to S-05, S-08 to S-15, S-18, S-19 | ADR findings S-nn | Done |
| Fix the style inconsistencies | ADR, Style inconsistencies | Done on 2026-12-20. Client `eslint` and `vite build` pass |
| Use one error for a failed sign-in | S-21 | Done on 2026-12-20 |
| Add server tests for each module | S-17 | Done on 2026-12-20 |
| Correct the defects that the tests found | S-22 to S-27, Q10, Q13 | Done on 2026-12-20 |
| One custom domain for the client and the API | S-06 | Waiting for the domain |
| Current password when the password, the phone number or the email changes, and a separate request for the password | S-16, owner 2026-12-30 | Server done on 2026-12-30 |
| End old sessions at a password change | S-16 | Next development plan |
| Forgotten password, with a verification by email and without SMS | Owner, 2026-12-30 | After the rebuild of the customer app |
| Address module | ADR-010, ADR-011, [spec](specs/address_feature.md) step 1 | Done on 2026-12-23 |
| Address at checkout and on the order, released with the client | ADR-010, ADR-011, spec step 2 | Server done on 2026-12-23. Client not started |
| Remove `User.address`, released with the client | ADR-010, spec step 3 | Server done on 2026-12-23. Client not started |
| Product slug | ADR-012, [spec](specs/product_review_feature.md) phase 1 | Done on 2026-12-24 |
| Several product images, and the image cleanup | ADR-013, spec phase 2 | Done on 2026-12-24 |
| Review images | ADR-013, spec phase 3 | Done on 2026-12-24 |
| Use the image cleanup of ADR-013 for avatars too. A failed deletion there is only logged | Owner, 2026-12-24 | Future work |
| Error log | ADR-014, [spec](specs/logging_feature.md) phase 1 | Done on 2026-12-24 |
| Activity log of admins | ADR-015, spec phase 2 | Done on 2026-12-24 |
| Delivery method (self delivery or courier), and the image cleanup for delivery proof | ADR-016, ADR-013 | Done on 2026-12-24 |
| Shipping fee by distance, payment methods, COD, cancelling into the cart, and `CLIENT_URL` as the only client address | ADR-017, [spec](../../customer/docs/specs/checkout_page.md) | Server done on 2026-12-31, checkout page and result page built on 2027-01-01. The test with Midtrans on staging is next |
| The admin app sends `self-delivery` for every order, without a question. The server keeps `courier` as a backup | Owner, 2027-01-01, ADR-016 | Planned with the new admin app |
| Button in the admin app to cancel a COD order | ADR-017 | Planned with the new admin app. The server has `POST /admin/orders/:id/cancel-order` |
| Package sizes: one product with several sizes and one shared stock | ADR-018, [spec](specs/package_size_feature.md) | Server and customer app built on 2027-01-02. Approved by the owner |
| Reviews of a product in pages, with filters by stars and photos, for a page with all reviews in the customer app | Owner, 2026-12-28, [product page](../../customer/docs/specs/product_page.md#later-page-with-all-reviews) | Planned. Start only after all pages of the customer app are rebuilt |
| Holidays: a list of closed days (national holidays and "cuti bersama"), so that the estimated delivery dates skip them | Owner, 2026-12-31 | Planned. Start only after the customer app and the admin app are rebuilt. Until then, the dates skip only the weekly closing day. For 2027, take the dates from the official SKB, because news sites give different dates |
| Rebuild the client with a new architecture | Owner, 2026-12-23 | Planned. Do not deploy the server before it: checkout, sign-up and profile edit of the current client get a 400 |

"Done" means that the code is in the working tree and passed the tests below.

## Before the first start with the hosted database

This list is for the production database. Staging uses its own database, `rice-store-staging`, since 2026-12-24.

1. Delete all test orders, not only the unpaid ones. They have no delivery address, which the order model requires, so their payment, cancellation and expiry fail. Unpaid old orders also use `payment.expiry_time`, and the expiry job reads `payment.expiryTime`, so it does not find them and their stock stays reserved.
2. Find users with more than one cart and delete the extra carts, or clear the test data. The unique index on `cart.user` cannot build while a user has two carts.
3. Remove the old profile address from the test users, or clear them: `db.users.updateMany({}, { $unset: { address: '' } })`. Replies that read the raw user document would still contain it.
4. Check that no batch has decimal kilograms. The new check applies only to new and edited batches.
5. Run `convert_products.ts` once (ADR-012, ADR-013, ADR-018, [spec](specs/product_review_feature.md#existing-data)). The unique index on the product slug cannot build without it. Run it directly before step 6: when the index exists, the old server can add only one more product. The owner deleted the script on 2027-01-02 after running it, and it is not in git. Check each database before the release: a product without `sizes` still needs its steps.
6. Deploy the server together with the new client. The current client cannot check out, sign up or edit a profile with this server. The old client sends the text `undefined` as the new password when a user saves a profile without a password.
7. Check in Railway that the restart setting of the service is on. After a crash the server stops, and only this setting starts it again (ADR-014).
8. Start the server. The expiry job runs immediately and then every 5 minutes. It closes all unpaid orders that are older than 24 hours and returns their stock.

When the new site works well, remove the old product fields: `db.products.updateMany({}, { $unset: { image: '', price: '', weightPerUnit: '' } })`.

Test users with a plain-text password cannot sign in. Create them again.

## Waiting for the owner

- S-06: a custom domain, for example `store.com` and `api.store.com`. Then change `CLIENT_URL` and `VITE_API_URL`.
- `CLIENT_URL` on staging and on production: the exact address of the client, without a slash at the end. Since ADR-017 it is also the only address that may send changes.
- `MIDTRANS_SIGNATURE_KEY` on staging and on production: the Signature Secret Key from the Midtrans dashboard, Settings > Access Keys. A new Server Key needs write access to Snap Checkout and Core API, and "Cancel transaction".
- Midtrans: set the payment notification URL to `https://<server>/midtrans-notification`, and the finish URL in Snap Preference to `https://<client>/pesanan/konfirmasi`.
- Midtrans: check that QRIS, GoPay, ShopeePay, BCA, BRI, BNI and Mandiri are active, and that each one opens directly.
- Tests for the client: planned for later (owner, 2026-12-20).

## Migration to TypeScript

| State | Modules |
| --- | --- |
| `.ts` | `cart`, `inventory`, `order`, `product`, `review`, `users`, `core`, `shared`, `app` |
| `.js` | None |

## Audit coverage

### Inspected

- Read in full: `cart`, `inventory`, `order`, `product`, `review`, `users`, `shared` (not the files in `shared/public`), `core`, `app.js`, `package.json`, `tsconfig.json`, `Project TypeScript Convention.txt`.
- Read in part: the client services, routes and pages that use the three modules.
- Compared with `HEAD`: the previous JavaScript of `order.helper`, `order.utils`, `cart.helper`, and the auth, error handler, validation, ID and socket shared files.

### Tests on 2026-12-19

| Check | Result |
| --- | --- |
| `pnpm typecheck` | 0 errors |
| Client `eslint` and `vite build` | Pass |
| Orders, cart, inventory and repair script, Midtrans stubbed | 83 of 83 pass |
| Product API, errors, users, admin lists, reviews, socket, repair script, Cloudinary stubbed | 100 of 100 pass |
| Both suites again after the `review` migration and P-07, without the repair script checks | 76 of 76 and 105 of 105 pass |
| Both suites after P-04, P-06 and ADR-009 | 88 of 88 and 106 of 106 pass |
| Both suites and the Midtrans sandbox test after the `users` and `app` migration | 88 of 88, 131 of 131 and the sandbox test pass |
| Full application with the real Midtrans sandbox: checkout, cancel, cancel after a payment method is chosen, expiry | Pass |
| After the server audit fixes: both suites, the sandbox test and a check for each fix | 88 of 88, 131 of 131 and all others pass |

These tests used a temporary local MongoDB replica set. Their scripts are not in the repository.

### Tests on 2026-12-20

The permanent tests are in `server/tests/`.

| Check | Result |
| --- | --- |
| `pnpm test`, 5 full runs before the corrections | Each run: 673 pass, 11 known failures (S-22 to S-26), 684 in total |
| `pnpm test` after the corrections | 689 of 689 pass, no known failures |
| Client `eslint` and `vite build` after the corrections | Pass |
| Number fields for price, weight, batch quantity and shipping fee, in a browser with a fake API | `50.000` is sent as 50000 |
| `pnpm typecheck` | 0 errors |
| Coverage | 97% of statements, 92% of branches |
| Detection: 29 rules broken one at a time in a temporary copy | A test failed for each one |
| `pnpm install --frozen-lockfile` in an empty folder, pnpm 12.9.1 | Pass |

Not covered: database connection errors, the welcome reply of `GET /`, and some error branches that a request cannot reach.

### Tests on 2026-12-23

- Address module: `pnpm typecheck` passes, and `pnpm test` passes with 832 tests, 143 of them in `tests/address`.
- The tests for simultaneous requests passed in 6 repeated runs. They fail when the update of the user document is removed from create or delete.
- Delivery address on orders: `pnpm typecheck` passes, and `pnpm test` passes with 848 tests. A test fails when the ownership check, the area check or the copy is removed. The real Midtrans sandbox is not checked with the new address fields.
- Removal of `User.address`: `pnpm typecheck` passes, and `pnpm test` passes with 845 tests.

### Tests on 2026-12-24

- Product slug: `pnpm typecheck` passes, and `pnpm test` passes with 851 tests. The test for simultaneous creates fails without the unique index.
- Product images and image cleanup: `pnpm typecheck` passes, and `pnpm test` passes with 872 tests. A test fails when one of these is removed: the second check in the transaction, the cleanup entry in the transaction, the deletion of new images after a failed save.
- Review images: `pnpm typecheck` passes, and `pnpm test` passes with 885 tests. A test fails when one of these is removed: the checks before the upload, the checks in the transaction, the deletion of images after a failed save, the review images in the product deletion.
- Error log: `pnpm typecheck` passes, and `pnpm test` passes with 900 tests. A test fails when one of these is removed: the log of our own 5xx errors, the check for an error that is already logged, the removal of the query text, the handling of a failed save. A real crash and a real unhandled rejection, with an in-memory database, each saved one entry and stopped the server with exit code 1. The search in Railway is not checked.
- Activity log: `pnpm typecheck` passes, and `pnpm test` passes with 954 tests, 54 of them in `tests/activity`. A test fails when one of these is broken: the entry is in the transaction, the old values are read in the transaction, an edit without a change makes no entry, an admin without an account is rejected.
- Delivery method and proof image cleanup: `pnpm typecheck` passes, and `pnpm test` passes with 975 tests. A test fails when one of these is broken: each half of the validation rule, the removal of the old courier and number, the cleanup entry, and its place in the transaction.
- `convert_products.ts` ran only against an in-memory database: conversion, a second run, equal slugs and an empty slug.
- Not checked: the real Cloudinary service.

### Tests on 2026-12-31

- Shipping fee, payment methods and COD: `pnpm typecheck` passes, and `pnpm test` passes with 1037 tests. A test fails when one of these is broken: the comparison of the total, the limit of one COD order, the fee in the Midtrans amount, the cart after a cancellation that Midtrans reports first, the empty cart after the expiry, the refusal of a shipped COD order, the payment at the delivery, the admin cancellation only for COD, the unpaid list without COD.
- Not checked: the seven payment methods in the real Midtrans sandbox.

### Tests on 2027-01-02

- Package sizes: `pnpm typecheck` passes, and `pnpm test` passes with 1088 tests. A test fails when one of these is broken: the stock check over all sizes of a rice, the free way to lower a quantity, the removal of lines with a removed size, the guard against two equal lines, the sum of kilograms in the reservation, the item ID and name for Midtrans, the size of restored lines, the review of all lines, the order of the sizes, the check for equal weights, the expiry of stock.
- `convert_products.ts` ran only against an in-memory database: conversion, a second run, equal slugs, an empty slug, and a product without a price.
- Not checked: the real Midtrans sandbox with the new item names and IDs.

### Not verified

- Nothing ran against the real database or Cloudinary. In a browser, only the admin number fields were checked.
- A real late, denied or reversed payment, and the real Midtrans webhook. They were tested with stubs.
- `review`, `auth`, `admin` and `global` got only the approved fixes and the tests. They did not get a full audit.

### Type check baseline

0 errors.
