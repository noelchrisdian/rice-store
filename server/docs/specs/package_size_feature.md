# Package sizes

- **Date**: 2026-12-27
- **Status**: planned. The owner decided on 2026-12-27 to build it only after all pages of the customer app are rebuilt. The rules that are not in "Agreed with the owner" still need approval before the work starts. No code is written
- **Major decision**: becomes ADR-017 in [ADR.md](../ADR.md) after the approval. This file holds the details.

## Goal

A customer chooses the size of the package, such as 3, 5 or 10 kg, for one rice. The shop packs each order itself, so all sizes of a rice use the same stock.

### Agreed with the owner (2026-12-27)

- One product has several sizes. A size is not a separate product.
- All sizes of a product share one stock in kilograms.
- The weight in which the rice arrives, usually 25 kg, has no effect on the server.

### Not in this feature

- The admin app. It is separate work.
- Separate photos, descriptions or reviews for each size.
- Switching a size off for some time. An admin removes it and adds it again.
- Sizes with parts of a kilogram, such as 2.5 kg. Stock is counted in whole kilograms (S-03).

## Terms

| Term | Meaning | Do not use |
| --- | --- | --- |
| **Size** | One package weight of a product, with its own price | Variant, option |
| **Line** | One product in one size, in a cart or an order | Item |

## Situation before this feature

- A product has one `price` and one `weightPerUnit`.
- A cart line has a product and a quantity, but no size.
- Stock is already in kilograms, for each product. `Product.stock` changes it to packages.
- An order line already keeps its own `name`, `price` and `weightPerUnit` (ADR-005).

## Data

| Model | Change |
| --- | --- |
| Product | `sizes` replaces `price` and `weightPerUnit`. Each size has `weightPerUnit` and `price`. At least one size |
| Cart line | New required field `weightPerUnit` |
| Order line | No change |
| Inventory | No change |

The weight identifies a size, so a product cannot have the same weight two times. A size has no ID. An order line already stores the weight, so carts and orders use the same value.

`sizes` is saved from the lightest to the heaviest.

## Replies

A product in all public and admin replies:

```json
{
  "name": "Beras Rojo Lele",
  "sizes": [
    { "weightPerUnit": 3, "price": 54000, "stock": 9 },
    { "weightPerUnit": 5, "price": 85000, "stock": 5 },
    { "weightPerUnit": 10, "price": 160000, "stock": 2 }
  ],
  "stockKg": 28
}
```

- `sizes[].stock` is the number of packages of that size, if the customer buys only that size.
- `stockKg` replaces `stock`. The new name prevents that a client reads kilograms as packages.
- Only stock that is not expired counts (ADR-006).

A cart line has `weightPerUnit`, `price`, `quantity` and `stock` next to `product`. Here, `stock` is the highest quantity that this line can have together with the other lines of the same rice. Example: 28 kg of stock and a line with 1 × 10 kg. The 5 kg line then has a `stock` of 3, because 18 kg are left.

## Requests

| Route | Change |
| --- | --- |
| `POST /customers/cart`, `PATCH /customers/cart` | Each product also needs `weightPerUnit` |
| `POST /admin/products`, `PUT /admin/products/:id` | `sizes` replaces `price` and `weightPerUnit` |

The admin form is multipart, so `sizes` is a JSON text, as `imageOrder` is now:

```json
[{ "weightPerUnit": 5, "price": 85000 }, { "weightPerUnit": 10, "price": 160000 }]
```

- `weightPerUnit` and `price` are positive whole numbers.
- An empty list, the same weight two times, or invalid JSON gives `400 'INVALID DATA TYPE'`.
- An edit always contains the complete list of sizes.
- A larger size may cost more or less for each kilogram. The server does not compare the prices.

## Rules

### Cart

