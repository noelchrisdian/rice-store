# Product page

- **Date**: 2026-12-28
- **Status**: approved by the owner and built on 2026-12-28. The owner still has to check the built page
- **Built page**: [phone](../design/product/phone.jpg), [desktop](../design/product/desktop.jpg)
- **URL**: `/produk/<slug>`, public
- **Look**: [DESIGN.md](../DESIGN.md)

## Goal

A buyer sees one rice in detail, decides if it is the right one, and adds the number of packages they need to the cart.

The home page has no button to add rice, because the buyer chooses the size on this page (owner, 2027-01-02).

### Not in this page

- **A cooking guide** (owner, 2026-12-28).
- **More than one size.** The server has one size for each rice until the [package sizes](../../../server/docs/specs/package_size_feature.md) are built.
- **"Pilihan Sehat" and "Kualitas Premium" of the old page.** The first said that the rice has a stable glycemic index, which has no proof. The second said nothing that a buyer can check. "100% organik" stays, as one line.
- **All reviews.** The server sends only the newest 5. A page with all reviews comes [after the rebuild](#later-page-with-all-reviews).
- **A preview with photo and price when someone shares the link**, for example in WhatsApp. The app has no server rendering, so each link shows only "Toko Beras AD".

## Decisions of the owner (2026-12-28)

| Subject | Decision |
| --- | --- |
| Size | "Ukuran" shows one button for each size. Nothing is selected at first, except for a rice with one size (owner, 2027-01-02) |
| Order card on desktop | Small, as in the old shop: title, quantity with stock, subtotal, button |
| Description and claims | On a card, on desktop and phones. One card for both, with a line between them (choice of Claude, as the owner asked) |
| Photos | Several photos are a Swiper row at all widths. The dots are on the photo, at the bottom |
| Reviews | The title is "Ulasan". The totals, and a Swiper row with dots for the newest 5 reviews, at all widths. A page with all reviews comes after the rebuild |
| Phone | A back arrow and the cart at the top, and no navigation at the bottom. The button fills the width, without a white bar behind it |
| After adding | A drawer from the bottom on phones, and a pop-up on desktop. Both have the message, the rice, other rice and two buttons |
| Quantity after adding | Only in the drawer, because the page on phones has no quantity. The press adds first. The drawer then shows how many packages of this rice are in the cart, and changes them immediately |
| Stock on phones | In the drawer, next to the quantity, as on desktop. The page shows it only when there is none: "Stok habis" |
| Products in the drawer and the pop-up | The added rice has its size after the name, and no price per kg (owner, 2027-01-02). "Sudah masuk keranjang" is small, with medium weight |
| Other rice | Cards with photo, name and price, at most 3. A press opens the product page. There is no button to add it directly |
| Pop-up on desktop | One column: "Beras lainnya" is below "Sudah masuk keranjang", as in the drawer |
| Footer | The footer of the shop, on desktop and phones |
| Quantity on desktop | It is the number to add, not the total in the cart, because the button says "Tambah". The card shows separately how many are in the cart |
| Without a session | The button opens the sign-in page, as on the home page |

## Text

Written with the copywriting skill. The delivery line is the approved text of the home page.

| Part | Text |
| --- | --- |
| Browser tab | Beras Mentik Wangi - Toko Beras AD |
| Breadcrumb, desktop | Beranda, then the name of the rice |
| Rating below the name | 4,7, then the link "3 ulasan" |
| Price, no size chosen | Mulai Rp54.000, without the line below (owner, 2027-01-02) |
| Below the price, size chosen | 5 kg, Rp18.000 per kg |
| Size | Ukuran, then a button for each size: 3 kg, 5 kg, 10 kg |
| No size chosen | Pilih ukuran (button on phones), Pilih ukuran dulu (gray text on desktop) |
| Order card, desktop | Atur pesanan, Stok 4, 3 sudah di keranjang, Subtotal |
| Whole stock in the cart | Stok 4, semuanya sudah di keranjang, then the button "Cek keranjang" |
| Other sizes in the cart use the stock | Stok tidak cukup, sisanya sudah di keranjang, then the button "Cek keranjang" |
| Button | Tambah ke keranjang |
| Card title | Tentang beras ini |
| Claim | 100% organik, ditanam tanpa pestisida. |
| Delivery | Area antar sampai 10 km dari toko kami di Magelang. Ongkos kirim dihitung dari jarak ke alamat Anda. |
| Review title | Ulasan |
| Review total | 4,7 dari 5 bintang, 3 ulasan |
| Below the reviews, with more than 5 | Menampilkan 5 ulasan terbaru |
| Long review | Selengkapnya |
| Drawer and pop-up title | Sudah masuk keranjang |
| Quantity, only in the drawer | Jumlah di keranjang, Stok 4, Subtotal |
| Other rice there | Beras lainnya |
| Buttons there | Lanjut belanja, Cek keranjang |
| Only for screen readers | Jejak halaman, Kembali, Keranjang, Jumlah kemasan, Kurangi jumlah, Tambah jumlah, Perbesar foto Beras Mentik Wangi, Perbesar foto ulasan, Tutup |

The name, the description and the reviews come from the server.

## Layout

### Below 1024px

1. **Top bar**, 56px high, always visible: back arrow, "Toko Beras AD", cart with its number. It replaces the shop name and the floating navigation on this page.
2. **Photo**, square. Below 640px it has the full width. From 640px it is in the center, at most 384px and 45% of the screen height.
3. **Name, rating, price, weight with price per kg.**
4. **"Ukuran"**, and the size buttons below it.
5. **Card** with the description, a line, the claim and the delivery.
6. **"Ulasan"**: totals, then the row of reviews with dots below.
7. **"Tambah ke keranjang"**, 52px high, always visible at the bottom with 16px space around it, and the safe area of the phone added. It stops at the end of the reviews, so that it does not cover the footer, with 32px above and below it (owner, 2026-12-28). From 640px, it is at most 480px wide and in the center.
8. **Footer** of the shop, in one column. Its space at the bottom is 32px instead of 112px, because this page has no floating navigation there.

### From 1024px

A breadcrumb, "Beranda" and the name of the rice, is above the photo (owner, 2026-12-28). It is 14px, "Beranda" opens the home page, and a very long name is cut on one line. Phones have the back arrow instead.

Below it are two equal columns with 48px between them. The photo is on the left. On the right:

1. Name and rating.
2. Price and size at the left, order card at the right. The order card is 320px wide, and 264px below 1280px.
3. Card with the description, the claim and the delivery, as wide as the column.

Below both columns is "Ulasan", with the totals at the left (320px) and the row of reviews at the right. "Produk" is green in the navigation. The footer of the shop is at the end, as on the home page.

### Drawer and pop-up

| Part | Drawer, below 1024px | Pop-up, from 1024px |
| --- | --- | --- |
| Place | At the bottom edge, with 24px corners at the top. From 640px, at most 480px wide | In the center, 560px wide, 24px corners |
| Order | Title, rice, quantity with stock, subtotal, line, other rice, buttons | Title, rice, line, other rice, buttons |
| Title | 16px, medium weight, with a green check mark of 28px | The same |
| The added rice | Photo of 72px and name | The same |
| Other rice | Cards with a thin edge and 12px corners, next to each other, 12px apart. The photo is 96px high, with name and price below it. The text is 16px, and 14px with 3 cards | The same, with a photo of 112px and always 16px text |
| Low screen | The middle part scrolls. The title and the buttons stay visible | The same |
| Close | Cross, swipe down, press outside, Escape, or the back button of the phone | Cross, press outside, Escape |

### Space

All values come from DESIGN.md. The first draft was too tight on phones, so the groups now have more space.

| Between | Phone | Desktop |
| --- | --- | --- |
| Label and its field, name and rating | 8px | 8px |
| Lines in one group | 16px | 16px |
| Groups, such as price and size | 24px | 24px |
| Size and the card | 32px | 24px |
| Sections | 48px | 64px |
| Inside a card | 20px | 24px |
| Two review cards | 12px | 24px |
| Row of reviews and its dots | 16px | 16px |
| Navigation and content | 0px | 24px to the breadcrumb, 16px from there to the photo |

### Details

- **The photo** fills its card to the edges, with 16px corners. All photos in the shop are square now. A photo with another shape is shown complete, with white space around it.
- **Several photos** are a Swiper row. The dots are 12px above the bottom edge of the photo, on a small white pill, so that they are visible on each photo. One photo has no dots. Now, each product has only one.
- **A review card** has the picture, the name with the stars below it, and the date at the right, then the comment and the photos. In a narrow card, on phones and on desktop at about 1024px, the date is at the bottom right of the card (owner, 2026-12-29). On phones it is 290px wide, so a part of the next card is visible. From 1024px, two cards fill the row. The dots are not shown when all cards fit.
- **A long comment** shows 6 lines and "Selengkapnya", which opens the rest in the card. The server has no limit for the length.
- **The name** is 26px, and 32px from 1024px. **The price** is 26px at all widths.
- **The rating** is a number without a row of five stars, because five full stars next to 4,7 are not true. Each review has its own stars, with empty ones for a lower rating. In the review totals, the number is 32px, so that it is not louder than the name and the price.
- **Dates** show how long ago the review was written, such as "10 bulan yang lalu" (owner, 2026-12-29).
- **The size** changes the price, the line with the weight and the price per kg, the stock and the subtotal. The stock is the number of packages that is left beside the other sizes of this rice in the cart. A new choice sets the quantity to 1. A size without enough stock is gray and cannot be chosen. All rules are in [package_size_feature.md](../../../server/docs/specs/package_size_feature.md#customer-app).
- **"Pilih ukuran"** on phones scrolls to the sizes, which fade once, and puts the keyboard focus on the first one.

## Behavior

### The page

- **Phones** always add 1 package. The buyer changes the number in the drawer.
- **Desktop** adds the number in the order card. It starts at 1. The buyer presses minus and plus, or types a number. The lowest is 1 and the highest is the stock minus what is already in the cart. A higher number becomes the highest. After adding, it is 1 again.
- **"3 sudah di keranjang"** is below the quantity when this rice is in the cart. The number comes from the cart that the shop layout already loads.
- **"Tambah ke keranjang"** shows a spinner. Then the drawer or the pop-up opens, and the number at the cart grows.
- **Without a session**, the button opens `/masuk?lanjut=/produk/<slug>`. The buyer comes back to the same rice, and the quantity is 1 again.
- **The back arrow** goes to the page before. If the buyer came from a shared link, it goes to `/#produk`.
- **"3 ulasan"** scrolls to the reviews.
- **A photo** opens in a viewer on the full screen: the photos of the product, or the photos of that one review. The buyer swipes, uses the arrow keys and zooms. The arrow keys work only in the viewer.
- **From the home page**, the product page opens without waiting, because the list already has the data of each product. The reviews come a moment later.

### The drawer and the pop-up

- **"Jumlah di keranjang"**, only in the drawer, is the total of this rice in the cart. With 2 in the cart before, it shows 3 after adding 1.
- **Plus and minus** change the cart. Fast presses become one request. The lowest is 1, because the buyer removes a rice on the cart page.
- **"Cek keranjang"** opens `/keranjang`. If a change in the drawer is not saved yet, the button waits for it.
- **"Lanjut belanja"** opens `/#produk`.
- **Closing** in another way stays on the product page.
- **"Beras lainnya"** shows at most 3 other kinds of rice that are in stock, in the order of the home page. The cards share the full width, so one or two cards are wider and leave no empty place. The server has no recommendations. Now there are two others.

### Motion

- The drawer slides up from the bottom edge and leaves faster. The pop-up fades in and grows from scale 0.98 in 200ms.
- The check mark in the title grows into place once.
- From the home page, the photo of the card moves into the photo of this page in 300ms.
- The rating and the reviews fade in for 200ms when they arrive.
- The photo viewer opens like the pop-up.
- The back arrow, the cart, the cards of other rice and the review photos become slightly smaller when pressed.
- With reduced motion, the drawer and the pop-up only fade, the photo does not move, and nothing becomes smaller.

## States

| State | What the buyer sees |
| --- | --- |
| Product loads from a shared link | The loading screen of the app |
| Unknown slug, or a renamed or deleted rice | "Halaman tidak ditemukan" and the button "Kembali ke beranda" |
| Product fails | "Terjadi kesalahan" and the button "Kembali ke beranda" |
| No stock | A gray button "Stok habis" that cannot be pressed. The quantity, the stock and the subtotal are not shown |
| Stock of 1 | Minus and plus are gray |
| The whole stock is in the cart | The button is "Cek keranjang" and opens `/keranjang`, on desktop and phones. The desktop card shows no quantity and no subtotal |
| No description | The card shows only the claim and the delivery, without the title and the line |
| Photo does not load | A light gray square of the same size, with the name of the rice |
| Reviews load | Gray placeholders for the rating and the reviews |
| Reviews fail | The rating and the review section are not shown |
| No reviews | "Belum ada ulasan" in the place of the rating, without a link. The review section is not shown |
| Review of a deleted user | "Pelanggan" as the name, and the icon in the place of the picture |
| Not enough stock, because the stock or the cart changed in the meantime | "Stok tidak cukup untuk menambah lagi". The page loads the stock and the cart again, and no drawer opens |
| The stock was sold in the meantime | "Stok beras ini sudah habis", and the page changes to "Stok habis" |
| The shop removed the size in the meantime | "Ukuran ini sudah tidak dijual", and the page loads the sizes again |
| Adding fails: too many requests, no connection, or another error | "Beras belum masuk ke keranjang, coba lagi" |
| A change in the drawer fails | The old number comes back, with "Jumlah belum berubah, coba lagi" |
| Other rice loads, fails or is empty | "Beras lainnya" is not shown. The line above it is not shown either |

## Data

| Request | Use |
| --- | --- |
| `GET /products/:slug` | `_id`, `name`, `slug`, `images`, `description`, `stockKg`, and `sizes` with `weightPerUnit`, `price` and `stock`. An unknown slug gives a 404 |
| `GET /products/:slug/reviews` | `reviews`: `rating`, `comment`, `images`, `createdAt`, `user.name`, `user.avatar`. `analytics`: `average`, `total`, `star5` to `star1` |
| `GET /products` | "Beras lainnya" |
| `POST /customers/cart` | Adds: `{ products: [{ product: <_id>, weightPerUnit, quantity }] }`. The reply has the complete cart, so the drawer knows the total. Too much gives a 400 with `INSUFFICIENT STOCK`. No stock gives a 404 with `STOCK NOT FOUND` |
| `PATCH /customers/cart` | Sets the quantity in the drawer on phones, with the same body. The server allows 50 of these in 15 minutes |

- `average` is text, such as `"4.7"`. Without reviews it is the number `0`.
- The product must arrive before the page opens, so that an unknown slug shows the 404 page and the browser tab has the name. The reviews and the other products are separate promises, so a slow reply does not stop the page.

## What this page builds

- `pages/product/`: the page, and its parts for photo, order, description, reviews, photo viewer and the window after adding. The drawer and the pop-up use the same parts for the rice, the other rice and the buttons.
- `ProductQuery` in `product.api.ts`, `ProductReviewsQuery` in `review.api.ts`, and `UpdateCartItem` in `cart.api.ts`. `AddCartItem` gets a quantity.
- From the home page to `shared/`, because two pages now use them: the errors and the redirect of adding to the cart, and the stars. The home page used them until the sizes came.
- In the shop layout: the top bar in the place of the shop name and the bottom navigation, only on this page and below 1024px. The footer there gets less space at the bottom.
- The package `dayjs`, which is already in the [stack](../AGENTS.md#stack).
- From HeroUI: `NumberField`, `Drawer`, `Modal`, `Meter`, `Avatar`, `Skeleton`. From Swiper: the rows of photos and reviews, and the zoom of the viewer.

[DESIGN.md](../DESIGN.md) has: the top bar and the button on phones, the order card, the drawer and the pop-up, the sizes of the name and the price, the square photo with dots on it, the review row with dots on this page, and sliding as an allowed movement for drawers. "The Full Price Rule" gets an exception for the drawer and the pop-up (owner, 2026-12-28).

### Later: page with all reviews

The owner wants this page after the rebuild of the customer app (2026-12-28), as on Tokopedia. It is also in [STATUS.md](../../../server/docs/STATUS.md#approved-work).

- A link "Lihat semua ulasan" next to "Ulasan" opens it. Proposed URL: `/produk/<slug>/ulasan`.
- It has the totals, filters by stars and by photos, and all reviews in pages.
- The server needs pages and filters for `GET /products/:slug/reviews`, with tests. The admin request already has pages, but no filters.
- It gets its own specification first.

### Later, at the release

The payment page of Midtrans gets a link to each product from `server/src/api/order/order.utils.ts`, now `/products/<id>`. The new page opens only with the slug, so the server must send `/produk/<slug>`. It does not have the slug at that place yet.

## Acceptance

- Checked at 320px, 375px, 768px, 1024px and 1440px, with the keyboard only, and with reduced motion.
- All states above are seen, not only written. Also a rice with 5 photos, a tall photo, a very long name, a description of 1,000 characters, a review of 1,000 characters and a review with 3 photos.
- The space between the parts is measured in the browser and is the same as in the table.
- With 2 packages in the cart, adding 1 shows 3 in the drawer. Five fast presses on plus send one request.
- The drawer closes with a swipe, and the page behind it does not scroll.
- Two sizes of one rice: the stock of each follows what the other has in the cart.
- "Tambah ke keranjang" without a session, then signing in: the buyer comes back to the same rice.
- The tests use the demo server or replies that are made in the browser, not the real database.
- `typecheck` and `build` pass.
- The owner gets pictures of phone and desktop.
