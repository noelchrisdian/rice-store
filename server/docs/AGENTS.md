# Server coding guide for AI assistants

Scope: `server/src`. Extracted from the `cart`, `inventory` and `order` modules on 2026-12-19, and updated after the approved fixes. Paths are relative to `server/src` unless they start with `client/`.

- Read [ADR.md](ADR.md) before you change `cart`, `inventory`, `order`, code that calls them, or anything about errors, pagination, payment, stock expiry or order data. It holds the decisions and the known defects (F-nn). Existing code is not proof of correct code. A `Proposed` decision is not a rule; ask the user before you act on it.
- Read [STATUS.md](STATUS.md) to see which approved work is complete. Update it when you complete work.

Labels in this guide:

- **Rule**: the reference modules do this consistently. Follow it.
- **Varies**: the modules differ. The text gives the form to use in new code.
- **Accepted**: a rule from an owner decision. The TypeScript modules follow it.
- **Recommended**: not current practice and not approved. Apply it to new code only. Do not refactor existing code for it without a request.

## Project state

The migration to TypeScript is complete. All files in `src` are `.ts`; write new files in TypeScript.

When you migrate a module:

1. Replace each `.js` file with a `.ts` file that has the same base name. Put derived types in a new `<module>.type.ts`.
2. Find every importer of the old path and update it: `grep -rn "<old file name>" src`.
3. Change helper parameters from one object to positional arguments (see Helper).
4. Run `pnpm typecheck` and start the server. `tsc` does not check `.js` files, so it does not find a broken import in them.

## Files

| File | Content |
| --- | --- |
| `<module>.router.ts` | Routes and route-level middleware |
| `<module>.controller.ts` | HTTP input and output |
| `<module>.helper.ts` | Business logic, queries, transactions, socket events |
| `<module>.utils.ts` | Sub-steps of large helpers, and functions that several helpers share. Modules without such functions have none |
| `<module>.model.ts` | Mongoose schema, indexes, hooks, model |
| `<module>.schema.ts` | Zod body schemas. Omit it if there is no body |
| `<module>.type.ts` | Types |

**Rule**: the module folder is singular, in `api/<module>/`. Shared files are in `shared/{error,middleware,service,types,utils}/`, in `snake_case`, usually with a category suffix: `input_validation.utils.ts`.

## Names, imports, exports

- **Rule**: `PascalCase` for functions, controllers, helpers, middleware, models, schemas and types. `camelCase` for local variables. `SCREAMING_SNAKE_CASE` for configuration constants.
- **Rule** (owner, 2026-12-19): make a separate function or a `SCREAMING_SNAKE_CASE` constant only when it is used two or more times. If it is used once, write the code or the value in place. Also write it in place if the function only wraps or renames a one-line check or call, such as `typeof value === 'string'`, however often it is used. A little repetition is better than indirection. The controller and `…Helper` functions that the layers need are exempt.
- **Rule** (owner, 2026-12-19): use `dayjs` for date arithmetic, formatting and differences. Plain `new Date()` is fine for the current time.
- **Rule** (owner, 2026-12-19): name booleans, and functions that return them, for the state they describe, without a prefix such as `is` or `has`: `paid`, `closed`. Names that a library defines, such as `isProduction` and `isPending`, stay.
- **Rule**: controllers use `Get<Plural>`, `Find<Singular>`, `Create…`, `Update…`, and domain verbs such as `CancelOrder`. The helper has the same name plus `Helper`.
- **Rule**: the Mongoose schema is `<Name>SchemaModel`, the model is `<Name>Model`, the Zod schema is `<Name>Schema`. Import a model with a plural alias: `import { OrderModel as Orders } from './order.model.ts'`.
- **Rule**: use one `export { … }` block at the end of the file, and `export type { … }` for types. No default exports and no inline exports.
- **Rule**: relative imports include the real extension (`.ts`). Node runs the TypeScript directly; there is no build step. Use only erasable TypeScript syntax (no `enum`, no parameter properties).
- **Rule**: import order is packages, blank line, then local files.
- **Varies**: in the local group, put `import type` lines first, then value imports sorted by the first imported name. Use `import type` when all the imported names are types.
- **Varies**: formatting. Use 2 spaces, single quotes, no semicolons, no trailing commas, lines up to 100 characters. The server has no formatter configuration.