- The same rice in two sizes makes two lines. The same rice in the same size makes one line with a higher quantity.
- The stock check adds the kilograms of all lines of one rice, also of lines that are not in the request. With 12 kg of stock and 1 × 10 kg in the cart, 1 × 5 kg gives `400 'INSUFFICIENT STOCK'`.
- A request that only lowers quantities is always accepted. If the stock became smaller, the customer must be able to correct the cart step by step.
- A size that the product does not have gives `404 'SIZE NOT FOUND'`.

### Edited and removed sizes

- A new price applies to carts immediately, as now. Orders keep the old price.
- When an admin removes a size, its cart lines disappear at the next read of the cart, as for a deleted product now. If a checkout finds such a line, it gives the existing message "Ada produk di keranjang yang sudah tidak tersedia. Muat ulang keranjang, lalu coba lagi".
- A changed weight is a removed size and a new size.

### Checkout

- `CreateReservedStocks` first adds the kilograms of all lines of one rice, and then takes them from the batches. This is necessary: the current code handles each line separately with the numbers from before the first line. With two lines of one rice, it can reject an order although there is enough stock.
- Midtrans gets the size in the item name, such as "Beras Rojo Lele 5 kg", and a different item ID for each size. The name of the rice is shortened if necessary, so that the size stays visible within 50 characters.
- If the payment cannot be created, the cart gets the lines back with their sizes.

### Reviews

A customer reviews a rice once for each order, not each size. After the review, all lines of that rice in the order have `reviewed: true`. The current code changes only the first line, so the second size would ask for a review that the server then rejects.

### Activity log

The field `sizes` replaces `price` and `weightPerUnit`, with the complete old and new list, without the calculated `stock`.

## Existing data

- **Products**: each product gets one size with its current `weightPerUnit` and `price`. An admin adds the other sizes later.
- **Carts**: each line gets the current `weightPerUnit` of its product. A line of a deleted product is removed.
- **Orders**: no change.

These steps go into `convert_products.ts`, which already runs once at the release. It is only on the computer of the owner and not in git. It keeps the old fields `price` and `weightPerUnit`, so that a return to the old version is possible. It can run more than once with the same result. The database that the owner uses for development needs the same conversion before this version starts.

The old client cannot work with this version. It already cannot work with the current one (see [STATUS.md](../STATUS.md)), so nothing new is lost. The pages of the customer app read `price`, `weightPerUnit` and `stock`, so they must change together with this feature.

Until the admin app is rebuilt, there is no page to add sizes. The owner can send them with an API client.

## Phases

| Phase | Content |
| --- | --- |
| 1 | Server: products, cart, checkout, reviews, activity log, conversion script, tests, and the updates of `ADR.md`, `AGENTS.md` and `STATUS.md` |
| 2 | Customer app: the product page gets a choice of size, and the cart shows the size of each line. On the home page, a rice with one size keeps "Tambah". A rice with several sizes shows the lowest price, the sizes and "Pilih ukuran", which opens the product page. The specifications of these pages change first |

Start phase 1 only after all pages of the customer app are rebuilt. Until then, the pages use one size for each product, as the server does now.

Release both phases together. Between them, the customer app cannot show products or fill the cart.

## Tests

Follow the test rules in [AGENTS.md](../AGENTS.md).

- **Product**: create and edit with several sizes, the order of the sizes, no size, equal weights, invalid JSON, decimals, and zero. `stock` for each size and `stockKg`, also with expired stock.
- **Cart**: two sizes make two lines, the same size adds up, change and remove one of two sizes, an unknown size, and a missing size.
- **Cart stock**: two sizes together above the stock, exactly the stock, and a lower quantity after the stock became smaller. `stock` of a line next to another size.
- **Removed size**: the line disappears at the next read, and the checkout is rejected.
- **Checkout**: two sizes of one rice from one batch and from two batches, exactly the last kilograms, and too little stock. Cancellation returns all kilograms.
- **Payment**: the names, IDs and total that Midtrans gets. After a failed payment creation, the cart has both sizes again.
- **Review**: one review changes all lines of the rice, and a second review is rejected.
- **Activity log**: the old and new list of sizes, and no entry if nothing changed.
