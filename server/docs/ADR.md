# Architecture decision record

Status values: `Proposed`, `Accepted`, `Rejected`, `Superseded by ADR-nnn`. Only the project owner's explicit approval changes a decision to `Accepted`. Do not delete or rewrite an old decision. Add a new one and mark the old one as superseded.

This file holds the decisions, the audit findings (F, P, X and S numbers) and the open questions (Q numbers). Progress is in [STATUS.md](STATUS.md). `Accepted` means approved. STATUS.md shows what is implemented.

| ID | Title | Status |
| --- | --- | --- |
| ADR-001 | One source for coding conventions | Accepted |
| ADR-002 | `ErrorResponse` as the only application error | Accepted |
| ADR-003 | Validate pagination input | Accepted |
| ADR-004 | Life cycle of unpaid and cancelled orders | Accepted |
| ADR-005 | Keep product data on the order line | Accepted |
| ADR-006 | Source of truth for expired stock | Accepted |
| ADR-007 | Stock check when adding to the cart | Accepted |
| ADR-008 | Shipping fee is paid in cash, outside the order total | Superseded by ADR-017 |
| ADR-009 | Denied and reversed payments | Accepted |
| ADR-010 | Saved addresses, and a copy on the order | Accepted |
| ADR-011 | Delivery area | Accepted |
| ADR-017 | Shipping fee by distance, payment method chosen in the shop, and COD | Accepted |
| ADR-018 | One product with several package sizes and one shared stock | Accepted |

## ADR-001: One source for coding conventions

- **Date / status**: Proposed 2026-12-19 / Accepted by the owner 2026-12-19
- **Context**: `Project TypeScript Convention.txt` in the repository root covers the same topic as `docs/AGENTS.md`. Some of its text is out of date. For example, it says that the inventory controller uses `Request<ParamsType>`, and it gives unvalidated `Number(limit)` as the pagination standard.
- **Alternatives**: (A) `docs/AGENTS.md` is the source, and the `.txt` file is removed. (B) Keep both. (C) Keep only the `.txt` file.
- **Decision**: A. The file is now `server/docs/AGENTS.md`, and the owner removed the `.txt` file.
- **Consequences**: one file to maintain. Many tools load `AGENTS.md` automatically only from the repository root or the working folder, so a short root file that points to it is also useful. That file is not approved yet.

## ADR-002: `ErrorResponse` as the only application error

- **Date / status**: Proposed 2026-12-19 / Accepted by the owner 2026-12-19
- **Context**: the new `ErrorHandler` recognizes only `ErrorResponse`. Modules that are not migrated still throw legacy classes, which now give a 500 (F-02). Errors from JWT, Multer and the body parser also give a 500.
- **Alternatives**: (A) Replace legacy classes with `ErrorResponse` in all modules now, then delete the legacy classes. (B) Let `ErrorHandler` accept the legacy `statusCode` until the migration is complete. (C) Keep both error types permanently.
- **Decision**: A. The replacement is mechanical. In the same change, map JWT errors to 401, map Multer and body-parser errors to 4xx, and log unknown errors.
- **Consequences**: changes to `product`, `review`, `admin`, `auth` and `global` before their migration. All status codes become correct in one step.

## ADR-003: Validate pagination input

- **Date / status**: Proposed 2026-12-19 / Accepted by the owner 2026-12-19
- **Context**: the `order` and `inventory` controllers pass `Number(req.query.limit)` directly to queries. The admin controllers use `parseInt(x) || default`. Neither sets a maximum (F-10).
- **Alternatives**: (A) A shared Zod schema used with `ValidationInput`: `page` ≥ 1, default 1; `limit` 1–100, default 10. (B) The admin pattern plus a maximum. (C) No change.
- **Decision**: A. The client already uses 10 as its default. The maximum of 100 was accepted with the decision.
- **Consequences**: incorrect values give a 400. All list endpoints behave the same.

## ADR-004: Life cycle of unpaid and cancelled orders