## Layers

Call direction: router → controller → helper → utils / models.

### Router

**Rule**: `const router: Router = Router()`, one chained call for all routes, `export { router }`. The parent imports it with an alias: `import { router as CartRouter }`.

Authentication is applied where the router is mounted, not in the module router. `app.ts` applies `Authenticated` and `Authorize(role)` to `/admin` and `/customers`. Mount a new protected router under one of these. Put only route-specific middleware, such as `CartLimiter`, in the module router.

### Controller

**Rule**: the body is one `try`/`catch` that calls `next(error)`. It validates input, calls one helper, and calls `SendSuccess`. It has no database queries.

```ts
const FindOrder = async (req: UserRequest, res: Response, next: NextFunction) => {
  try {
    const id = await ValidationInput(ObjectIdSchema, req.params.id)
    const order = await FindOrderHelper(id, req.user!)
    SendSuccess(res, order, 'Order fetched successfully')
  } catch (error) {
    next(error)
  }
}
```

- **Rule**: use `UserRequest` when the handler reads `req.user`, and `Request` when it does not. `req.user!` is permitted only on routes behind `Authenticated`.
- **Rule**: validate each path ID separately with `ObjectIdSchema`, as above.

### Helper

- **Rule**: take validated values and, when needed, `user: UserAuthentication`. Do not take `req` or `res`. Arguments are positional. For a write, the order is `data`, then IDs, then `user`, then the uploaded `file`.
- **Rule**: check ownership in the helper, after the document loads. The mismatch error is `403 'USER NOT AUTHORIZED'`. See `FindOrderHelper` and `CancelOrderHelper`. Exception: creating a review for another customer's order gives `404 'ORDER NOT FOUND'` (Q19).
- **Accepted** (F-12): when a path has a parent ID and a child ID, query the child with both: `{ _id: inventoryId, product: productId }`, as in `FindInventoryHelper`.
- **Rule** (owner, 2026-12-19): declare the return type of every helper and utils function, such as `Promise<OrderDetail>`.

### Utils

**Rule**: pass `session` as the last argument when the function runs inside the caller's transaction. Group functions with `// *************** <SECTION> ***************` comments.

## Security

- **Accepted** (S-02): the browser address of the client is `CLIENT_ORIGIN` in `core/config.ts`, from the setting `CLIENT_URL`. It must be the exact address without a slash at the end, otherwise nobody can sign in or order. CORS, the socket, `VerifyOrigin` and the Midtrans links use it. `VerifyOrigin` rejects writes from other websites. Mount new routers after it in `app.ts`.
- **Accepted** (S-10): the webhook checks `signature_key` before it calls Midtrans. It is mounted before `VerifyOrigin`. Midtrans signs with the Signature Secret Key (`MIDTRANS_SIGNATURE_KEY`), not with the Server Key. Since 2026-10-28 these two can be different. Without the setting, the Server Key is used, which is correct only for an old account with unchanged keys.

- **Accepted** (S-16): a new password, phone number or email needs the current password. A wrong or missing one gives `403 'CURRENT PASSWORD INCORRECT'`. It is not a 401, because the clients read 401 as "signed out". `PasswordLimiter` counts only these 403 replies, for each account, so do not use another 403 behind it.

## Types

- **Rule**: use `type`. The one `interface` is `UserRequest`, because it extends the Express `Request`.
- **Rule**: derive types from the runtime source: `InferSchemaType<typeof OrderSchemaModel>` and `z.infer<typeof CartSchema>`. Build populated variants with `Omit<…> & { … }`.
- **Rule**: type populated paths with the generic: `.populate<{ products: PopulatedCartItem[] }>(…)`. Do not use `as any`.
- **Accepted** (F-07): a populated reference can be `null` if its document was deleted. Include `| null` in the type and handle it, as in `cart.type.ts` and `order.type.ts`.
- **Rule**: `noUncheckedIndexedAccess` is on. Check the result of `const [doc] = await Model.create([…], { session })` and throw `500 'FAILED TO CREATE …'` if it is missing.
- **Rule**: put corrections for incomplete package types in `shared/types/`, as in `midtrans.type.ts`.

