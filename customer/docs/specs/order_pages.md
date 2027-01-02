# Order pages

- **Date**: 2027-01-01
- **Status**: all three phases are built and approved (owner, 2027-01-02)
- **Built pages of phase 1**: [phone](../design/orders/phone.jpg), [desktop](../design/orders/desktop.jpg)
- **URL**: `/pesanan` (list) and `/pesanan/<id>` (details), only for signed-in buyers
- **Look**: [DESIGN.md](../DESIGN.md), and the [payment result](checkout_page.md)

## Goal

A buyer finds every order again, sees where the rice is, pays an order that is still open, and orders the same rice again with one press.

### Phases

Each phase has its own sketches, approval and commit (owner, 2027-01-01).

1. **List and details.** This document.
2. **Reviews.** The decisions are in [Phase 2](#phase-2-reviews).
3. **Invoice.** See [Phase 3](#phase-3-invoice).

### Not in phase 1

- **"Beri ulasan", "Sudah diulas" and "Lihat invoice".** They come with their phase, so that no button opens a 404 page.
- **Cancelling a paid order.** The buyer writes to the shop on WhatsApp. Refunds are manual, see ADR-009 in [ADR.md](../../../server/docs/ADR.md).
- **A message about money that arrived after an order was closed.** Only the admin sees it (owner, 2027-01-01).
- **Changes on the server,** except one text, see [Wording](#wording). All requests exist.

## Decisions of the owner (2027-01-01)

| Subject | Decision |
| --- | --- |
| Unpaid order | It opens its details like every other order, with the countdown and the buttons of the payment result |
| "Lihat pesanan" on the payment result | Opens the details of that order, not the list |
| Filters | Buttons for the status, and a dropdown for the time. They work together |
| Order in the list | Status, date, first rice, number of other rice, total with shipping. The card opens the details |
| More orders | 10 at first, then "Muat lainnya", with the count above it while there are more. No page numbers, also not on desktop (owner, 2027-01-02) |
| Button on the card | At most one: "Bayar sekarang", "Beri ulasan" (phase 2) or "Beli lagi" |
| "Beli lagi" | For finished and cancelled orders. The rules are in [Beli lagi](#beli-lagi) |
| Steps | Diproses, Dikirim, Selesai. The order date is below the order number, the payment date in the payment card |
| Delivery photo | Only if the admin has uploaded one |
| Help | A link to WhatsApp, number +62 877-8983-3477, in the details and on the invoice. The logo in the footer stays as it is |
| Look on phones | List A: date and status above, total and button below. Steps A: in one row |
| No orders, nothing matches | Only an illustration and a title, in the center of the screen. No other text and no button |
| WhatsApp | The logo of WhatsApp in Deep Leaf, so that buyers recognize it |
| Order number | "#" and the last 8 characters of the ID in capitals, with a button to copy it. The new admin app shows the same number |

## Status

One status for each order, calculated from the payment and the shipping:

| Status | When | Mark |
| --- | --- | --- |
| Belum dibayar | Payment `pending`, not COD, and the time is not over | Amber |
| Diproses | Shipping `processing`, also COD | Neutral |
| Dikirim | Shipping `shipped` | Neutral |
| Selesai | Shipping `delivered` | Green |
| Dibatalkan | Payment `deny`, `cancel`, `expire` or `failure`, or the time is over | Red |

"Dibatalkan" is checked first, as in the filter of the server. When the time is over, the server closes the order up to 5 minutes later. The page does not wait for it.

## Text

### List

| Part | Text |
| --- | --- |
| Browser tab, title | Pesanan - Toko Beras AD, Pesanan |
| Breadcrumb, desktop | None, because the navigation has "Pesanan" (owner, 2027-01-02) |
| Status buttons | Semua, Belum dibayar, Diproses, Dikirim, Selesai, Dibatalkan |
| Time | Semua waktu, Hari ini, 7 hari terakhir, 30 hari terakhir, 90 hari terakhir |
| Line for an unpaid order | Bayar sebelum 6 Januari, 14.30 WIB |
| Line for "Diproses" and "Dikirim" | Perkiraan tiba 5–6 Januari |
| More lines | +1 lainnya |
| Below the orders | 10 dari 25 pesanan, Muat lainnya |
| No orders | Belum ada pesanan |
| Nothing matches | Tidak ada pesanan yang cocok |

### Details

| Part | Text |
| --- | --- |
| Browser tab | Pesanan #21E30953 - Toko Beras AD |
| Title | Detail pesanan |
| Breadcrumb, desktop | Beranda, Pesanan, #21E30953 |
| Order number | #21E30953, Dipesan 5 Januari 2027, 14.30 WIB, Salin. For screen readers after copying: Nomor pesanan disalin. Failure: Nomor pesanan belum disalin, coba lagi |
| Unpaid | Menunggu pembayaran, the countdown, Bayar sebelum Rabu, 6 Januari 2027, 14.30 WIB, Total (below 1024px), Bayar sekarang, Batalkan pesanan |
| Diproses | Beras sedang kami siapkan |
| Diproses or Dikirim, COD | Siapkan Rp268.000 tunai saat beras tiba. |
| Dikirim | Beras dalam perjalanan |
| Selesai | Beras sudah sampai |
| Time is over | Waktu pembayaran habis. Pesanan ini sudah dibatalkan. |
| Cancelled | Pesanan dibatalkan |
| Below the steps | Perkiraan tiba, Foto pengiriman |
| Rice | Beras, 2 x Rp90.000, Beli lagi |
| Address | Alamat pengiriman, and the recipient, phone number, address and notes of this order |
| Payment | Pembayaran: Metode pembayaran, Dibayar, Harga beras, Ongkos kirim, Total |
| Help | Hubungi toko lewat WhatsApp |
| Text in WhatsApp | Halo Toko Beras AD, saya ingin bertanya tentang pesanan #21E30953. |

The question before cancelling and its messages are those of the [payment result](checkout_page.md).

### Wording

The shop says "metode pembayaran" everywhere, not "cara bayar" (owner, 2027-01-01). Changed during the build of phase 1:

| Place | Files |
| --- | --- |
| Checkout: card title, and the button "Pilih metode pembayaran" | `pages/checkout/payment.section.tsx`, `pages/checkout/summary.section.tsx` |
| Payment result: the row, and the question before cancelling | `pages/payment_result/payment_result.page.tsx`, `cancel_window.tsx` |
| Server message about an unfinished COD order | `server/src/api/order/order.helper.ts`, `server/tests/order/cod.test.ts` |
| Documents | `DESIGN.md`, `specs/checkout_page.md` |

## Layout

**List.** Phones keep the floating navigation. The title and the time are in one row. The status buttons are a row below it that the buyer moves sideways. Each order is a white card. On phones, the space inside a card is 20px and between two cards 16px, with a photo of 72px, because the first sketch was too dense (owner, 2027-01-01). From 1024px, the column is 896px wide, all status buttons fit, and each card has the rice, the total and the button in one row. The space between the filters and the first card is 24px on phones and 20px from 1024px, more than between two cards (owner, 2027-01-02).

**No orders, nothing matches.** An illustration of 200 x 160px with the title below it in 20px, weight 500 (owner, 2027-01-01), without a card, in the center of the screen at all widths. On a low screen, it stays at least 24px below the filters. The footer starts below the first screen. The pictures are a clipboard with an order list, and a receipt with a magnifying glass, each on a Soft Leaf circle. They are flat, with few large shapes and the illustration colors of [DESIGN.md](../DESIGN.md#imagery), and do not move. Without orders, the filters are hidden.

**Details.** Phones have the bar with the back arrow. One column: status, rice, address, payment, help. From 1024px, payment and help are a second column at the right, as on the checkout page.

The steps show what is finished: a check mark for a finished step, a ring with a dot for the current one, an empty circle for the others. "Selesai" has a check mark (owner, 2027-01-02).

Below 1024px, the total stands above "Bayar sekarang", because the payment card is further down. From 1024px, the buttons are not as wide as the card: "Bayar sekarang" is 240px with "Batalkan pesanan" beside it, and "Beli lagi" is 160px (owner, 2027-01-02).

The photo of the delivery opens in the viewer of the product page. It is at most 240px wide from 1024px.

## Behavior

- **Filters are in the URL**, such as `/pesanan?status=diproses&waktu=30-hari`. So the back button, a reload and the way back from an order keep them. The loaded orders and the place on the page also stay.
- **The buttons and the dropdown change the list without a new entry in the history.** Back leaves the list.
- **The card** opens the details. Its button does only its own action.
- **"Bayar sekarang"** opens the payment page of Midtrans, with the spinner of the payment result.
- **"Batalkan pesanan"** is there for an unpaid order, and for COD until it is shipped. After the question, the rice goes back into the cart and the cart opens.
- **Updates:** an unpaid order asks the server every 10 seconds. Every order is renewed when the buyer comes back to the tab.
- **A rice** opens its product page. If it was deleted, its name and price stay, without a link and without a photo.
- **Estimated arrival:** from the payment, or from the order for COD. It disappears after its last day and after the delivery, because a date in the past is not an estimate.
- **Steps without a date** show only the word.
- **Back arrow:** to the page before, or to `/pesanan` if the order was opened directly.
- **An order of another buyer, or an unknown one,** shows the 404 page.

### Beli lagi

- The cart gets at least the quantity of the order. Rice that is already there counts, so nothing is doubled: the order had 2, the cart has 2, it stays 2.
- The price is the price of today.
- It adds the same sizes as in the order. Several sizes of one rice share the stock, in the order of the lines (owner, 2027-01-02).
- Then the cart opens with a message:

| Case | Message |
| --- | --- |
| Everything is there | Beras sudah ada di keranjang |
| One rice has too little stock | Stok Beras Mentik Wangi 5 kg tidak cukup, hanya 1 yang ada di keranjang |
| One rice is sold out or deleted, or its size is not sold any more | Beras Ramos 5 kg sedang habis, beras lainnya ada di keranjang |
| Several of them | Stok beberapa beras tidak cukup, periksa jumlahnya |

- If nothing is in stock, the buyer stays on the page: "Beras ini sedang habis".
- If all rice of the order was deleted, there is no button.
- Failure: "Beras belum masuk keranjang, coba lagi" or "Koneksi terputus, coba lagi".

### States

| State | Behavior |
| --- | --- |
| List loads | Gray placeholders with the shape of a card. The filters can be used already |
| A filter loads | The orders of the filter before stay at half strength. If it had none, the placeholders are there |
| Details load | The pressed card stays slightly smaller with a green name |
| More orders load | The button keeps its width and shows a spinner |
| More orders fail | Message "Pesanan belum dimuat, coba lagi". The loaded orders stay |
| The page fails | The error page of the app |
| Session ended | Sign-in page, then back to the same page |

### Old orders

Orders from before 2026-12-31 have no chosen method, and the buyer paid the shipping fee in cash:

- The method is "Pembayaran online".
- The fee is not part of the total. If the order has one, the line is "Ongkos kirim (tunai)", below the total. If not, there is no line.
- If an order was sent by a courier, the details also show "Kurir" and "Nomor resi".

## Motion

- With a new filter, the old orders fade to half strength in 150ms, and new cards fade in for 200ms. "Muat lainnya" does the same with its cards. Cards do not arrive one by one.
- On phones, the row of status buttons moves smoothly to the chosen button.
- A pressed card stays at scale 0.98 with a green name until the details open.
- In the details, the green line between the steps grows from the left in 300ms, then the mark of the current step grows into place in 250ms.
- After "Salin", a check mark takes the place of the icon for 1.2 seconds. There is no message (owner, 2027-01-02).
- Status buttons change their color in 150ms.
- When a payment arrives, the status card changes as on the payment result, without the growing check mark. That moment belongs to the page after the payment.
- The countdown and prices have no animation.

## Code

- `pages/orders/` for the list and `pages/order/` for the details.
- Moved to `shared/`, because two pages use them: the question before cancelling, the names of the payment methods, and the photo viewer.
- `OrdersQuery` in `order.api.ts`, with pages of 10. `OrderQuery` and `CancelOrder` exist.
- `order.utils.ts` calculates the status, the total and the estimated arrival. `purchase.utils.ts` calculates the quantities of "Beli lagi", and `order_action.utils.ts` has the actions of both pages.
- The pay button, the countdown and "Beli lagi" are in `shared/components/`, because two or more pages use them.
- From HeroUI: `Select`, `Chip`, `Skeleton`.
- `no_orders.svg` and `no_match.svg` in `public/images`, with an empty `alt`, because the title says the same.
- No new package.

The requests need no change:

| Request | Use |
| --- | --- |
| `GET /customers/orders?page=&limit=&status=&range=` | `status`: `pending`, `processing`, `shipped`, `delivered`, `failed`. `range`: `today`, `7d`, `30d`, `90d` |
| `GET /customers/orders/:id` | Details |
| `POST /customers/orders/:id/cancel-order` | Cancelling |
| `GET /products`, `GET /customers/cart`, `POST /customers/cart` | "Beli lagi" |

## Checks

- **By Claude, with mocked replies:** each status, COD, old orders, a deleted rice, 0, 1, 10 and 25 orders, all filters together, back button, "Beli lagi" in each case of the table, keyboard, reduced motion, and 320px to 1440px.
- **By the owner on staging:** one real unpaid order from the list to Midtrans and back, one cancelled order, the WhatsApp link on a phone, and an order that the admin marks as sent and delivered with a photo.

## Phase 2: reviews

- **Status**: built and approved (owner, 2027-01-02).
- **Built form**: [phone](../design/orders/review_phone.jpg), [desktop](../design/orders/review_desktop.jpg)

A buyer tells others how the rice was, in less than a minute, without leaving the order.

### Not in phase 2

- **Changing or deleting a review.** The server has no request for it.
- **The own review in the order.** The order only knows that there is one. The review is on the product page while it is one of the newest 5.
- **Changes on the server** for writing a review. All requests exist.

### Decisions

| Subject | Decision | By |
| --- | --- | --- |
| Where | Each rice of a delivered order has "Beri ulasan" in the details. In the list, the button opens the details | Owner, 2027-01-01 |
| Several sizes of one rice | One link, at the first line of the rice, because one review is for all its sizes | Owner, 2027-01-02 |
| Form | Full screen on phones, a pop-up on desktop | Owner, 2027-01-01 |
| Fields | Stars, required and empty at the start. Comment, required, 5 to 1000 characters, where a line break is one. Up to 3 photos, optional, which the app makes smaller | Owner, 2027-01-01 and 2027-01-02 (maximum) |
| After sending | The rice shows "Sudah diulas". A deleted rice can't get a review | Owner, 2027-01-01 |
| Start in the details | An underlined link at the right, below the price, not a button, because the page had too many buttons. The old client had it at the same place | Owner, 2027-01-02 |
| Button in the list | "Beri ulasan" in the first 7 days after the delivery, then "Beli lagi" | Owner, 2027-01-02 |
| Reviews on the product page | The newest 5 with any number of stars. This is so already | Owner, 2027-01-02 |
| Reviews on the home page | No change: only those with 5 stars | Owner, 2027-01-02 |
| Same rice in two orders | One review for each order, as the server does it | Follows the server |

**Why 7 days:** a card has at most one button. Without a limit, a buyer who never writes reviews would never see "Beli lagi" in the list, and buying the same rice again is the goal of these pages. In the details, the link and "Beli lagi" stay without a limit.

### Text

| Part | Text |
| --- | --- |
| Link, button in the list, title of the form | Beri ulasan. For screen readers, the link has the name of the rice |
| Stars | Penilaian. The word beside it: Buruk, Kurang, Cukup, Bagus, Sangat bagus |
| Comment | Ulasan. Placeholder: Contoh: nasinya pulen dan wangi |
| Photos | Foto (opsional, maksimal 3), Tambah. For screen readers: Hapus foto 1 |
| Above the button | Ulasan tidak bisa diubah setelah dikirim. Without a period, and without the earlier words about the name and the profile picture (owner, 2027-01-02) |
| Main button | Kirim ulasan |
| Reviewed rice | Sudah diulas |
| Sent | Ulasan terkirim, terima kasih |

| Problem | Text |
| --- | --- |
| No stars | Pilih jumlah bintang |
| Comment too short | Tulis ulasan minimal 5 karakter |
| Comment too long | Ulasan maksimal 1000 karakter |
| More than 3 photos chosen | Maksimal 3 foto. The first ones are added |
| A file is not a photo | Foto ini tidak bisa dibuka, pilih foto lain |
| Reviewed already, for example in another tab | Beras ini sudah diulas |
| Rice deleted in the meantime | Beras ini sudah tidak dijual, jadi tidak bisa diulas |
| Server fails | Ulasan belum terkirim, coba lagi |
| No connection | Koneksi terputus, coba lagi |

### Layout

**Details.** "Beri ulasan" is a green, semibold, underlined link, 12px below the price of its rice and at the same right edge, at all widths. The area for the finger is 44px high. If the price does not fit beside the quantity, as at 320px, it also goes to the right edge, so that price and link stay together. "Sudah diulas" is at the same place in Stem Gray with a check mark and without a line, because green means that you can press it. The space between two rice is 20px. A line separates "Beli lagi", because it belongs to the complete order.

**Form.** From top to bottom: photo of 56px with the name of the rice, stars, comment, photos, the line about changing, "Kirim ulasan". The words in brackets after "Foto" are 14px, and the line above the button is 12px (owner, 2027-01-02). A star is 36px in an area of 48px, so all five fit at 320px. The comment has 4 lines and then scrolls. Photos are 80px, with a round button to remove each one. With 3 photos, "Tambah" disappears.

- **Phones:** full screen, with a cross at the left and the title in the center, like the crop window. The main button is at the end of the form, because the keyboard would push a fixed button over the fields.
- **From 1024px:** a pop-up of 480px. On a low screen, the title stays and the form scrolls.

### Behavior

- **"Beri ulasan" in the list** opens the details at the card "Beras". It is there while at least one rice of the order can still get a review.
- **Closing** with the cross, the back button, Escape or a press beside the pop-up keeps everything in the form until the buyer leaves the order. So there is no question before closing.
- **Errors** appear after "Kirim ulasan", and the first wrong field gets the focus. An error disappears when its field is corrected.
- **Photos** appear at once. While the review is sent, the app makes them smaller: the long side becomes at most 1600px, as JPEG. This also removes the place where the photo was taken, because reviews are public.
- **While sending,** the button shows a spinner, and the form can't be changed or closed.
- **After sending,** the form closes, the rice shows "Sudah diulas" and the message appears. The product page loads its reviews again.
- **If the connection fails after the server saved the review,** sending again gives "Beras ini sudah diulas", and the rice shows it.
- **Session ended:** sign-in page, then back to the order. What was typed is lost.
- **Keyboard:** the stars are one group of radio buttons, so the arrow keys choose.

### Motion

- A star becomes slightly smaller when pressed (0.9). Then the new stars fill from the left, each in 200ms and 30ms after the one before, and grow from 0.8. Stars that were already chosen do not move, and fewer stars only change their color in 150ms. With a pointer, the stars up to it are Soft Leaf.
- The word beside "Penilaian" fades in for 200ms.
- A photo fades in for 200ms when it is ready. After removing one, the tiles behind it slide to the left in 200ms, like the rows of the cart.
- Errors fade in for 200ms. The pop-up opens like all others.
- With reduced motion, the stars only change their color and nothing slides.
- After sending, the check mark of "Sudah diulas" grows into place in 250ms. Nothing else moves, because the message already says it.

### Code

- New: `pages/order/review_window.tsx` with the link and the form, `pages/order/review.utils.ts` with the action, which also makes the photos smaller, `CreateReview` in `review.api.ts`, and its schema with `.trim()` before `.min(5)`, as in the server.
- `reviewed` in the order type. The server sends it already, in the list and in the details.
- The form sends through the `clientAction` of the details. It uses `FormField`, `SubmitButton`, and the modal and close code of the crop window.
- No new package.

| Request | Use |
| --- | --- |
| `POST /customers/orders/:orderId/products/:productId/review` | Form data: `rating`, `comment`, and up to 3 files in `images` |

### Checks

- **By Claude, with mocked replies:** each text of the tables above, 0 to 3 photos, a tall photo and one of 12 megapixels, closing and opening again, two rice in one order, a deleted rice, day 7 and 8 in the list, keyboard, reduced motion, and 320px to 1440px.
- **By the owner on staging:** one review with a photo from the camera of a phone, then the same review on the product page.

## Phase 3: invoice

- **Status**: built and approved (owner, 2027-01-02). The sketches were approved with one change, the edge of a receipt.
- **Built page**: [phone and paper](../design/orders/invoice_phone.jpg), [desktop](../design/orders/invoice_desktop.jpg)

A buyer finds the proof of a paid order, and prints it or saves it as a PDF.

### Not in phase 3

- **A stored PDF or an invoice by email.** The order already keeps names and prices, and a stored file with a name and an address needs protected links. A stored PDF becomes useful if invoices are sent by email or are needed for tax.
- **A tax line or a tax number.** This is a proof of payment, not a "faktur pajak".
- **A link in the order list,** and a button to share the invoice.
- **The invoice for the admin.** It belongs to the new admin app.
- **Changes on the server.** `GET /customers/orders/:id` sends everything.

### Decisions

| Subject | Decision | Source |
| --- | --- | --- |
| URL | `/pesanan/<id>/invoice`, only for the buyer of the order | Owner, 2027-01-01 |
| Link | "Lihat invoice" in the payment card of the details, not in the list | Owner, 2027-01-01 |
| When | Only after the payment, so for COD after the delivery | Owner, 2027-01-01 |
| Shop | Name, address of the footer, WhatsApp number | Owner, 2027-01-01 |
| Buyer | Recipient, address and phone number of the order | Owner, 2027-01-01 |
| Order | Number, dates, method, each rice with its price at the time of purchase, shipping fee, total, "Lunas" | Owner, 2027-01-01 |
| PDF | The print window of the browser | Owner, 2027-01-01 |
| Place of the link | At the right, 12px below the total, like "Beri ulasan" | Owner, 2027-01-02 |
| Invoice number | The order number. There is no second number | Owner, 2027-01-02 |
| Package weight | After the name of the rice, such as "Beras Mentik Wangi 5 kg", because a price always shows its weight | Owner, 2027-01-02 |
| Dates | Without the time. The details show it | Owner, 2027-01-02 |
| Edge on all screens | Like a receipt, subtle and perforated at the top and the bottom. The layout of the desktop stays wide, with columns | Owner, 2027-01-02 |
| Paper | The same from each device: the layout of the desktop, without the edge of a receipt | Owner, 2027-01-02 |

### When the invoice exists

| Order | Invoice |
| --- | --- |
| Payment `settlement` or `capture` | Yes. The server sets `settlement` for COD when the admin marks the order as delivered |
| Not paid yet, also COD before the delivery | No |
| Cancelled, or the time is over | No |
| Payment taken back by the bank (`deny` after the payment) | No, also if it existed before |

Without an invoice, the link is not there, and its URL opens the details of the order. An unknown order or the order of another buyer shows the same 404 page as the details.

### Wording

| Place | Text |
| --- | --- |
| Link in the details | Lihat invoice |
| Title of the page | Invoice |
| Title of the tab, and name of the PDF | Invoice 21E30953 - Toko Beras AD |
| Button | Simpan PDF (owner, 2027-01-02) |
| Labels | Untuk, Dipesan, Dibayar, Metode pembayaran |
| Columns from 640px and on paper | Beras, Jumlah, Harga, Subtotal |
| Sums | Harga beras, Ongkos kirim, Total |
| Mark | Lunas |

### Look

- **One white card,** as wide as the order list on desktop. It has the edge of a receipt: square corners, and half circles of 5px cut out of the top and the bottom, 16px apart. Its shadow is a little stronger than that of other cards, because the cuts are difficult to see in white on Rice White. From top to bottom: shop and invoice number, buyer and dates, rice, sums, "Lunas".
- **Phones:** the bar at the top has the title "Invoice" and the back arrow. Each rice has two lines, as in the details. The button is below the card.
- **Desktop:** the button is at the right of the title. Each rice is one row with columns. The breadcrumb is Beranda, Pesanan, the order number, Invoice.
- **The WhatsApp number is a link** with the same message as in the details.
- No photos of the rice, because they cost ink and the invoice does not need them.
- **Motion:** the receipt comes out from the top like paper from a printer in 500ms, then "Lunas" is stamped on it in 200ms. It plays once when the page opens, and not again after the print window closes. The title, the button and the footer stay still, and the button works from the start. With reduced motion, the receipt only fades in.
- While the invoice loads, the link "Lihat invoice" is at half strength.

### Paper and PDF

- Only the card is printed, without navigation, title, button, footer, shadow and green background behind "Lunas".
- The paper always has the columns of the desktop, also when the buyer prints from a phone.
- A rice is never split between two pages.
- The paper is complete also when somebody prints while the receipt still moves.
- The page has no margin of its own and the card has 15mm of space instead, so that Chrome does not add its lines with the date and the URL.
- A PDF is always A4. An order with more than about 14 kinds of rice continues on a second page.

**Known limits**

- Browsers inside other apps, such as Instagram, often have no print window. There, the button does nothing. The buyer opens the page in Chrome or Safari.
- After a manual refund, the invoice still says "Lunas", because the server does not know about the refund.

### Code

- New: `pages/invoice/invoice.page.tsx`, with the `clientLoader` of the details (`LoadOrder`), the payment check, and the page size for the printer.
- Changed: the route, the title in the top bar, the footer on phones, the link in `payment.section.tsx`, `weightPerUnit` in the order type, and the receipt edge in `app.css`. Its variant `wide` means "from 640px, or on paper". The navigation, breadcrumb and footer have `print:hidden`.
- No new package.

### Checks

- **By Claude, with mocked replies:** each row of the table "When the invoice exists", COD, 1 and 30 kinds of rice, a long name and address, a deleted rice, a changed price, keyboard, 320px to 1440px, and a real PDF from Chrome in A4, also from the phone width.
- **By the owner on staging:** save the invoice of one paid order as a PDF on a phone.
