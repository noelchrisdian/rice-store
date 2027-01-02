# Checkout and payment result

- **Date**: 2026-12-31
- **Status**: approved by the owner on 2026-12-31
- **URL**: `/checkout` and `/pesanan/konfirmasi?order_id=<order ID>`, only for signed-in buyers
- **Look**: [DESIGN.md](../DESIGN.md)

## Goal

A buyer chooses where the rice goes and how to pay, sees the complete price before paying, and knows afterwards if the order is safe and when the rice arrives.

### Not in this work

- **Order list, order details and invoice.** See [order_pages.md](order_pages.md).
- **Holidays.** The dates skip only Sundays. The list of holidays is later work, see [STATUS.md](../../../server/docs/STATUS.md).
- **Changing the payment method of an order.** The buyer cancels and orders again.
- **A button for the admin to cancel a COD order.** The server gets the function now, the button comes with the new admin app.
- **Package sizes.** Then these pages must show the size of each rice.

## Decisions of the owner (2026-12-31)

| Subject | Decision |
| --- | --- |
| Shipping fee | Rp2.000 per km, rounded up to full km, at least Rp5.000, for the complete order. The distance is a straight line from the shop. The buyer pays it together with the rice. This replaces [ADR-008](../../../server/docs/ADR.md) |
| Income of the admin | Only the rice, without the fee. The admin can't change the fee of an order |
| Address | The main address is preselected. "Ganti" opens a list, where the buyer can choose, add, change, delete, and set the main address. A choice counts only for this order |
| Rice | Only to read, without a link to the cart. To change it, the buyer goes back to the cart (owner, 2027-01-01) |
| Payment methods | QRIS, GoPay, ShopeePay, "Transfer bank" with BCA, BRI, BNI or Mandiri behind it, and COD. The buyer chooses on our page. None is preselected |
| Payment page | The own page of Midtrans, which opens directly with the chosen method |
| COD | Included. The rules are in [COD](#cod) |
| Delivery | The shop delivers every order itself, so the buyer has no choice and only reads who delivers (owner, 2027-01-01) |
| Cancelling | The rice goes back into the cart |
| Deadline | 24 hours, as a countdown and as an exact time |
| Opening hours | Monday to Saturday, 08.00–16.00. They are in the footer, not as a line on the checkout |
| Delivery time | 1 to 2 open days after the order is processed |
| Payment status | Midtrans reports it to the server. The page asks our server. No extra question to Midtrans |
| URL of the client | The server uses `CLIENT_URL` instead of a fixed address |

## Shipping fee

| Distance | Calculation | Fee |
| --- | --- | --- |
| 0,8 km | 1 × Rp2.000, below the minimum | Rp5.000 |
| 2,1 km | 3 × Rp2.000 | Rp6.000 |
| 3,0 km | 3 × Rp2.000 | Rp6.000 |
| 3,1 km | 4 × Rp2.000 | Rp8.000 |
| 10,0 km | 10 × Rp2.000 | Rp20.000 |

The distance is first rounded to the one decimal that the buyer sees, so 3,04 km counts as 3,0 km. Only the server calculates it. The list of addresses has the distance and the fee of each address, so that the app never has its own price rule.

## Delivery dates

An order is processed today if it is paid before 16.00 on an open day, otherwise on the next open day. It arrives 1 to 2 open days after that. For COD, the time of the order counts. All times are WIB.

| Paid | Processed | Text |
| --- | --- | --- |
| Tuesday 10.00 | Tuesday | Perkiraan tiba 6–7 Januari |
| Tuesday 16.00 | Wednesday | Perkiraan tiba 7–8 Januari |
| Thursday 10.00 | Thursday | Perkiraan tiba 8–9 Januari |
| Friday 10.00 | Friday | Perkiraan tiba 9 atau 11 Januari |
| Saturday 20.00 | Monday | Perkiraan tiba 12–13 Januari |

The dates are of January 2027. With a closed day between them, the text says "atau".

The checkout calculates with the current time. The result page uses the time of the payment, or for COD the time of the order.

## Checkout

Phones have the top bar of the cart with "Checkout", no floating navigation, and the button fixed at the bottom. From 1024px, the summary with the button is a second card at the right, 360px wide, and stays visible.

| Part | Content |
| --- | --- |
| Alamat pengiriman | Label, "Utama", recipient, phone number, address, notes, "Ganti" |
| Below the address | "Diantar langsung oleh toko" (owner, 2027-01-01), "Perkiraan tiba 6–7 Januari", "Jika dibayar hari ini sebelum 16.00". For COD, "Jika dipesan hari ini sebelum 16.00" |
| Same place, shop closed | "Toko sedang tutup, pesanan diproses Senin, 11 Januari" with a clock, then the delivery line with the dates |
| Beras | Photo, name, "2 kemasan", price for the quantity |
| Metode pembayaran | One choice. The chosen row is light green. "Transfer bank" opens the four banks in the same card. Closed, it says "BCA dipilih" |
| Ringkasan pembayaran | "Harga beras", "Ongkos kirim" with the distance, "Total" |
| Button | "Bayar", or "Pesan" for COD. On phones, the total is at the right in it |

### Address list

"Ganti" opens a drawer on phones and a pop-up of 480px on desktop. The title and "Tambah alamat" stay visible, and the addresses scroll. Each address has a round mark for the choice, its label, recipient, address and fee, and the actions of the [address page](address_page.md): pencil, trash icon and "Jadikan utama".

| Press | Result |
| --- | --- |
| An address | It is chosen for this order, and the list closes |
| "Jadikan utama" | It becomes the main address and is also chosen for this order. The list closes |
| Pencil, "Tambah alamat" | The address form opens. After saving, the buyer comes back to the checkout, and this address is chosen |
| Trash icon | The question of the address page, "Hapus alamat ini?", above the list. After deleting, the list stays open. If the chosen address is deleted, the main one is chosen. Without any address, the list closes |

- An address outside the area is gray with its distance. The buyer can change or delete it, but not choose it or make it the main one here.
- With 10 addresses, "Tambah alamat" is gray, as on the address page.
- The payment method and the address that the buyer chose stay chosen after the address form and the cart. They are forgotten after the order, after signing out, and when the page is loaded again.

### States

| Situation | Page |
| --- | --- |
| No address | "Belum ada alamat. Tambahkan alamat agar beras bisa kami antar." with "Tambah alamat". The button is gray: "Tambah alamat dulu" |
| Main address outside the area | The nearest valid choice is not guessed. The card says "Alamat ini 11,5 km dari toko, kami mengantar sampai 10 km". The button is gray: "Ganti alamat dulu" |
| No payment method | The button is gray: "Pilih metode pembayaran" |
| Not enough stock | Red line at the rice: "Stok tinggal 2", or "Stok tinggal 12 kg" at each of its lines when the order has several sizes of it. The button is gray: "Ubah jumlah di keranjang dulu" |
| Price or fee changed after opening | No order. The page shows the new numbers, and above the button "Harga beras berubah, periksa total baru lalu coba lagi" |
| Stock changed after opening | No order. The page loads the cart again and shows the state above |
| An unfinished COD order exists | No order. "Selesaikan pesanan COD Anda sebelumnya dulu, atau pilih metode pembayaran lain" |
| Midtrans does not answer | The order is cancelled and the cart is back. "Pembayaran gagal diproses. Silakan coba lagi", the text of the server |
| Other failure of the server | "Pesanan belum dibuat, coba lagi" |
| No connection | "Koneksi terputus, coba lagi". If the server got the order anyway, the cart is empty, so a second press can't create it twice |
| Empty cart | The buyer goes to the cart |
| Session ended | Sign in, then back here |

### After pressing the button

1. The server creates the order, reserves the stock and empties the cart.
2. The result page takes the place of the checkout in the browser history.
3. **COD:** the buyer stays there. **Other methods:** the page of Midtrans opens. Back from Midtrans gives the result page.

A fast second press sends nothing. A message disappears when the buyer chooses another address or payment method.

## Payment result

One card in one column of at most 560px. Phones have the top bar with "Pembayaran". Its back arrow goes to the home page.

| Situation | Title | Content |
| --- | --- | --- |
| Not paid | Menunggu pembayaran | Countdown "23:41:08", "Bayar sebelum Rabu, 6 Januari 2027, 14.30 WIB", total, method, "Bayar sekarang", "Batalkan pesanan" |
| Paid | Pembayaran berhasil | Estimated arrival, address, total, method, "Lihat pesanan", "Belanja lagi" |
| COD | Pesanan diterima | "Siapkan Rp268.000 tunai saat beras tiba.", estimated arrival, address, "Lihat pesanan", "Belanja lagi", "Batalkan pesanan" until it is shipped |
| Time is over | Waktu pembayaran habis | "Pesanan ini sudah dibatalkan. Anda bisa memesan beras lagi.", "Belanja lagi" |
| Cancelled | Pesanan dibatalkan | "Anda bisa memesan beras lagi.", "Belanja lagi" |
| Unknown order, or the order of another buyer | | The 404 page |

- **Ordered rice:** all situations show the photo, name and quantity of each rice. The name is the one at the time of the order, also if the product is deleted later (owner, 2027-01-01).
- **"Bayar sekarang"** opens the same page of Midtrans again, with the same method.
- **"Batalkan pesanan"** asks first: "Batalkan pesanan ini?", "Beras kembali ke keranjang, jadi Anda bisa mengubah alamat atau metode pembayaran lalu memesan lagi." Then the cart opens with the message "Pesanan dibatalkan".
- **Paid in the last moment:** if the buyer cancels an order that is already paid, the server refuses. The page then shows the paid order.
- **New status:** while the order is not paid and the page is visible, it asks our server every 10 seconds, and immediately when the buyer returns to it. This is 90 of the 300 allowed requests in 15 minutes.
- **The countdown** is an exception from the rule "no countdowns" in DESIGN.md. That rule is against pressure in advertising. This one is a real deadline. Screen readers get only the exact time, not each second.
- **Messages:** if cancelling fails, the window closes and a message says why: the text of the server, "Pesanan belum dibatalkan, coba lagi" or "Koneksi terputus, coba lagi". If the time ran out just before, the page shows "Waktu pembayaran habis" instead of the cart.
- **Opened again later:** after shipping, "Pesanan Anda sedang kami siapkan." is gone, and after the delivery also the estimated arrival.
- **"Lihat pesanan"** opens the details of this order (owner, 2027-01-01).
- At zero, the page shows "Waktu pembayaran habis" at once. The server closes the order within 5 minutes. The rice does not go back into the cart then.

## COD

- The order is confirmed immediately and has no deadline. The stock is reserved.
- Only for the own delivery of the shop. The server refuses a courier for such an order.
- When the admin marks the order as delivered, it is paid, and it counts as income on that day.
- The buyer can cancel until it is shipped. The rice goes back into the cart.
- One unfinished COD order for each account. It is unfinished until it is delivered or cancelled.
- The admin can cancel a COD order until it is delivered, for example when nobody is home. The stock comes back, but nothing goes into the cart of the buyer. The activity log records it.

## Server changes

| Subject | Change |
| --- | --- |
| `POST /customers/orders` | Body `{ address, paymentMethod, total }`. `total` is the amount that the buyer saw. If it differs, the reply is a 409 and nothing is saved |
| `paymentMethod` | `qris`, `gopay`, `shopeepay`, `bca`, `bri`, `bni`, `mandiri` or `cod`. For Midtrans they are `other_qris`, `gopay`, `shopeepay`, `bca_va`, `bri_va`, `bni_va` and `echannel`. Only this one is sent, so [Midtrans skips its own list](https://docs.midtrans.com/docs/snap-advanced-feature) |
| Order | Saves the method, the fee and the link to the payment page. `totalPrice` stays the price of the rice |
| Midtrans amount | Rice and fee. The fee is its own line, because the sum of the lines must be equal to the amount |
| `GET /customers/addresses` | Each address also has its distance and its fee |
| `POST /customers/orders/:id/cancel-order` | Puts the rice back into the cart, and accepts COD orders that are not shipped |
| `POST /admin/orders/:id/cancel-order` | New, only for COD orders |
| Shipping by the admin | The fee in the request is accepted but not used, until the admin app is rebuilt |
| Order filters | "Belum lunas" has no COD orders. "Diproses", "Dikirim" and "Telah diterima" have them |
| Links for Midtrans | `/pesanan/konfirmasi?order_id=<order ID>` and `/produk/<slug>` |
| `CLIENT_URL` | Also the only address that may send changes. It must be the exact address of the client without a slash at the end, on staging and on production |

Tests first (TDD), through the HTTP requests, as in the other tests of the server. The rules about money and stock above each get one.

## Texts on other pages

| Page | Now | New |
| --- | --- | --- |
| Home, product | Ongkos kirim dibayar tunai saat beras tiba. | Ongkos kirim dihitung dari jarak ke alamat Anda. |
| Footer | | Buka Senin–Sabtu, 08.00–16.00 |

## Steps

Each step has its own check. Steps 2 and 3 are one commit, because the owner tests the complete order on staging (owner, 2027-01-01).

1. **Server.** All server changes above, and the update of ADR-008.
2. **Checkout page.**
3. **Result page**, and the texts on the other pages.

## Checks

- **By Claude, with mocked replies:** all states above from 320px to 1440px, keyboard, reduced motion, fast double press, back button, and the dates of the table above.
- **By the owner on staging:** each of the seven methods must be active in Midtrans and open directly, the payment must change the result page, and the link back from Midtrans must work. On `localhost`, a paid order stays on "Menunggu pembayaran", because Midtrans can't reach it.
- **Known limit:** Safari, and so iPhones, can block the sign-in until client and server have one domain (S-06 in [STATUS.md](../../../server/docs/STATUS.md)).
