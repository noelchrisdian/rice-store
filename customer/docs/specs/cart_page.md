# Cart page

- **Date**: 2026-12-29
- **Status**: approved by the owner and built on 2026-12-29. The owner still has to check the built page
- **Built page**: [phone](../design/cart/phone.jpg), [desktop](../design/cart/desktop.jpg)
- **URL**: `/keranjang`, only for signed-in buyers
- **Look**: [DESIGN.md](../DESIGN.md)

## Goal

A buyer checks what they will buy and what it costs, corrects it, and continues to the payment.

### Not in this page

- **The payment.** The old cart created the order directly. The server now needs a delivery address for each order, so the buyer chooses the address and pays on the checkout page, which comes next with its own specification.
- **Choosing only some of the rice.** An order always contains the complete cart.
- **The shipping fee and the delivery area.** They come on the checkout page (owner, 2026-12-29).
- **"Diskon Rp0" of the old page.** The shop has no discounts.
- **"Beras lainnya".** The buyer sees it after each "Tambah ke keranjang", and this page has one clear action.
- **A message when a price changed.** The cart always shows the current price, and the server does not keep the old one.

## Decisions of the owner (2026-12-29)

| Subject | Decision |
| --- | --- |
| Button | "Beli". It opens the checkout page, `/checkout` |
| Total | Only the price of the rice in the cart. No shipping fee and no delivery area |
| Price of a rice | One price: the number of packages times the price of its size. The size is after the name (owner, 2027-01-02). No price per kg |
| Sizes | Each size of a rice has its own line, quantity, trash icon and "Urungkan" (owner, 2027-01-02) |
| Bottom of the page on phones | The total is in the button, without a white bar and without the floating navigation |
| Removing a rice | Immediately, with a message for 5 seconds. "Urungkan" is a white button with a thin edge and green text |

The URL `/checkout` is an exception from the Indonesian page URLs, because the word is more familiar to buyers.

## Text

| Part | Text |
| --- | --- |
| Browser tab | Keranjang - Toko Beras AD |
| Title | Keranjang |
| Summary, desktop | Ringkasan belanja, then Total and Rp260.000 |
| Button | Beli. On phones also the total, such as Rp260.000 |
| Button, stock problem | Periksa stok beras dulu |
| Removed | Beras Ramos 5 kg dihapus, then the button "Urungkan" |
| More in the cart than in stock | Stok tinggal 2, kurangi atau hapus |
| Several sizes of one rice together above the stock | Stok tinggal 12 kg, kurangi atau hapus, at each of its lines |
| No stock | Stok habis, hapus dari keranjang |
| Empty cart | Keranjang masih kosong. Beras yang Anda pilih akan muncul di sini. Then "Beras Kami" with the product cards |
| Only for screen readers | Jejak halaman, Kembali, Jumlah Beras Ramos 5 kg, Kurangi jumlah, Tambah jumlah, Hapus Beras Ramos 5 kg |

## Layout

### Below 1024px

1. **Top bar**, 56px high, always visible: back arrow and "Keranjang" in the center. It has no cart icon, because this is the cart.
2. **One card with all rice**, with a line between them. For each one: photo of 96px, and next to it the name with the trash icon at the right, the price, and the quantity.
3. **"Beli"**, 52px high, always visible at the bottom, with the total at the right inside it. It has the same place, shadow and width as "Tambah ke keranjang" on the product page.
4. **Footer** of the shop, with 32px at the bottom. With a short cart, it starts below the first screen, so that the button stays at the bottom edge.

There is no summary card on phones, because it would show only the total, which is already in the button.

### From 1024px

The title "Keranjang", 32px, is above two columns with 24px between them. There is no breadcrumb (owner, 2027-01-02):

- **Left:** the card with all rice. Each one is a single row: photo of 96px, name, quantity, price, trash icon. Below 1280px, the photo is 80px.
- **Right:** "Ringkasan belanja", 360px wide, and 320px below 1280px. It has the total and the button "Beli". The card stays visible while a long cart scrolls.

"Keranjang" is green in the navigation. An empty cart has the text at the left, and the product cards of the home page below it, at all widths. It has no summary (owner, 2026-12-29). The cards are in a grid without swiping: two in each row on phones, and three from 640px (owner, 2026-12-30).

### Space

| Between | Phone | Desktop |
| --- | --- | --- |
| Top bar or title and the first card | 0px | 24px |
| Photo and text | 16px | 24px |
| Name and price | 4px | |
| Price and quantity | 12px | 24px |
| A rice and the line between two | 20px | 24px |
| The two cards | | 24px |
| Inside the summary | | 24px |
| Button and footer | 32px | 72px |

## Behavior

