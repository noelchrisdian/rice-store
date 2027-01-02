# Package sizes

- **Date**: 2026-12-27
- **Status**: approved by the owner on 2027-01-02. Phase 1, the server, and phase 2, the customer app, are built, tested and approved on 2027-01-02
- **Built product page**: [phone](../../../customer/docs/design/product/phone.jpg), [desktop](../../../customer/docs/design/product/desktop.jpg). The other pages are in `customer/docs/design/`
- **Major decision**: ADR-018 in [ADR.md](../ADR.md). This file holds the details.

## Goal

A customer chooses the size of the package, such as 3, 5 or 10 kg, for one rice. The shop packs each order itself, so all sizes of a rice use the same stock.

### Agreed with the owner (2026-12-27)

- One product has several sizes. A size is not a separate product.
- All sizes of a product share one stock in kilograms.
- The weight in which the rice arrives, usually 25 kg, has no effect on the server.

### Agreed with the owner (2027-01-02)

- This feature comes before the new admin app, so that its product pages are built for several sizes from the start. The old admin pages get no change.
- No product card has a button, also not for a rice with one size. The buyer chooses the size on the product page.
- A product card shows only the photo, the name and the starting price. It has no sizes, no rating and no number sold.
- On the product page, no size is selected at first. A rice with only one size is already selected.
- The price per kg is the same for all sizes now, so it is shown only for one size at a time. Each size still has its own price, so that a discount is possible later.
- The weight is always visible after the name, such as "Beras Rojo Lele 5 kg", as on the invoice.
- The rules for the cart page, "Beli lagi" and the review links in [Customer app](#customer-app).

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

A cart line has `weightPerUnit`, `price` and `quantity` next to `product`, and `product` has `stockKg`. The server sends no limit for a line: the limit changes with each press on plus or minus, before the request goes out, so the customer app calculates it.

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

The old client cannot work with this version. Its admin pages already fail with the current server: adding a product sends the photo in the old field, shipping an order has no `deliveryMethod`, and only the address in `CLIENT_URL` may send changes. Only changing a price without a new photo still worked. So the release also needs the new admin app.

Before the conversion, this version shows products without a size and price, and it removes the cart lines without a weight when the cart is read. So stop the server, run the script, and then start the server.

`convert_products.ts` was written again on 2027-01-02, because it was not on the computer of the owner any more. It also has the steps of [product_review_feature.md](product_review_feature.md#existing-data). The owner ran it on 2027-01-02 and then deleted it. A database where a product has no `sizes` still needs these steps before the release.

Until the new admin app exists, there is no page to add sizes. The owner uses a script or an API client.

## Customer app

### Product card

Photo, name, then "Mulai Rp54.000". A rice with one size shows "Rp80.000" without "Mulai". The complete card opens the product page. Without stock for the smallest size, "Stok habis" is in the place of the price. The empty cart uses the same cards.

### Product page

| Part | No size chosen | Size chosen |
| --- | --- | --- |
| Price | Mulai Rp54.000 | Rp90.000 |
| Line below | None, and no empty place. It fades in with the first choice, and the sizes glide down | 5 kg, Rp18.000 per kg |
| Button on phones | "Pilih ukuran". It scrolls to the sizes, because on a low screen they are below the button | "Tambah ke keranjang" |
| Order card on desktop | Only the gray text "Pilih ukuran dulu" | Quantity, stock, subtotal and button of this size |

- The sizes are a radio group named "Ukuran", with buttons of 44px. A size without enough stock is gray and cannot be chosen. Without any stock, the button is "Stok habis", as now.
- On desktop, the place of the order card is reserved, so that the description does not move after the choice.
- A new choice sets the quantity to 1. The stock is the number of packages that is left beside the other sizes of this rice in the cart. If nothing is left, the card says "Stok tidak cukup, sisanya sudah di keranjang", with the button "Cek keranjang".
- The browser tab has no weight any more.

### After adding

The name has the size. In the drawer, the quantity and the stock are for this size. "Beras lainnya" shows "Mulai" for a rice with several sizes.

### Cart and checkout

- Each size has its own line with its own quantity, trash icon and "Urungkan".
- Plus stops when all sizes of the rice together reach the stock.
- If the shop removes a size while the buyer changes it, the message is "Ukuran ini sudah tidak dijual".
- If the stock became too low, each line of this rice shows "Stok tinggal 12 kg, kurangi atau hapus". A rice with one line keeps "Stok tinggal 2, kurangi atau hapus". "Stok habis, hapus dari keranjang" appears only when the stock is not enough for one package of this size.

### Orders

- Order list, order details, payment result and checkout show the size after the name. "+1 lainnya" counts the other lines, because one can be another size of the same rice.
- **"Beli lagi"** adds the same sizes. It shares the stock between them in the order of the lines. A size that the shop no longer sells counts as sold out.
- **"Beri ulasan"** is only at the first line of each rice, because one review is for all its sizes.

### Known limits

- All sizes share the photos. A photo of a bag with "5 kg" on it also appears for 10 kg.
- The product page does not open with the size that the buyer pressed in the cart.
- A cart has two sizes of a rice, and the stock falls below one package of the larger size. The app then offers the stock to the smaller size, but the server still counts the larger line. Plus gives "Stok tidak cukup untuk menambah lagi" until the buyer removes the larger line.

## Phases

| Phase | Content |
| --- | --- |
| 1 | Server: products, cart, checkout, reviews, activity log, conversion script, tests, and the updates of `ADR.md`, `AGENTS.md` and `STATUS.md` |
| 2 | Customer app: the rules of [Customer app](#customer-app) on all pages with a price, a weight or stock, and the updates of their specifications and `DESIGN.md` |

Release both phases together. Between them, the customer app cannot show products or fill the cart.

## Tests

Follow the test rules in [AGENTS.md](../AGENTS.md).

- **Product**: create and edit with several sizes, the order of the sizes, no size, equal weights, invalid JSON, decimals, and zero. `stock` for each size and `stockKg`, also with expired stock.
- **Cart**: two sizes make two lines, the same size adds up, change and remove one of two sizes, an unknown size, and a missing size.
- **Cart stock**: two sizes together above the stock, exactly the stock, and a lower quantity after the stock became smaller.
- **Removed size**: the line disappears at the next read, and the checkout is rejected.
- **Checkout**: two sizes of one rice from one batch and from two batches, exactly the last kilograms, and too little stock. Cancellation returns all kilograms.
- **Payment**: the names, IDs and total that Midtrans gets. After a failed payment creation, the cart has both sizes again.
- **Review**: one review changes all lines of the rice, and a second review is rejected.
- **Activity log**: the old and new list of sizes, and no entry if nothing changed.
