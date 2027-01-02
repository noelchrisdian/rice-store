# Error log and activity log

- **Date**: 2026-12-24
- **Status**: agreed with the owner. Both phases are implemented (2026-12-24).
- **Major decisions**: ADR-014 and ADR-015 in [ADR.md](../ADR.md). This file holds the details.

## Goal

- The developer can trace each server error: what failed, where, and for whom.
- An admin can see who changed shop data, when, and what changed.

### Not in this feature

- The client. The owner rebuilds it in separate work.
- An external service such as Sentry, and alerts. Look at this again when the shop has real customers.
- A log of all requests, and of rejected requests (4xx).
- Actions of customers, sign-ins, and changes to an admin's own profile.
- Stock changes by orders. The order records which stock it used, in `reservedStocks`.

## Terms

| Term | Meaning | Do not use |
| --- | --- | --- |
| **Error log** | Technical failures, for the developer | Activity, event |
| **Activity log** | Changes that admins make to shop data | Business log, audit log |
| **Error ID** | The short ID that a 5xx reply and its error log entry share | Request ID |
| **Item** | The product, inventory, order or review that an admin changed | Target, resource |

## Situation before this feature

- `ErrorHandler` logs only unknown errors. An `ErrorResponse` with a 500 or 502 leaves no entry.
- An entry does not show the route, the user or the time. Most background failures are printed as `${error}`, which has no stack trace.
- Cloudinary can reject with a plain object, which is printed as `[object Object]`.
- Railway deletes logs after 7 days on the Hobby plan of the owner.
- Nothing records which admin made a change. Most admin helpers do not receive the ID of the admin.

## Phase 1: error log

### What is logged

- Each 5xx reply.
- Each failure in background work: the payment webhook, order expiry, image deletion, and the undo of an order or a payment session.
- A crash: an error outside a request that no code handles.

A 4xx reply is not logged, with two exceptions:

- **Payment creation**: if Midtrans fails during checkout, the customer gets a 400. This is a real failure, so it is logged. The reply has no `errorID`. The entry has `source` and the order ID, but no route or status.
- **Webhook**: each failure after the signature check is logged, also with a 4xx, because no person sees that reply. A wrong signature is not logged. The entry has `source` and the order ID, but no route or status.

One failure gives one entry. The webhook and the unclear payment status log an error and then throw it, so `ErrorHandler` must not log it a second time. `LogError` remembers each error object and returns its first ID.

### Where it goes

1. Print the entry as one line of JSON, with `level: "error"` and `message`. Railway makes its fields searchable only if the entry is on one line.
2. Save the same entry in the collection `ErrorLog`. MongoDB deletes it after 90 days with a TTL index.

If the save fails, for example because the database is down, the printed line is the only record. A failed save never changes the reply and never causes another entry. The reply does not wait for the save.

There is no endpoint. The developer searches for the `errorID` in Atlas.

### Fields

| Field | Content | Empty when |
| --- | --- | --- |
| `errorID` | 8 random characters | Never |
| `createdAt` | Time | Never |
| `message` | Error message | Never |
| `stack` | Full stack trace | The error has none |
| `function` | Function in our code where the error happened | Unknown, see below |
| `location` | File and line in our code, such as `src/api/cart/cart.helper.ts:145` | Unknown, see below |
| `status` | Status code of the reply | Background work, crash, payment creation, webhook |
| `method`, `route` | Request method and path, without the query text | Background work, crash, payment creation, webhook |
| `user` | User ID | Not signed in, background work, crash, payment creation, webhook |
| `source` | `PAYMENT CREATION`, `ORDER UNDO`, `SNAP CANCEL`, `WEBHOOK`, `ORDER EXPIRY`, `IMAGE DELETION`, `IMAGE CLEANUP`, `DATABASE` or `CRASH` | Another request |
| `reference` | The order ID or image ID | There is none |

`function` and `location` come from the first line of the stack trace that is in `src/`. Tested on 2026-12-24 with Node 24:

| Error | Function and location |
| --- | --- |
| Thrown in our code | Known |
| Mongoose, when it reads | Known |
| MongoDB, when it saves a new record | Not known. The trace has only library code, also with 30 lines. Use the route |
| Cloudinary, upload | Only the location in `multer.service.ts`. `CloudinaryUploader` makes an `Error` from the plain object of Cloudinary, in a function without a name |
| Cloudinary, deletion | Not known, because its errors can be plain objects. The entry has the image ID |

### Private data

- Never log the request body, the query text, cookies, headers, passwords or tokens.
- Log only `message` and `stack` of an error, never the whole error object. Errors of the Midtrans library can contain the request with the server key.
- Known limit: the message of a library can contain a value, such as an email address in a duplicate key error.

### Error ID in the reply

Each 5xx reply gets the field `errorID`. Other replies do not change.

```json
{ "data": null, "code": 500, "message": "INTERNAL SERVER ERROR", "errorID": "3f9a1c07" }
```

### Crash

The server logs the error, waits 2 seconds so that the save can finish, and then stops with exit code 1. It must not continue, because its state is unknown. Railway starts it again if the restart setting of the service is on. The owner checks this setting.