## Validation

- **Rule**: validate bodies with `await ValidationInput(Schema, req.body)`. A failure gives `400 'INVALID DATA TYPE'` with an `errors` string array.
- **Rule**: body schemas are `.strict()`.
- **Accepted** (F-07): use `ObjectIdSchema` for IDs inside bodies. A plain `z.string()` lets a bad ID reach Mongoose and gives a 500.
- **Accepted** (F-11): reject empty values. `z.coerce.number()` changes `''`, `null` and `false` to `0`, and `z.coerce.date()` changes `null` to 1970-01-01. Use `NumberInputSchema` and `DateInputSchema` from `shared/types/input_schema.type.ts`.
- **Accepted** (ADR-003): validate pagination with `PaginationSchema` from `shared/types/pagination.type.ts` and `ValidationInput`: `page` is at least 1, default 1; `limit` is 1 to 100, default 10.
- **Accepted** (Q13): put `.trim()` before `.min(…)` for names, addresses and review comments, in the server and the client schema.
- **Rule**: do not use `String(req.query.x)`. A missing value becomes the text `undefined` (X-04).

## Errors and responses

- **Rule**: throw `new ErrorResponse(status, message, errors?)` from `shared/error/error_response.ts`. ADR-002 makes it the only application error class.
- `ErrorHandler` also maps JWT errors to 401, duplicate keys to `400 '<FIELD> EXISTED'`, and Multer and body-parser errors to 4xx. Every other error becomes `500 'INTERNAL SERVER ERROR'`. It logs each 5xx and adds the `errorID` to the reply.
- **Accepted** (ADR-014): if you catch an error and do not throw it again, call `LogError(error, { source, reference })` from `shared/service/error_log.service.ts`, not `console.error`. Never log a whole error object, a body or a header: a Midtrans error can contain the server key.
- **Rule**: never return a password. `user.model` removes it in `toJSON`, but `.lean()` and `aggregate` skip that. Exclude it in those queries (X-02).
- **Rule** (owner, 2026-12-20): order, payment and cancel errors that the client shows directly to customers are Indonesian sentences. All other error messages are uppercase English. Success messages are sentence case.
- **Rule** (owner, 2026-12-20): a missing record is `… NOT FOUND`.
- The client compares some message strings, so search `client/src` before you change a message (F-15).
- **Rule**: reply with `SendSuccess(res, data, message, status?)`. Pass `201` for a create. The body is `{ data, code, message }`.

## Database

- **Rule**: schemas use `{ timestamps: true }`. Declare compound indexes after the schema, for the actual filter and sort fields.
- **Varies**: use `.lean()` for reads that return the document without changes. Do not use it when you need virtuals (`Product.stockKg`) or `.save()`.
- **Rule**: list endpoints run `find` and `countDocuments` in `Promise.all` and return `{ <items>, meta }`, where `meta` is the `Page` type. `skip` is `(page - 1) * limit`.

### Transactions

**Rule**: use a transaction when one operation writes more than one document. This needs a MongoDB replica set.

```ts
const session = await mongoose.startSession()
try {
  return await session.withTransaction(async () => {
    // every read and write in the operation uses the session
    return result
  })
} finally {
  await session.endSession()
}
```

- Session syntax: `.session(session)` on queries, `{ session }` in the options of writes, and an array as the first argument of `Model.create`.
- **Rule**: await `endSession()`.
- **Rule** (ADR-010): when a transaction counts or selects documents that a simultaneous request can add or remove, first write to one document that all these requests share, so that they conflict and retry. Addresses update `updatedAt` on the user. See `CreateAddressHelper`.
- **Rule** (S-04): change cart lines with `updateOne`, and find the line with `$elemMatch` on the product ID and `weightPerUnit`. Do not load a cart and `save()` it; a simultaneous checkout corrupts it.
- **Accepted** (F-13): call external services outside the transaction, and emit after the commit, outside the `try` that aborts it.
- **Rule** (S-12): use `session.withTransaction(…)`, which retries temporary write conflicts. The callback can run more than once, so load the documents inside it and do not change outer variables.
- **Rule** (S-14): add `.catch((error) => LogError(error, { source: 'IMAGE DELETION', reference: <image ID> }))` to each `cloudinary.uploader.destroy` call, so that a failed cleanup does not hide the first error. This applies to avatars. Product, review and delivery proof images use `DeleteImages`.
- **Rule** (ADR-015): an admin route that changes shop data calls `LogActivity` from `api/activity/activity.utils.ts` in the same transaction. Read the old values in that transaction, and get the changes with `CompareValues`. Do not record image links or personal data of customers.
- **Rule**: emit socket events after the commit: `GetIO().to('admin').emit('orders:event', { orderID, type })`.