- **Without a session**, `/keranjang` opens `/masuk?lanjut=/keranjang`. The buyer comes back to the cart after signing in.
- **The cart loads again** each time the page opens, so that prices and stock are current.
- **Plus and minus** change the numbers on the page immediately. The request goes out 0.5 seconds after the last press, because the server allows 50 changes in 15 minutes. The buyer can also type a number. The lowest is 1 and the highest is the stock. All sizes of a rice share the stock, so plus is gray as soon as they reach it together.
- **The trash icon** removes the rice. A message with "Urungkan" stays for 5 seconds. On phones it is 24px above "Beli", and from 1024px below the navigation, so that it covers neither. This applies to all messages of the shop (owner, 2026-12-29). For 0.3 seconds after a press on the trash icon, the list ignores presses, so that a fast second press does not remove the next rice. "Urungkan" adds the same number again. The rice then comes back at the end of the list, because the server adds it as new. The message also stays, and works, when the buyer opens another page. It has no "Urungkan" if the stock is too low to add the same number again.
- **The photo and the name** open the product page.
- **"Beli"** opens `/checkout`. If a change is not saved yet, the button waits for it. If saving fails, the buyer stays here.
- **Leaving the page** directly after plus or minus also saves the change.
- **The back arrow** goes to the page before. If the buyer opened the cart directly, also with signing in between, it goes to the top of the home page (owner, 2026-12-30).
- **The price of a rice** changes with its quantity: 2 packages of Rp90.000 show Rp180.000.
- **The total** is the sum of these prices. A rice without stock does not count.

### Motion

- A removed rice disappears immediately, and the rows below it slide up in 200ms (owner, 2026-12-29). With reduced motion, they jump. The empty cart fades in for 200ms.
- After "Urungkan", the rice fades in and grows from scale 0.98 in 250ms at the end of the list (owner, 2026-12-30). With reduced motion, it only fades in. The other rows do not move, and no row moves when the page opens.
- Everything that the buyer can press becomes slightly smaller when pressed.
- Numbers do not move, as [DESIGN.md](../DESIGN.md#motion) requires.

## States

| State | What the buyer sees |
| --- | --- |
| Page loads | The old page stays until the cart arrives. With a direct link, the loading screen of the app |
| Cart fails | "Terjadi kesalahan" and the button "Kembali ke beranda" |
| Empty cart, also after the last rice is removed | The text for the empty cart and the product cards. A card opens the product page. If the products fail, "Produk tidak bisa dimuat" and "Coba lagi". No total and no button "Beli" |
| More in the cart than in stock | A red line below the quantity. One press on minus sets it to the stock. The button is gray |
| Stock too low for one package of this size | Pale photo, the red line "Stok habis, hapus dari keranjang", and only the trash icon. No price and no quantity. The button is gray |
| The session ended | The sign-in page, then back to the cart |
| The stock changed during a change of the quantity | "Stok tidak cukup untuk menambah lagi", and the cart loads again |
| A change fails | The old number comes back, with "Jumlah belum berubah, coba lagi" |
| Removing fails | The rice comes back, with "Beras belum terhapus, coba lagi" |
| "Urungkan" fails | "Beras belum masuk ke keranjang, coba lagi" |
| A rice was deleted by the shop | The server removes it from the cart, and it is not shown |
| Photo does not load | A light gray square of the same size |

## Data

| Request | Use |
| --- | --- |
| `GET /customers/cart` | `products`: `weightPerUnit`, `price`, `quantity`, and `product` with `_id`, `name`, `slug`, `images`, `stockKg`. An empty cart has an empty list. The app calculates the limit of each line in `cart.utils.ts` |
| `PATCH /customers/cart` | Sets a quantity: `{ products: [{ product: <_id>, quantity }] }`. The quantity 0 removes the rice |
| `POST /customers/cart` | "Urungkan" |
| `GET /products` | The cards in the empty cart |

The page calculates the total from its own numbers, so that it changes together with the quantity. The server calculates the price of the order again.

No change of the server is necessary.

## What this page builds

- `pages/cart/`: the page, the list and the summary.
- A layout that protects pages for buyers. The later pages, such as orders and account, use it too.
- `quantity_field.tsx` moves from the product page to `shared/components/`, because two pages now use it. The product cards and their row move from the home page for the same reason.
- The cart type gets the fields in the table above.
- The top bar in the shop layout also works on this page, with a title in the place of the shop name.
- The messages at the top get the button "Urungkan", and a place below the navigation on desktop.
- In [DESIGN.md](../DESIGN.md): the exception of the cart from "The Full Price Rule" while each rice has one size, the top bar with a title, and the message with a button. With several sizes, the cart must show the size of each rice.

"Beli" shows the 404 page until the checkout page exists.

## Acceptance

- Checked at 320px, 375px, 768px, 1024px and 1440px, with the keyboard only, and with reduced motion.
- All states above are seen, not only written. Also a cart with 8 kinds of rice, a very long name, and a total above Rp10.000.000.
- Five fast presses on plus send one request. Changes of two kinds of rice at the same time are both saved.
- Removing, then "Urungkan": the same number is in the cart again.
- "Beli" directly after plus: the new number is saved first.
- The product page and its drawer still work.
- The tests use replies that are made in the browser, not the real database.
- `typecheck` and `build` pass.
- The owner gets pictures of phone and desktop.