## Phase 2: activity log

### Actions

| Route under `/admin` | `type` | `action` |
| --- | --- | --- |
| `POST /products` | `product` | `created` |
| `PUT /products/:id` | `product` | `updated` |
| `DELETE /products/:id` | `product` | `deleted` |
| `POST /products/:productId/inventories` | `inventory` | `created` |
| `PUT /products/:productId/inventories/:inventoryId` | `inventory` | `updated` |
| `PATCH /orders/:id/shipped` | `order` | `shipped` |
| `PATCH /orders/:id/edit-shipping` | `order` | `updated` |
| `PATCH /orders/:id/delivered` | `order` | `delivered` |
| `PATCH /products/:id/reviews/:reviewId` | `review` | `hidden` or `restored` |

A new admin route that changes shop data must also write an entry.

### Entry

```json
{
  "admin": { "id": "…", "name": "Noel" },
  "type": "product",
  "action": "updated",
  "item": { "id": "…", "name": "Beras Pandan" },
  "changes": [{ "field": "price", "from": 70000, "to": 75000 }],
  "createdAt": "2026-12-24T03:00:00.000Z"
}
```

- The names are copies. A later rename or deletion does not change an old entry.
- `item.name` is the product name for a product, an inventory and a review. An order has no name, so its entry has only the ID.
- A create has only `to` values, and a deletion has only `from` values.
- An edit contains only the fields that changed. An edit without a change makes no entry.

| Item | Recorded fields |
| --- | --- |
| Product | `name`, `sizes` (the complete list, ADR-018), `description`, `unit`, `images` (the number of images) |
| Inventory | `quantity`, `remaining`, `receivedAt` |
| Order | `status`, `deliveryMethod`, `courier`, `fee`, `trackingNumber`, `shippedAt`, `deliveredAt` |
| Review | `deleted` |

- `images` is recorded when an image is added or removed, also if the number stays the same. If only the order changes, the entry has the field `imageOrder` without values.
- Values that the server calculates from other fields are left out: `slug`, `expiredAt` and the inventory `status`.
- Image links are left out, because a replaced image is deleted. Names, phone numbers and addresses of customers are left out.
- A product deletion makes one entry. It also has the fields `stock` (remaining kilograms of all its inventories) and `reviews` (the number of deleted reviews).

### Saving

- Save the change and its entry in one transaction. If the entry cannot be saved, the change is not saved, and the admin gets a 500.
- Read the old values in the same transaction as the change. A value that was read earlier can be out of date when two admins edit one item.
- These changes had no transaction before and now have one: product creation, the three order changes, and the review change. Uploads stay outside the transaction, and a failed transaction deletes the uploaded images, as before.
- The entry needs the name of the admin. If the account no longer exists but its session is still valid (up to 6 hours), the change gets `404 'USER NOT FOUND'` and is not saved.
- No route edits or deletes entries. They are kept forever.

### Reading

`GET /admin/activities`, for admins only. Newest first.

| Query | Meaning |
| --- | --- |
| `page`, `limit` | As in the other lists |
| `type` | `product`, `inventory`, `order` or `review` |
| `item` | The ID of one item. For a product, this does not include its inventories and reviews |

The reply is `{ activities, meta }`, with the same `meta` as the other lists. An unknown `type` or an invalid `item` gives `400 'INVALID DATA TYPE'`. An item without entries gives an empty list.

The remaining stock can differ between two entries of one inventory, because orders use stock without an entry. The client can show a note about this.

## Phases and release

One commit for each phase, on the branch `server-typescript-upgrade`.

| Phase | Content |
| --- | --- |
| 1 | Error log |
| 2 | Activity log |

No existing data changes. MongoDB creates the two new collections when the server starts. The activity log starts empty: earlier changes are not recorded.

## Tests

Follow the test rules in [AGENTS.md](../AGENTS.md).

**Phase 1**, in `tests/shared/`:

- An unknown error, an `ErrorResponse` with a 500, and a 502: each reply has an `errorID`, and one entry has the same ID.
- A 4xx makes no entry and its reply has no `errorID`. A failed payment creation makes an entry, and its reply has no `errorID`.
- A webhook failure with a 4xx makes one entry. A wrong signature makes none.
- The function and location of an error in our code, and an error without a stack trace.
- The entry does not contain the body, the query text or the cookie.
- The database save fails: the reply does not change, and the line is printed.
- Each kind of background work makes one entry with its source and reference.
- A crash: the entry is saved and the exit code is 1.

**Phase 2**, in `tests/activity/` and `tests/shared/access.test.ts`:

- Each action makes one entry with the admin, the item and the correct changes.
- An edit without a change makes no entry. A rejected change makes no entry.
- An admin whose account is deleted: the change gets a 404 and is not saved.
- The change cannot be saved at the end of the transaction: no entry stays.
- The entry cannot be saved: the item does not change, and uploaded images are deleted.
- Two simultaneous edits of one item: the `from` value of the second entry is the `to` value of the first.
- The names in old entries stay the same after a rename and a deletion.
- The list: order, pages, both filters and invalid values. A customer cannot read it.