- **Date / status**: Proposed 2026-12-19 / Accepted by the owner 2026-12-19
- **Context**: an order reserves stock before payment. Midtrans sends no webhook when a Snap page expires, and the server has no expiry job, so the stock can stay reserved permanently (F-04). Cancellation does not close the Snap session, and a later payment is ignored (F-03).
- **Alternatives for expiry**: (A) A periodic server job expires pending orders after `payment.expiry_time` and restores stock. (B) Expire old orders when someone opens a list or creates an order. (C) Reserve stock only after payment.
- **Alternatives for a payment on a cancelled order**: (1) Automatic refund. (2) Reopen the order if stock is available. (3) Flag it for an admin.
- **Decision**: A with 3. The time limit stays at the current 24 hours (`payment.expiry_time`), because no different value was given. Also set `expiry` in the Snap request to match `expiry_time`, and call the Snap session cancel endpoint before the local cancellation.
- **Added on 2027-01-01**: the job also asks Midtrans about unpaid online orders before their time limit. Midtrans repeats a failed notification only a few times, so a paid order could stay unpaid for up to 24 hours.
- **Consequences**: A needs a process that always runs, and a check with Midtrans before it releases stock. C removes the abandoned-stock problem but permits payment for stock that is already sold.
- **References**: [Cancel a Snap session](https://docs.midtrans.com/reference/cancel-a-snap-session), [Expire a Snap session](https://docs.midtrans.com/reference/expire-a-snap-session)

## ADR-005: Keep product data on the order line

- **Date / status**: Proposed 2026-12-19 / Accepted by the owner 2026-12-19, after a review of the statement that the invoice already gets the price from the populated data.
- **Context**: an order line stores only the product reference, the quantity and the review flag (`order.model.ts:11-28`).
- **Review of the statement**: the invoice does get a price from `populate`, but it is the price now, not the price at purchase. `populate` reads the `Product` document each time the page opens, and `UpdateProductHelper` changes `price` in that same document. `totalPrice` is calculated once, when the order is created.
- **Example**: a customer buys 2 packages at Rp 70.000, so `totalPrice` is Rp 140.000. The admin then changes the price to Rp 80.000. The same invoice now shows the line as 2 × Rp 80.000 = Rp 160.000 (`invoice.jsx:102,107`) and the subtotal and total as Rp 140.000 (`:120,133`). After the product is deleted, the line has no name and no valid price. The order detail page has the same problem (`detail/item.jsx:31,35`).
- **Where the statement is correct**: the amount that the customer pays is not affected. `totalPrice` and the Midtrans amount are set at purchase. The defect is in the record, not in the payment.
- **Alternatives**: (A) Store `name`, `price` and `weightPerUnit` on the line when the order is created. (B) Prevent price changes and deletion for products that have orders. (C) Accept the difference. (D) Keep populated data, and show only `totalPrice` without line prices.
- **Decision**: A. Keep the `product` reference for the image, links and reviews. B blocks normal price changes. D hides the conflict but loses the line prices.
- **Old orders**: for an order with one line, the original price is `totalPrice / quantity`. For an order with more than one line, use the current prices only if they add up to `totalPrice`; if not, show the total without line prices.
- **Consequences**: a schema change, a small one-time migration, and changes to the invoice and order detail pages. Each day without the change adds orders that can lose their original price.

## ADR-006: Source of truth for expired stock

- **Date / status**: Proposed 2026-12-19 / Accepted by the owner 2026-12-19
- **Context**: `status` becomes `expired` only when a document is saved after its expiry date. Reservation checks only `status` (F-06). Expiry is set to one year after `receivedAt`.
- **Alternatives**: (A) Queries check `expiredAt > now`; `status` is information only. (B) A periodic job updates `status`. (C) Expired stock can be sold.
- **Decision**: A. Expired stock must not be sold. The existing rule of one year after `receivedAt` stays, because no different rule was given. A is correct at query time and needs no job. `Product.stock` must use the same rule.
- **Consequences**: a change to the two stock queries, `RestoreReservedStocks`, and the product `stock` virtual and its populated fields.

## ADR-007: Stock check when adding to the cart

- **Date / status**: Accepted by the owner 2026-12-19
- **Context**: `UpdateCart` rejects a quantity above the stock. `AddItem` does not (P-03).
- **Alternatives**: (A) `AddItem` also rejects a quantity above the stock. (B) Keep only the check at checkout.
- **Decision**: A. Compare the stock with the quantity already in the cart plus the added quantity. If only the added quantity is checked, repeated requests can go above the stock. Apply the check to the first request too, when the cart does not exist yet.
- **Consequences**: both helpers need the same check, so share one function, with the same errors as `UpdateCart`. Merge equal products first (F-09) and exclude expired stock (ADR-006). The cart does not reserve stock, so the reservation at checkout stays the final check.

## ADR-008: Shipping fee is paid in cash, outside the order total

- **Date / status**: Accepted by the owner 2026-12-19 / Superseded by ADR-017 on 2026-12-31
- **Context**: `shipping.fee` is not in `totalPrice` or in the Midtrans amount (P-02).
- **Decision**: the customer pays the shipping fee in cash, separately from the online payment. `totalPrice` and the Midtrans amount contain only the products. The current code is correct for this.
- **Later, not approved work**: the owner plans to add the fee to the online payment. Do not prepare for it now.
- **Consequences**: the admin enters the fee when the order is shipped (`admin.helper.js:159`), which is after payment. To add the fee to the online payment later, the fee must be known before checkout. That needs a new decision.

## ADR-009: Denied and reversed payments

- **Date / status**: Accepted by the owner 2026-12-19
- **Context**: the Midtrans docs say that [a customer can retry one Snap order many times](https://docs.midtrans.com/docs/snap-advanced-feature), and that the server must allow early failed attempts. They also say that [a `settlement` can change to `deny`](https://docs.midtrans.com/docs/transaction-status-cycle) for Permata, Mandiri Bill and Indomaret, usually in 1 to 5 minutes. The old code cancelled the order at the first `deny`, and ignored a reversal.
- **Decision, unpaid order**: ignore `deny`. The order stays open for a retry, and the expiry job closes it.
- **Decision, paid order that becomes `deny`**: not shipped: cancel it, restore the stock and notify the admin. Shipped or delivered: do not restore the stock; notify the admin, who handles it manually.
- **Decision, history**: keep the record of the successful payment. `payment.history` gets one entry for each Midtrans status that changed the order. `paidAt` stays, and `reversedAt` is added. `payment.status` is the current state, so the order is no longer counted as income.
- **Decision, refunds**: manual, and not recorded in the order for now.
- **Consequences**: a `deny` is a reversal only if its transaction ID is the ID of the successful payment. A delayed `deny` of an earlier attempt is ignored. Orders paid before this change have no settlement entry in `history`, but they have `paidAt`.

## ADR-010: Saved addresses, and a copy on the order

- **Date / status**: Accepted by the owner 2026-12-20
- **Context**: a customer has one address, the text `User.address`. Orders store no address, so old orders and invoices change when the customer edits the profile.
- **Alternatives for the order**: (A) Copy the chosen address to the order. (B) Store only a reference to the saved address. (C) Keep the profile address.
- **Decision**: a separate `address` module with several addresses for each customer, and A. The client must send the address ID at checkout; the server does not choose the default address silently. `User.address` stays until the client uses the new addresses, and is then removed. With B, an edit or a deletion would change or break old orders.
- **Consequences**: the checkout change breaks the current client, so release the server and the client together.
- **Details**: [specs/address_feature.md](specs/address_feature.md)

## ADR-011: Delivery area

- **Date / status**: Accepted by the owner 2026-12-20
- **Context**: the server accepts an order for any place, also if the store cannot deliver there.
- **Alternatives**: (A) Straight-line distance from the store. (B) Road distance from a routing service. (C) No limit.
- **Decision**: A, with a radius of 10 km. Each address needs a latitude and a longitude. The server checks the distance when the address is saved and again at checkout.
- **Consequences**: a customer cannot save an address without a map position. The road can be longer than 10 km. B would add an outside service to each save and checkout.
- **Details**: [specs/address_feature.md](specs/address_feature.md)

## ADR-012: Product slug, and stricter product names

- **Date / status**: Accepted by the owner 2026-12-24
- **Context**: the public product URL contains a database ID. A slug made from the name must be unique, but names that differ only in letter case were allowed (owner, 2026-12-20). Such names give the same slug.
- **Alternatives for equal slugs**: (A) Reject the second product. (B) Add a number to the slug, such as `beras-pandan-2`.
- **Decision**: A. This replaces the decision of 2026-12-20. Customers cannot tell two products apart if their names differ only in letter case or punctuation, and B gives them URLs that do not explain the difference. A unique index on the slug also stops two simultaneous creates with the same name, which closes Q15.
- **Also decided**: only the public routes use the slug, because an ID stays the same when a name changes. A new name changes the slug, and the old link gives a 404. The site has no real users with saved links; a list of old slugs is possible later.
- **Consequences**: an admin must choose a clearly different name. A name needs at least one letter or number.
- **Details**: [specs/product_review_feature.md](specs/product_review_feature.md)

## ADR-013: Several images, and a cleanup that can be retried

- **Date / status**: Accepted by the owner 2026-12-24
- **Context**: products get up to 5 images and reviews up to 3. MongoDB and Cloudinary cannot share a transaction, and a failed image deletion was only logged, so the image stayed in Cloudinary.
- **Alternatives for the cleanup**: (A) Log the failure, as before. (B) Save the images to delete in a collection, in the same transaction as the product change, and let a job retry them.
- **Decision**: B. Old images are deleted only after the database change is committed, and a failed deletion never makes the product incorrect. New images are deleted if the database change fails.
- **Also decided**: one save contains the complete new list of images, so that it succeeds or fails as one change. `images` replaces `image`; the two do not exist together. Delivery proof uses this cleanup since ADR-016. Avatars do not use it yet.
- **Consequences**: a new collection and a second background job. The current client shows no product images, so release the server together with the new client.
- **Details**: [specs/product_review_feature.md](specs/product_review_feature.md)

## ADR-014: Error log in MongoDB and in the Railway logs

- **Date / status**: Accepted by the owner 2026-12-24
- **Context**: some server errors leave no log, and the others do not show the route, the user or the function. Railway keeps logs for 7 days on the plan of the owner.
- **Alternatives**: (A) Railway logs only. (B) A MongoDB collection. (C) An external service, such as Sentry.
- **Decision**: A and B together. B keeps an error for 90 days, and A still records it when the database is down. C adds an account, a package and another company that receives error data. Its main benefit is alerts, which matter when the shop has real customers.
- **Also decided**: only 5xx replies, background failures and crashes are logged. A 5xx reply contains an `errorID`, so that a customer can report it. The server stops after a crash.
- **Consequences**: nobody gets a message when an error happens. The developer must look.
- **Details**: [specs/logging_feature.md](specs/logging_feature.md)

## ADR-015: Activity log of admins, saved with the change

- **Date / status**: Accepted by the owner 2026-12-24
- **Context**: nothing records which admin changed a product, an inventory, an order or a review. There is one admin now, and more are possible later.
- **Alternatives for a failed entry**: (A) The change also fails. (B) The change succeeds without an entry.
- **Decision**: A, in one transaction. With B, a change can be missing from the log, and nobody would know.
- **Also decided**: only admins, because orders, reviews and addresses already store their customer and dates. An entry contains copies of names and of the old and new values, because a deleted product cannot be looked up later. Entries are kept forever, and no route changes them.
- **Consequences**: each new admin route that changes shop data must write an entry. Admins must not share an account.
- **Details**: [specs/logging_feature.md](specs/logging_feature.md)

## ADR-016: Delivery method: self delivery or courier

- **Date / status**: Accepted by the owner 2026-12-24
- **Context**: every address is within 10 km of the store (ADR-011), so the store can deliver the rice itself. But an admin had to give a courier and a tracking number of at least 5 characters to ship an order.
- **Alternatives**: (A) Replace the courier and the tracking number with a driver. (B) Make the courier optional, and save the fixed value `SELF DELIVERY` as the courier if it is empty. (C) Add the field `shipping.deliveryMethod` with the value `self-delivery` or `courier`.
- **Decision**: C. It replaces B, which the owner accepted first on the same day. With B, an admin who forgets the courier records a self delivery, and a courier name has a second meaning. The store can still use another courier when it cannot deliver itself.
- **Rules**, for shipping an order and for editing its shipping details:
  - `deliveryMethod` is required in the request. The model has no default, because an order that is not shipped has no delivery method.
  - `courier`: the courier and the tracking number are required. The number has at least 5 characters.
  - `self-delivery`: a request with a courier or a tracking number is rejected with a 400. A change from a courier to self delivery removes the old courier and number.
  - The fee and the shipping date are required for both. The fee stays a cash payment (ADR-008).
  - The request validation checks these rules. Mongoose does not check required fields in the update that ships an order.
- **Also decided**: the proof image uses `UploadImages` and `DeleteImages` (ADR-013), so a failed deletion is tried again.
- **Not included**: the name of the driver, and driver accounts. Look at this again when several people deliver.
- **Consequences**: the client must send `deliveryMethod`, and can preselect self delivery. Orders that were shipped before this change have no delivery method. An admin can correct a shipped order, and the activity log shows the change.

## ADR-017: Shipping fee by distance, payment method chosen in the shop, and COD

- **Date / status**: Accepted by the owner 2026-12-31. Replaces ADR-008, and the fee rule of ADR-016.
- **Context**: buyers must know the complete price before they pay. With ADR-008, the admin entered the fee after the payment.
- **Fee**: Rp2.000 per km, rounded up to full km, at least Rp5.000, for the complete order. The distance is a straight line from the store. It is first rounded to 0,1 km, because the buyer sees one decimal: 3,04 km is shown as 3,0 km and costs Rp6.000. `CalculateShippingFee` is the only place with this rule.
- **Where the fee is**: in `shipping.fee` and in the Midtrans amount, but not in `totalPrice`. So the income of the dashboard has only the rice. The admin cannot change the fee. The fee in the shipping request is ignored until the admin app is rebuilt.
- **Changed prices**: the client sends the total that the buyer saw. If it differs from the total of the server, the reply is a 409 and nothing is saved.
- **Payment method**: the buyer chooses it in the shop, and Midtrans gets only this one in `enabled_payments`. The return link for GoPay or ShopeePay is sent only with that method, because Midtrans rejects the request otherwise. To change it, the buyer cancels and orders again.
- **COD**:
  - `payment.method` is `cod`. The shipping status is `processing` immediately, and the payment status stays `pending` until the delivery. There is no expiry time, so the expiry job does not find the order.
  - Only self delivery. When it is marked as delivered, the payment status is `settlement` and `paidAt` is that moment.
  - One unfinished COD order for each customer. Simultaneous checkouts conflict on the cart, which each checkout writes, so the second one sees the first (ADR-010).
  - The customer can cancel until it is shipped. An admin can cancel until it is delivered.
- **Cancelling**: when the customer cancels, the products go back into the cart. They do not go back when the time is over, or when an admin cancels.
- **Midtrans reports a cancellation first**: the webhook can close the order before `CancelOrderHelper` does. Therefore, `ApplyMidtransStatus` also fills the cart, but only before the expiry time. An order that somebody cancels in the Midtrans dashboard also fills the cart.
- **Consequences**: a COD order reserves stock without a payment and without a time limit. The owner decided on 2027-01-01 that its amount has no maximum; the limit is one unfinished order for each customer. Until the new admin app has a button, a COD order can be cancelled only with a request to the API.
- **Details**: [checkout page](../../customer/docs/specs/checkout_page.md)

## ADR-018: One product with several package sizes and one shared stock

- **Status**: Accepted (owner, 2026-12-27, details and sketches 2027-01-02). Details: [package_size_feature.md](specs/package_size_feature.md).
- **Problem**: a product has one weight and one price. Customers want to choose, for example, 3, 5 or 10 kg of the same rice. The shop packs each order itself, so all sizes use the same stock.
- **Alternatives**: (A) A list of sizes in the product, each with a weight and a price. (B) A separate product for each size. (C) A separate collection for sizes.
- **Decision**: A. `Product.sizes` replaces `price` and `weightPerUnit`. The weight identifies a size, and cart lines store it. The stock stays in kilograms for each product.
- **Reason**: B splits the stock, the reviews and the photos of one rice. C adds a second document that must change together with the product, without a benefit for a few sizes.
- **Consequences**: each stock check must add the kilograms of all lines of one rice. One review is for all sizes of a rice in an order. Existing products and carts need `convert_products.ts`. Clients read `sizes[].price`, `sizes[].stock` and `stockKg`, so the customer app must be released together with the server.

## Accepted fixes

- **Date / status**: Accepted by the owner 2026-12-19
- **Decision**: follow the recommendation in findings F-01, F-05, F-07, F-09, F-11, F-12, F-13, F-14 and F-15. Fix X-01 to X-04 as described in that section.
- **X-01, existing data**: the code fix does not repair passwords that are already stored as plain text. Find them (the value is not a bcrypt hash) and hash them. This changes user data, so ask the owner before it runs on a real database.
- **Consequence of F-13**: when the Midtrans call moves out of the transaction, the order and its reserved stock are committed before the Snap token exists. If the Midtrans call then fails, the code must cancel the order, restore the stock and restore the cart. The same applies if the server stops between the two steps; the expiry job in ADR-004 covers the stock in that case.

## Implementation notes

Facts found during the implementation on 2026-12-19. They do not change the decisions.

- **X-01 and X-02 depend on each other**: the client sent the returned password hash back when the user did not type a new password. The profile schema now has an optional password, and the client omits it.
- **X-02 was larger**: the admin order list also returned the password hash of each customer, through `$lookup`. Fixed.
- **F-07**: the cart page could not remove a line of a deleted product, because the product ID was lost. Product deletion now removes the product from all carts, and reading a cart removes old lines of this type.
- **F-05**: the client opened its socket before sign-in, so the cookie was missing. It now connects when an admin page opens.
- **F-14**: `user.model` is also TypeScript now. `allowJs` gives types to the remaining `.js` modules.
- **F-13**: the order transactions use `session.withTransaction`, which retries temporary conflicts.
- **ADR-004, late payment**: `payment.latePaymentAt` is set, the order status does not change, and admins get a `LATE_PAYMENT` event and a warning on the order page. The refund is manual.
- **ADR-004, unclear Midtrans result**: cancellation gives a 502 and changes nothing.
- **Midtrans sandbox, checked**: the Snap cancel endpoint accepts Basic authentication. It gives 200 also when repeated, and 404 for an unknown token. The status of an order with no transaction is the text `404`.

## Findings

This section describes the code before the fixes.

| Finding | Decision |
| --- | --- |
| F-01, F-05, F-07, F-09, F-11 to F-15 | Accepted fix |
| F-02 | ADR-002, Accepted |
| F-03, F-04 | ADR-004, Accepted |
| F-06 | ADR-006, Accepted |
| F-08 | ADR-005, Accepted |
| F-10 | ADR-003, Accepted |
| P-01 | Closed: sandbox is intentional |
| P-02 | ADR-008: no change now |
| P-03 | ADR-007, Accepted |
| P-04, P-06 | Accepted fix |
| P-05 | ADR-009, Accepted |
| P-07 | Accepted fix |
| X-01 to X-04 | Accepted fix |

Audit date: 2026-12-19. Paths are relative to `server/src`.

**Confirmed** means that the code path, or a probe, shows the defect. **Potential** means that the effect depends on a fact that was not verified. "Old" means that the defect was also in the JavaScript version at `HEAD`.

### Confirmed: critical and high

#### F-01 Critical: the server does not start

- **Location**: `api/product/product.controller.js:10`, `api/review/review.controller.js:4`, `api/users/admin/admin.controller.js:19`
- **Evidence**: these files import `shared/utils/id_schema.utils.js`, which is deleted in the working tree. Importing the customer router gives `ERR_MODULE_NOT_FOUND`.
- **Impact**: no endpoint works. The type check does not show this, because it does not check `.js` files.
- **Recommendation**: use `ObjectIdSchema` for each parameter in the three controllers. Do not restore the old schema; see X-03.

#### F-02 High: expected errors give a 500 and are not logged

- **Location**: `shared/middleware/error_handler.middleware.ts:6`; legacy classes thrown in the `product`, `review`, `admin`, `auth` and `global` helpers
- **Evidence**: probes of a legacy `NotFound`, an invalid JWT and a body-parser error (status 400) all gave `500 'INTERNAL SERVER ERROR'`.
- **Impact**: an incorrect password or a missing product gives a 500. The client treats only 401 as "signed out" (`client/src/utils/axios.js`). Real server faults leave no log.
- **Recommendation**: ADR-002. The legacy-class part is new. The JWT part is old.

#### F-03 Critical: a customer can pay for a cancelled order

- **Location**: `api/order/order.helper.ts:217-229` and `:149-158`
- **Evidence**: `CancelOrderHelper` calls the Core API cancel, ignores any error, then cancels locally. Midtrans documents that a Snap transaction can have no Core API status until a payment method is used, and it has a separate endpoint to cancel a Snap session. The code never calls that endpoint, so the Snap token stays valid. A later `settlement` webhook finds `cancel` in `finalStatus` and returns without an action. Old.
- **Impact**: Midtrans takes the money, the order stays cancelled, the stock is released, and no admin is told.
- **Recommendation**: ADR-004. Cancel the Snap session, do not ignore an unclear result, and process a payment on a cancelled order. The webhook logic is confirmed in code; confirm the full sequence in the Midtrans sandbox.

#### F-04 High: an abandoned order keeps its stock permanently

- **Location**: `api/order/order.helper.ts:70-90`, `api/order/order.utils.ts:156-196`
- **Evidence**: stock is reserved when the order is created. `payment.expiry_time` is written, but no code reads it. Midtrans states: "Snap does not send any webhook upon page expiry." Old.
- **Impact**: each customer who closes the payment page without a payment method removes stock from sale until the customer cancels. There is no admin cancel endpoint. A few accounts can make a product unavailable.
- **Recommendation**: ADR-004.

#### F-05 High: anyone can join the admin socket room

- **Location**: `shared/service/socket_io.service.ts:16-20`
- **Evidence**: `join:admin` calls `socket.join('admin')` with no check of the cookie or role. The CORS setting does not stop clients that are not browsers. Old.
- **Impact**: an anonymous client receives order IDs and event types in real time.
- **Recommendation**: verify the JWT cookie in the socket handshake and require the `admin` role.

#### F-06 High: expired stock can be sold

- **Location**: `api/inventory/inventory.model.ts:40-50`, `api/order/order.utils.ts:94-98` and `:207-217`, `api/cart/cart.helper.ts:97-101`
- **Evidence**: only the `save` hook sets `expired`, and no job saves old batches. Queries check `status`, not `expiredAt`. `RestoreReservedStocks` sets `available` with no expiry check. `Product.stock` adds all `remaining`, including batches already marked expired. Old.
- **Impact**: rice past its expiry date is reserved first, because the oldest batch is used first. Displayed stock can be higher than stock that can be ordered.
- **Recommendation**: ADR-006.

#### F-07 High: a bad or deleted product in the cart blocks checkout

- **Location**: `api/cart/cart.schema.ts:7`, `api/cart/cart.helper.ts:65-85`, `api/order/order.helper.ts:69`, `api/order/order.type.ts:15-23`
- **Evidence**: `product` is a plain string, so `"abc"` passes Zod and fails in Mongoose, which gives a 500. A valid ID that does not exist is stored. `DeleteProductHelper` does not change carts. At checkout, populate gives `null` and `product.product._id` throws a TypeError. The order type says that the value cannot be `null`, so the compiler does not find it. Old, except the type.
- **Impact**: checkout gives a 500 until the customer removes the line.
- **Recommendation**: use `ObjectIdSchema`, check that the product exists in `AddItemHelper`, add `| null` to the order type, and give a 400 that names the problem.

#### F-08 High: invoices change when a product price changes

- **Location**: `api/order/order.model.ts:11-28`; seen in `client/src/pages/customer/orders/invoice.jsx`
- **Evidence**: order lines store no price. The invoice multiplies the current product price, but shows the stored `totalPrice` as the subtotal. Old.
- **Impact**: the lines of an old invoice do not add up to its total. Lines of a deleted product lose their name and price.
- **Recommendation**: ADR-005.

### Confirmed: medium

#### F-09 Duplicate cart lines and duplicate carts

- **Location**: `api/cart/cart.helper.ts:66-72`, `api/cart/cart.model.ts:5-9`, `api/order/order.utils.ts:109-143`
- **Evidence**: the first `AddItem` stores the payload without merging equal products. In the probe, two lines that together needed 20 kg of 20 kg were rejected as insufficient, and two lines that used all of a 10 kg batch left it at `remaining: 0, status: 'available'`. Also, `cart.user` has no unique index, so two simultaneous first requests can create two carts. Old.
- **Impact**: a valid checkout is rejected, or the stock status is incorrect. Items can appear lost. No overselling, because the update is guarded.
- **Recommendation**: merge equal products before the write. Add a unique index on `user` after a check for existing duplicates.

#### F-10 Pagination input is not validated

- **Location**: `api/inventory/inventory.controller.ts:17-19`, `api/order/order.controller.ts:19-20`
- **Evidence**: a missing value gives `NaN` for `skip`, `limit` and `totalPages`. `limit=0` means no limit in MongoDB and makes `totalPages` infinite, which is `null` in JSON. `page=0` gives a negative `skip`. There is no maximum.
- **Impact**: incorrect metadata, avoidable 500 errors, or very large responses.
- **Recommendation**: ADR-003.

#### F-11 Empty values are changed to valid values

- **Location**: `api/cart/cart.schema.ts:8`, `api/inventory/inventory.schema.ts:5-6`
- **Evidence**: in the probe, a cart `quantity` of `''`, `null` or `false` became `0`, and `0` removes the item in `UpdateCart`. `receivedAt: null` became 1970-01-01. Also, quantity 0 passes validation in `AddItem` but fails in Mongoose for a new line, which gives a 500.
- **Impact**: a client fault can remove an item, or create a batch that is already expired.
- **Recommendation**: accept only numbers or non-empty numeric strings, reject `null` dates, and use a separate minimum of 1 for `AddItem`.

#### F-12 Inventory update does not check the product

- **Location**: `api/inventory/inventory.helper.ts:102` and `:110`
- **Evidence**: it finds the batch by `_id` only. `FindInventoryHelper` uses `_id` and `product`. Admin-only route.
- **Impact**: a request with an incorrect product ID changes a batch of a different product.
- **Recommendation**: use `{ _id: inventoryId, product: productId }` in both queries.

#### F-13 Midtrans calls and socket events are inside the transaction block

- **Location**: `api/order/order.helper.ts:109`, `:147`, `:219`; emits at `:122`, `:185`, `:231`
- **Evidence**: network calls hold the transaction open. Temporary write conflicts are not retried. Emits are after the commit but inside the `try`, so a failed emit goes to `abortTransaction` after a commit. Old.
- **Impact**: a slow Midtrans reply makes conflicts more likely. Simultaneous checkouts of one product can give a 500. The emit failure is unlikely, because the socket server starts with the application.
- **Recommendation**: move the Midtrans call out of the transaction, then retry temporary errors. Emit outside the `try`.

#### F-14 The type check fails

- **Evidence**: see the type check baseline in [STATUS.md](STATUS.md). Imports of `.js` modules become `any`, so `Products` and `Users` are not checked in the migrated files.
- **Recommendation**: migrate `product.model` and `user.model` next. Prefix unused parameters with `_`.

#### F-15 The client expects different error messages

- **Location**: `client/src/routes/customer.jsx:112`, `client/src/routes/admin.jsx:207` and others
- **Evidence**: the client compares with `Order doesn't exist` or `Product not found`. The server sends `ORDER NOT EXIST` or `PRODUCT NOT FOUND`. Old.
- **Impact**: the "Not Found" case in these route loaders is never matched for a missing order or product.
- **Recommendation**: let the client check the HTTP status, not the text.

### Potential

| ID | Location | Concern | What is necessary to confirm |
| --- | --- | --- | --- |
| P-01 | `order.utils.ts:21,150` | `isProduction: false` is fixed, but `app.js` has a production origin. Production would use the sandbox. | Closed. The owner confirmed on 2026-12-19 that the sandbox is intentional. Real payments need this setting and the keys changed |
| P-02 | `order.helper.ts:83`, `admin.helper.js:159` | `shipping.fee` is never in `totalPrice` or the Midtrans amount. | Closed. Intentional, see ADR-008 |
| P-03 | `cart.helper.ts:65` | `AddItem` has no stock check; `UpdateCart` has one. | Confirmed as a defect by the owner, see ADR-007 |
| P-04 | `order.controller.ts:63` | The public webhook replies with the full order. A caller needs a valid Midtrans transaction ID. | Accepted by the owner and fixed on 2026-12-19. Nothing uses the reply, and Midtrans needs only a 200. The reply has no order data now |
| P-05 | `order.helper.ts:149` | `capture` is final, so a later void or refund is not recorded. | See ADR-009. Cards are not active in the sandbox account (checked 2026-12-19), but the problem is not limited to cards |
| P-06 | `product.schema.js:7` | A price with decimals is accepted. Midtrans may reject it for IDR. | Accepted by the owner and fixed on 2026-12-19. The sandbox rejects it (`must not contain cent for currency IDR`). The server and the client accept only whole numbers |
| P-07 | `global.helper.js` (`FindGlobalProductHelper`, `GetGlobalProductReviewsHelper`) | The product ID in the public routes is not validated, so a malformed ID gives a 500. Found on 2026-12-19 | Accepted by the owner and fixed on 2026-12-19: `global.controller.js` validates the ID with `ObjectIdSchema`, so a malformed ID gives a 400 |

### Outside the three modules

These were seen while dependencies were read. They are confirmed by reading, with a probe for X-04. All are old.

| ID | Severity | Location | Defect | Accepted fix |
| --- | --- | --- | --- | --- |
| X-01 | Critical | `api/users/auth/auth.helper.js:117` | A profile update saves the new password as plain text. The next sign-in then fails, because bcrypt compares with a value that is not a hash. The database may already contain plain-text passwords. | Hash the password before the save. See "Accepted fixes" for existing data |
| X-02 | High | `auth.controller.js:54,68`, `admin.controller.js:91` | Sign-up, profile update and `FindUser` return the password field to the client. | Remove the password from each response |
| X-03 | High | `review.controller.js:11`, `admin.controller.js:143` | The old `IdSchema` accepts only `id`. Review creation always fails, and review moderation gets `undefined` for `reviewId`. | Use `ObjectIdSchema` for each parameter. Same change as F-01 |
| X-04 | High | `admin.controller.js:30-32,80` | `String(undefined)` becomes the text `"undefined"`. With no filters, the admin order query asks for `createdAt >= null` and a user name that contains "undefined", so the list should be empty. The user list has the same search defect. | Apply a filter only when its value is present |

### Server audit of 2026-12-19

Full audit of `server/`. The owner chose what to fix on 2026-12-19. File positions are in the code before the fixes.

| ID | Severity | Location | Defect | Decision |
| --- | --- | --- | --- | --- |
| S-01 | Critical | `package.json` | `engine.io` 6.6.9: one anonymous request stops the server. Advisories also in `multer`, `body-parser`, `ws`, `mongoose` and others. | Fixed by updates. Open: 3 advisories in `mongodb` 6.20, which needs `mongoose` 9 |
| S-02 | High | `auth.controller.ts:18` | The cookie is `sameSite: 'none'`, so another website can send POST requests as the signed-in user. | Fixed: `VerifyOrigin`, and the same check for the admin socket room |
| S-03 | High | `inventory.schema.ts:7` | A batch with decimal kilograms can block checkout. | Fixed: stock is in whole kilograms only (owner) |
| S-04 | High | `cart.helper.ts:170` | A cart change during checkout can leave a line without a product. | Fixed: update the line by product |
| S-05 | High | `order.helper.ts:227` | A Midtrans call without an answer stops the expiry job. | Fixed: 10-second timeout |
| S-06 | Potential | `auth.controller.ts:15` | The client and the API are different sites (`up.railway.app` is on the Public Suffix List), so Safari can block the cookie. | Accepted, open: needs one custom domain for both |
| S-07 | Potential | `order.utils.ts:329` | `cancel` or `expire` of an old payment attempt closes an order that can still be paid. | Skipped by the owner. No change |
| S-08 | Potential | `admin.dashboard.helper.ts:15` | Days follow the server's time zone. | Fixed: days follow WIB, and income counts on the day of payment (owner) |
| S-09 | Medium | `order.helper.ts:193` | A successful cancellation gives a 400 if the webhook arrives first. | Fixed |
| S-10 | Medium | `order.helper.ts:168` | Anyone can make the server call Midtrans through the webhook. An empty body gives a 500. | Fixed: the signature is checked first |
| S-11 | Medium | `admin.utils.ts:52` | The admin order list loads the customer of every order. | Fixed |
| S-12 | Medium | `auth.helper.ts:57`, `inventory.helper.ts:53` | Simultaneous requests give a 500. | Fixed: E11000 gives a 400, and the transactions retry |
| S-13 | Medium | `user.schema.ts:10` | One email can have two accounts with different letter case. | Fixed: emails are saved in lower case |
| S-14 | Medium | `auth.helper.ts:91` and 5 others | A failed image cleanup hides the real error. | Fixed: each delete call logs its own failure |
| S-15 | Potential | `user.schema.ts:8` | A name or address above 255 characters is above the Midtrans limit. | Fixed: maximum 255 |
| S-16 | Medium | `auth.helper.ts:127` | A password change does not ask for the current password, and old sessions stay valid up to 6 hours. | Current password: fixed on 2026-12-30. Old sessions: next development plan (owner) |
| S-17 | Medium | `package.json:7` | The repository has no tests. | Fixed for the server on 2026-12-20, see "Server tests". The client has no tests |
| S-18 | Low | `review.model.ts` | No index for reviews by product. | Fixed |
| S-19 | Low | `admin.utils.ts`, `order.utils.ts` | The order filter and the rating calculation exist twice. | Fixed |
| S-20 | Low | `shared/public` | Unused files. | `reset.html` and `invoice.html` stay for planned features (owner). The other items did not change |
| S-21 | Medium | `auth.helper.ts:27` | Sign-in has different errors for an unknown phone number and a wrong password, so anyone can find which numbers have accounts. Found by the owner on 2026-12-20. | Fixed: one message, and a password check against a dummy hash so that the response time is similar. Sign-up still shows `PHONE NUMBER EXISTED` and `EMAIL EXISTED` |

### Defects found by the server tests of 2026-12-20

The expected behavior of S-22, S-24 and S-25 is an owner decision of 2026-12-20. The owner approved the corrections on 2026-12-20, and all are done. File positions are in the code before the corrections.

| ID | Severity | Location | Defect | Correction |
| --- | --- | --- | --- | --- |
| S-22 | Medium | `order.utils.ts:71,74,77` | `7d`, `30d` and `90d` return 8, 31 and 91 calendar days. They must include today and have 7, 30 and 90 days. | Subtract 6, 29 and 89 days |
| S-23 | Medium | `admin.helper.ts:215,250` | The update filters only on `_id`. If two admins mark one order as delivered at the same time, both get a 200 and one image stays unused in Cloudinary. `edit-shipping` can also change an order that was delivered meanwhile. | Add `'shipping.status': 'shipped'` to both filters, as in the shipped route, and reply with a 400 if nothing matches |
| S-24 | Medium | `admin.helper.ts:232` | A delivery date before the shipping date is accepted. | Compare the two days in WIB before the upload and reply with a 400. The same day is accepted at any time, because the date picker has no time field: it sends the current time or 00:00. The owner confirmed this on 2026-12-20. The customer order page shows only the date for shipping and delivery, because the time is not reliable |
| S-25 | Medium | `review.schema.ts:8` | The server accepts a review comment with less than 5 characters, also an empty one. | `z.string().trim().min(5)` |
| S-26 | Low | `order.utils.ts:63`, `admin.dashboard.helper.ts:18,67` | If the server's time zone has daylight saving time, the start of a day or month can be one hour wrong. UTC and Jakarta are not affected. | `dayjs.utc().add(7, 'hour').startOf(…).subtract(7, 'hour')`. `dayjs.utc().utcOffset(7)` does not correct it |
| S-27 | Low | `client/src/pages/admin/products/add.jsx:58`, `edit.jsx:58` | A product without a description is saved with the text `undefined`, and customers see it. Found in the browser check, not by the server tests. | Send an empty text. Products that already have the text `undefined` keep it until an admin edits them |

### Server tests

Decided by the owner on 2026-12-20: Vitest; an in-memory MongoDB; mostly HTTP requests to the real routes; one folder for each module and one shared folder; a coverage report without a minimum; a defect is marked as a known failure and reported, and the source does not change without approval. Product names that differ only in letter case are allowed (replaced by ADR-012 on 2026-12-24).

### Answers to the server audit

The owner also answered: no limit on unpaid orders, and no check for a future `receivedAt`, because the admin enters it only when the stock arrives. The owner changed the second answer on 2027-01-02: the server refuses a `receivedAt` after today in WIB, for a new and an edited batch, because such stock would be sold at once. Any time of today is accepted, because a date picker can send a later time.

### Style inconsistencies

Fixed on 2026-12-20. The owner decided the items marked (owner).

| Item | Result |
| --- | --- |
| `NOT EXIST` and `NOT FOUND` | `NOT FOUND` everywhere, also in the client comparisons (owner) |
| English and Indonesian messages | Order, payment and cancel errors that the client shows directly to customers are Indonesian. All other errors are uppercase English (owner) |
| Six errors that were not uppercase, found on 2026-12-20 | Uppercase. The client does not compare them (owner) |
| `GetCart` as the name of a controller and an order utility | The utility is `GetCheckoutCart`. It stays a separate function, although it is used once (owner) |
| 4-space indentation in `cart.router.ts`, template strings with no values, unnecessary `?.`, the unused type `OrderIdParams` | Fixed |
| `Number(Number(x))`, `endSession()` without `await` | Already removed by earlier fixes |

## Open questions

None.

### Closed on 2026-12-20

Found during the work on the tests. The owner decided to correct Q10 and Q13 and to close the others, because the effect is too small for the work. Do not raise them again without a new reason.

| ID | Behavior | Decision |
| --- | --- | --- |
| Q10 | An admin who types `50.000` in a price field saves 50, because the number input reads the dot as a decimal point. The same applies to the package weight, the batch quantity and the shipping fee. | Corrected in the client: `wholeNumberInput` in `utils/price.js` shows `50.000` and sends 50000. No change in the server, which received a normal 50 |
| Q11 | The reply to a product update always has `stock: 0`. | Closed. The client does not use this reply |
| Q12 | A webhook with a valid signature and an order ID that is not an ObjectId gives a 500. | Closed. The server makes all order IDs |
| Q13 | Names and addresses of only spaces are accepted, and a space at the end of a product name passes the duplicate check. | Corrected: trim before the length check, in the server and the client. No change for the courier and the tracking number |
| Q14 | Unclear dates are accepted, such as `2026-02-30`. | Closed. The client uses a date picker. A check for ISO dates would break the shipping form, which sends another format |
| Q15 | Two simultaneous creates with the same product name both succeed. | Closed. Very rare, and an admin can delete one. Replaced by ADR-012: the unique index on the slug stops the second one |
| Q16 | `unit` is ignored when a product is created, but saved when it is updated. | Closed. The client does not send it |
| Q17 | A review has no maximum length. | Closed. An admin can hide the review |
| Q18 | bcrypt uses only the first 72 bytes of a password. | Closed |
| Q19 | A review for another customer's order gives a 404, not a 403. | Keep the 404. AGENTS.md has the exception |
| Q20 | Cart: the last line wins if one `PATCH` has a product twice. Simultaneous adds can exceed the stock. A rejected first add leaves an empty cart. A product ID in capital letters is not found. | Closed. The reservation in `CreateOrder` is the final check |
| Q21 | Orders: Midtrans `cancel` after `capture`, and `failure` on an unpaid order, change nothing. A shipped order with a reversed payment can be marked as delivered. The API accepts a shipping fee of 1.5. | Closed. Cards are not active, the expiry job closes unpaid orders, and ADR-009 makes reversals manual |
| Q22 | Minor: an average of 4.05 shows 4.0. `/me` answers for a deleted user until the cookie expires. Two simultaneous product image updates leave one image unused. An admin order search with only spaces hides orders of deleted customers. The product list sorts capital letters first. Public product routes show `imagePublicID`, `remaining` and `expiredAt`. | Closed |

Answered on 2026-12-19: Q1 and Q2 (ADR-004), Q3 (ADR-006), Q4 (ADR-005), Q5 (P-01), Q6 (ADR-008), Q7 (ADR-007), Q8 (ADR-001, ADR-002, ADR-003), Q9 (Accepted fixes).