- **Rule** (S-23): when an update depends on the current status, put that status in the update filter, also if the code checked it before. Reply with the error of the first check if nothing matches.

### Stock

- `Inventory.quantity` and `remaining` are kilograms. Cart and order `quantity` are packages. Convert with `quantity * weightPerUnit` of the same line.
- **Rule** (ADR-018): all sizes of a product share its stock. Add the kilograms of all lines of one product before you compare them with the stock or take them from the batches. See `CheckStock` and `CreateReservedStocks`.
- **Accepted** (S-03): batch quantities are whole kilograms.
- `reservedStocks` on an order records the kilograms taken from each batch. `RestoreReservedStocks` uses it to return them.
- **Rule**: take stock from the oldest `receivedAt` first, with a guarded atomic update: `{ _id, remaining: { $gte: take } }` and `$inc`. See `CreateReservedStocks`.
- `Inventory.status` is set by a `pre('save')` hook. `findOneAndUpdate` and `updateOne` do not run it. Set `status` in the update, or call `.save()` after it. The `.save()` after `findOneAndUpdate` in `UpdateInventoryHelper` looks redundant, but it is what updates `status`.
- **Accepted** (ADR-006): `expiredAt` decides if stock can be sold. Stock queries must include `expiredAt: { $gt: new Date() }`. `status` is information only.
- `Product.stockKg` (kilograms) and `sizes[].stock` (packages, if only that size is bought) need `.populate('inventories', 'remaining expiredAt')`. Without `expiredAt` they are 0.
- **Accepted** (ADR-007): `AddItem` must reject a quantity above the stock. Check the quantity already in the cart plus the added quantity. Use `CheckStock` in `cart.helper.ts`.
- The cart checks are an early warning. The reservation in `CreateOrder` is the final check.

### Products

- **Accepted** (ADR-018): price and weight are in `sizes`, from the lightest to the heaviest. The weight identifies a size, so a product cannot have the same weight two times. A size has no ID.
- **Accepted** (ADR-012): the slug comes from the name. Set it in the helper with `CreateProductSlug`, not in a `save` hook, because `findOneAndUpdate` skips hooks. Only the public product routes use the slug; all other routes use the ID.
- **Accepted** (ADR-013): for lists of images use `ReceiveImages` in the router, and `UploadImages` and `DeleteImages` from `shared/service/image.service.ts` in the helper. The transaction that removes an image also adds its ID to `ImageCleanups`; call `DeleteImages` after the commit. It never throws, and a job retries what fails. `ImageCleanupModel` is in the same service file, because it has one field and exists only for the image cleanup; module models stay in `<module>.model.ts`.

### Reviews

- **Accepted** (ADR-018): a customer reviews a product once for each order, not each size. `CreateReviewHelper` sets `reviewed` on all lines of that product.
- **Rule** (owner, 2026-12-19): a hidden review (`deleted: true`) does not count in any rating or star count. The admin list still shows it, so `meta.total` includes it.
- **Accepted** (ADR-013): `CreateReviewHelper` runs `CheckReviewAllowed` before the upload and again in the transaction. Keep both: the first prevents uploads for a rejected review, the second stops a simultaneous review.

### Order data

- **Accepted** (ADR-005): an order line stores `name`, `price` and `weightPerUnit` from the time of purchase. Read these for invoices and order details. Use the populated `product` only for the image, links and reviews. The fields are optional, because old orders can be without them.

- **Accepted** (ADR-010): `shipping.address` is the delivery address of the order, copied at checkout. Do not use the saved address for it. Users have no address field. Update single fields of `shipping`; do not replace the whole object.

