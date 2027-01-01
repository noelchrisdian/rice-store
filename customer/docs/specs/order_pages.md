# Order pages

- **Date**: 2027-01-01
- **Status**: phase 1 is built and approved (owner, 2027-01-02). The sketches for phases 2 and 3 come later (owner, 2027-01-01)
- **Built pages of phase 1**: [phone](../design/orders/phone.jpg), [desktop](../design/orders/desktop.jpg)
- **URL**: `/pesanan` (list) and `/pesanan/<id>` (details), only for signed-in buyers
- **Look**: [DESIGN.md](../DESIGN.md), and the [payment result](checkout_page.md)

## Goal

A buyer finds every order again, sees where the rice is, pays an order that is still open, and orders the same rice again with one press.

### Phases

Each phase has its own sketches, approval and commit (owner, 2027-01-01).

1. **List and details.** This document.
2. **Reviews.** The decisions are in [Phase 2](#phase-2-reviews).
3. **Invoice.** The decisions are in [Phase 3](#phase-3-invoice).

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
| Breadcrumb, desktop | Beranda, Pesanan |
| Status buttons | Semua, Belum dibayar, Diproses, Dikirim, Selesai, Dibatalkan |
| Time | Semua waktu, Hari ini, 7 hari terakhir, 30 hari terakhir, 90 hari terakhir |
| Line for an unpaid order | Bayar sebelum 6 Januari, 14.30 WIB |
| Line for "Diproses" and "Dikirim" | Perkiraan tiba 5–6 Januari |
| More rice | +1 beras lainnya |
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
- Then the cart opens with a message:

| Case | Message |
| --- | --- |
| Everything is there | Beras sudah ada di keranjang |
| One rice has too little stock | Stok Beras Mentik Wangi tidak cukup, hanya 1 yang ada di keranjang |
| One rice is sold out or deleted | Beras Ramos sedang habis, beras lainnya ada di keranjang |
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

Decided on 2027-01-01, not specified in detail yet. The sketches come later, in their own phase.

- **Where:** each rice of a delivered order has "Beri ulasan". In the list, the button opens the details.
- **Form:** full screen on phones, a pop-up on desktop.
- **Fields:** stars, required and empty at the start. Comment, required, at least 5 characters. Up to 3 photos, optional, which the app makes smaller before sending.
- **Above "Kirim ulasan":** "Ulasan tampil dengan nama dan foto profil Anda, dan tidak bisa diubah setelah dikirim."
- **Afterwards:** the rice shows "Sudah diulas". A deleted rice can't get a review.

## Phase 3: invoice

Decided on 2027-01-01, not specified in detail yet. The sketches come later, in their own phase.

- **URL:** `/pesanan/<id>/invoice`. The link "Lihat invoice" is in the payment card of the details, not in the list.
- **When:** only after the payment, so for COD after the delivery.
- **Shop:** name, the address of the footer and the WhatsApp number. Not the address, email and phone number of the old invoice.
- **Buyer:** recipient, phone number and address of the order.
- **Order:** number, dates, method, each rice with its price at the time of purchase, shipping fee, total, and "Lunas". No tax line.
- **PDF:** "Cetak atau simpan PDF" uses the print window of the browser, not a stored PDF (owner, 2027-01-01). The order already keeps names and prices, and a stored file with a name and an address needs protected links. A stored PDF becomes useful if invoices are sent by email or are needed for tax.
