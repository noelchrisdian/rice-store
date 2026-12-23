# Customer addresses

- **Date**: 2026-12-20
- **Status**: agreed with the owner. All three steps are implemented on the server (2026-12-23). The client is not started: the owner plans to rebuild it.
- **Major decisions**: ADR-010 and ADR-011 in [ADR.md](../ADR.md). This file holds the details.

## Goal

A customer saves several addresses, each with a map position, and picks one at checkout. The order keeps a copy of that address, so the courier has the correct place and contact person, and old orders do not change.

### Not in this feature

- The client, including the Leaflet map. It comes later, but step 2 needs it (see [Delivery steps](#delivery-steps)).
- Separate fields for province, city, district or postal code.
- Road distance, and shipping fees based on distance.
- A change of the address on an existing order.
- Admin access to the saved addresses of a customer.

## Terms

| Term | Meaning | Do not use |
| --- | --- | --- |
| **Address** | A delivery place that a customer saved, with its position and recipient | Location |
| **Label** | The customer's name for the address, such as "Rumah" or "Kos" | Address name |
| **Recipient** | The person the courier contacts. This can be someone other than the account owner | Contact, receiver |
| **Notes** | Directions that help the courier find the place | Description |
| **Default address** | The one address that the client preselects at checkout | Main or primary address |
| **Delivery address** | The copy of an address that an order keeps | Order address |
| **Delivery area** | The circle around the store in which the store delivers | Coverage, range |

## Situation before this feature

- `User.address` is one required text field. Sign-up, profile edit, the admin pages, order details, invoices and Midtrans use it.
- An order stores no address. Order details and invoices show the current profile address, so they change when the customer edits the profile. ADR-005 corrected the same type of defect for product prices.
- `POST /customers/orders` has no body.

## Address

The module is `src/api/address/`, with the files `address.router.ts`, `address.controller.ts`, `address.helper.ts`, `address.utils.ts`, `address.model.ts`, `address.schema.ts` and `address.type.ts`.

| Field | Type | Required | Rule |
| --- | --- | --- | --- |
| `user` | ObjectId, `ref: 'User'` | Yes | From the signed-in user, never from the body |
| `label` | String | Yes | Trimmed, 1 to 50 characters. Two addresses can have the same label |
| `recipientName` | String | Yes | Trimmed, 1 to 255 characters |
| `phoneNumber` | String | Yes | E.164, such as `+6281234567890`. Not unique |
| `fullAddress` | String | Yes | Trimmed, 5 to 255 characters |
| `latitude` | Number | Yes | -90 to 90 |
| `longitude` | Number | Yes | -180 to 180 |
| `notes` | String | No | Trimmed, up to 255 characters |
| `default` | Boolean | Yes | Set by the server, never from the body |

The link goes only from the address to the user. The user model does not store a list of address IDs, because a second record of the same link can become incorrect (owner, 2026-12-20). To get the addresses of a customer, search by `user`.

Use `NumberInputSchema` for the coordinates, so that an empty value is not changed to 0 (F-11).

Indexes:

- `{ user: 1, createdAt: -1 }` for the list.
- `{ user: 1 }`, unique, only for documents with `default: true`. The database then rejects a second default address.

### Limit

A customer can have up to 10 addresses. The next one gives `400 'ADDRESS LIMIT REACHED'`.

The limit is strict, also for simultaneous requests (owner, 2026-12-20). A count inside a transaction is not sufficient, because two requests can both count 9. So the create transaction first updates `updatedAt` on the user document, and then counts. Two simultaneous requests then conflict on that document, and `withTransaction` runs one of them again with the new count.

### Default address

1. The first address becomes the default automatically.
2. A customer with at least one address always has exactly one default address.
3. A new default replaces the old one. There is no action that only removes the default.
4. If the default address is deleted, the most recently created remaining address becomes the default.
5. Setting the current default again succeeds and changes nothing.

Creating, deleting and setting a default can write more than one document, so use a transaction. Remove the old default before you set the new one, because of the unique index.

The delete transaction also updates `updatedAt` on the user document first. If not, a delete of the only address and a create at the same moment can leave one address and no default.

### Delivery area

- The center is the store: latitude `-7.505165`, longitude `110.207374`.
- The radius is 10 km in a straight line. Exactly 10 km is accepted.
- Keep the position and the radius as constants in `core/config.ts`.
- Calculate the distance with the haversine formula in `address.utils.ts`. No package is necessary.
- Check it when an address is created or edited, and again at checkout. The second check covers addresses that were saved before the store moved or the radius became smaller. Such an address stays in the list, but the customer cannot use it at checkout, or edit it without a new position.

For reference, the center of Magelang is about 3 km from the store and Borobudur is about 11 km, so Borobudur is outside the area.

The server cannot check that `fullAddress` and the map position describe the same place.

## Endpoints

All URLs are under `/customers`. The customer router mounts the address router at `/addresses`, so only signed-in customers can use it.

| Method | URL | Action | Success |
| --- | --- | --- | --- |
| GET | `/addresses` | All addresses of the customer, default first, then newest. No pagination. An empty list is a success | 200 |
| POST | `/addresses` | Create | 201, the new address |
| PATCH | `/addresses/:id` | Edit. Does not change the default | 200, the updated address |
| PATCH | `/addresses/:id/default` | Set as the default. No body | 200, the updated address |
| DELETE | `/addresses/:id` | Delete permanently | 200, the deleted address |

There is no `GET /addresses/:id`, because the list contains all the data.

POST and PATCH `/addresses/:id` use the same body. PATCH needs all the required fields too. If `notes` is missing, the saved notes stay. To remove them, send an empty text.

```json
{
  "label": "Kos",
  "recipientName": "Budi",
  "phoneNumber": "+6281234567890",
  "fullAddress": "Jalan Contoh 1, Magelang",
  "latitude": -7.4767,
  "longitude": 110.2181,
  "notes": "Pagar hijau, di sebelah warung"
}
```

### Errors

| Case | Reply |
| --- | --- |
| Invalid body, unknown field or invalid ID | `400 'INVALID DATA TYPE'` |
| Position outside the delivery area | `400 'ADDRESS OUTSIDE DELIVERY AREA'` |
| More than 10 addresses | `400 'ADDRESS LIMIT REACHED'` |
| The address does not exist | `404 'ADDRESS NOT FOUND'` |
| The address belongs to another customer | `403 'USER NOT AUTHORIZED'` |

## Orders

### Checkout

`POST /customers/orders` gets a required body:

```json
{ "address": "<address ID>" }
```

The server does not use the default address when the ID is missing. It replies with a 400. The client preselects the default and sends its ID. A silent choice by the server could hide a client defect and send the order to the wrong place.

Read and check the address inside the order transaction, before the stock is reserved. A failed check must not change the cart or the stock.

| Case | Reply |
| --- | --- |
| `address` is missing or is not a valid ID | `400 'INVALID DATA TYPE'` |
| The address does not exist | `404 'Alamat pengiriman tidak ditemukan'` |
| The address belongs to another customer | `403 'USER NOT AUTHORIZED'` |
| The address is outside the delivery area | `400 'Alamat pengiriman berada di luar jangkauan pengiriman'` |

### Delivery address

The order stores a copy in `shipping.address`: `recipientName`, `phoneNumber`, `fullAddress`, `latitude`, `longitude` and `notes`. It does not store the label or the ID of the saved address.

- A later edit or deletion of the saved address does not change the order.
- Customers can edit and delete an address at any time, also while an order is open.
- The address of an existing order cannot be changed. The customer can cancel an unpaid order and place it again. For a paid order, the customer contacts the store.
- Customers see the delivery address on their own orders. Admins see it on all orders, and do not see the saved addresses.
- The order model requires all the fields except `notes` (owner, 2026-12-23). An order from before this change can be read and shipped, but `order.save()` fails on it, so payment, cancellation and expiry fail.

### Midtrans

| Midtrans field | Name and phone number | Email | Address |
| --- | --- | --- | --- |
| `customer_details` | Account | Account | None |
| `billing_address` | Account | Account | `fullAddress` of the delivery address |
| `shipping_address` | Recipient | Account | `fullAddress` of the delivery address |

After this change, Midtrans does not use `User.address`.

## Delivery steps

| Step | Content | Release |
| --- | --- | --- |
| 1 | The address module and its tests | Can go live alone. It changes no existing behavior |
| 2 | The address at checkout, the copy on the order, Midtrans | Together with the client. The current checkout page sends no body and would get a 400 |
| 3 | Remove `User.address` from sign-up, profile edit, the admin user list and the order replies | Together with the client. The current sign-up and profile pages send `address` and get a 400 |

There are no real users, and the hosted database has only test data (owner, 2026-12-20). So no data is converted:

- Existing test customers start with no saved addresses. Their profile address has no position, so it cannot become an address.
- Delete all test orders before the first start of the server with step 2, because the order model requires a delivery address.
- Remove the old `address` value from the test users, or clear them. Mongoose ignores it, but replies that read the raw user document would still contain it.

## Tests

Follow the test rules in [AGENTS.md](../AGENTS.md).

**Step 1**, in `tests/address/`:

- Each field: its limits, missing values, spaces only, unknown fields, and an attempt to send `user` or `default`.
- Positions just inside and just outside 10 km, on create and on edit.
- An edit without `notes` keeps the saved notes, and an empty text removes them.
- The five rules for the default address, and two simultaneous first addresses.
- The limit of 10, also with several simultaneous create requests from a customer who has 9 addresses: exactly one succeeds.
- Edit, delete and set as default with the address of another customer, and with an unknown ID.
- The list contains only the customer's own addresses, in the correct order.

**Step 2**, in `tests/order/`:

- Each error in the checkout table, with no change to the cart or the stock.
- The order does not change after the saved address is edited or deleted.
- The recipient and address that go to Midtrans.
- Existing tests that call `POST /customers/orders` must send an address: `order/create.test.ts`, `order/snap.test.ts` and `inventory/update.test.ts`.

**Step 3**, in `tests/user/`: sign-up and profile edit reject an `address` field, and no reply contains an address on a user.