### Payment

- **Accepted** (S-08): days follow WIB. For the start of a day or month use `dayjs.utc().add(7, 'hour').startOf('day').subtract(7, 'hour')`, with `dayjs.extend(utc)` in the file. `utcOffset(7).startOf(…)` can be one hour wrong on a server with daylight saving time (S-26). The ranges `7d`, `30d` and `90d` include today (S-22). Income counts on `payment.paidAt`; order lists filter on `createdAt`.
- **Accepted** (S-05): each Midtrans call needs a 10-second timeout. The package sets none.
- The Midtrans sandbox (`isProduction: false`) is intentional. Do not change it without a request.
- **Rule** (ADR-017): `shipping.fee` comes only from `CalculateShippingFee`. The Midtrans amount contains it, `totalPrice` does not. The amount that the customer pays is `totalPrice + shipping.fee`.
- **Rule** (ADR-017): a COD order has the payment status `pending` while it is processed and shipped. So `pending` alone does not mean "waiting for an online payment"; check `payment.method` too. Orders from before 2026-12-31 have the method `midtrans`.
- **Rule** (ADR-017): `CancelOrderLocally` with `cancel` puts the products back into the cart, with `expire` it does not.
- **Rule** (ADR-016): an order with `shipping.deliveryMethod` `courier` has a courier and a tracking number. An order with `self-delivery` has neither.
- Read the payment state from `client.transaction.notification(data)`, which asks Midtrans for it. Do not trust the webhook body.
- **Accepted** (ADR-004): a job expires unpaid orders after `payment.expiryTime` and restores their stock, the same job asks Midtrans every 5 minutes about the other unpaid online orders, because a notification can get lost, cancellation also cancels the Snap session, and a payment on a cancelled order is flagged for an admin in `payment.latePaymentAt`. Use `CloseMidtransPayment`, `ApplyMidtransStatus` and `CancelOrderLocally` in `order.utils.ts`; do not change a payment status in another way.
- **Accepted** (ADR-009): a `deny` does not close an unpaid order. A `deny` of the successful transaction is a reversal: it sets `payment.reversedAt`, and restores the stock only if the order is not shipped. Add to `payment.history`; do not change or remove its entries.
- **Accepted** (P-06): prices are whole numbers. Midtrans rejects decimals.
- **Rule**: names in the Midtrans request have at most 30 characters (limit of BCA) and product names at most 50. A product link is not sent, because its limit of 50 characters is too short. Phone numbers must start with `+62`, otherwise BNI rejects the payment.
- Do not start the server with the `DB_URL` in `.env` for a test. It is a hosted database, and the expiry job changes orders at start-up. Set a local `DB_URL` in the command.
- `payment.midtransTransactionID` holds the Snap token while the order is pending, and the Midtrans transaction ID after a final webhook. `payment.url` is the link to the payment page, which the client opens to pay later.

## Tests and checks

Run `pnpm test` and `pnpm typecheck` after each change. `pnpm test tests/cart` runs one folder, and `pnpm test --coverage` writes a report to `coverage/`. The first run downloads MongoDB.

- The tests start the real `app.ts` with an in-memory MongoDB replica set and fakes for Midtrans and Cloudinary. `vitest.config.ts` sets all environment values, so `.env` is not used.
- **Rule**: a test file imports its helpers from `tests/support/`. `setup.ts` imports `database.ts` before anything from `src`, because `src` reads `DB_URL` when it loads. Keep that order.
- **Rule** (owner, 2026-12-20): one folder for each module, and each rule is tested in one place. Rules for all routes (sign-in, roles, origin, request limits, page limits, upload type and size, error mapping) are in `tests/shared/`.
- **Rule**: send HTTP requests to the real routes with `Request`, and check the reply and the saved data. Call a function directly only when a request cannot reach it, such as the expiry job.
- **Rule**: take the expected result from ADR.md, this file or the owner, not from the current code. If the rule is not clear, ask.
- **Rule** (owner, 2026-12-20): `it.fails` marks a known defect from ADR.md. It passes while the defect exists and fails after the correction. Then change it to `it`.
