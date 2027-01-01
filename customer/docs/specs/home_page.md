# Home page

- **Date**: 2026-12-27
- **Status**: approved by the owner and built on 2026-12-27. The owner still has to check the built page
- **Built page**: [phone](../design/home/phone.jpg), [desktop](../design/home/desktop.jpg)
- **URL**: `/`, public
- **Look**: [DESIGN.md](../DESIGN.md)

## Goal

A buyer sees what the shop sells and what it costs, and adds rice to the cart without opening another page.

### Not in this page

- A search bar. The server has no product search.
- The sign-up banner of the old page. "Masuk" is already in the navigation.
- Reviews that move automatically.

## Sections

All texts are approved by the owner (2026-12-27).

| Order | Section | Text |
| --- | --- | --- |
| 1 | Banner title | Beras Pilihan untuk Setiap Hidangan |
| | Banner text | Kualitas beras terbaik yang terjaga kemurniannya, solusi cepat kebutuhan harian beras Anda |
| | Banner button | Pilih beras |
| 2 | Product title | Beras Kami |
| 3 | Reasons title | Kenapa Harus Toko Beras AD? |
| | Card 1 | **100% Organik**: Beras kami ditanam tanpa pestisida. |
| | Card 2 | **Harga Terjangkau**: Harga per kg tertulis di setiap produk, jadi mudah dibandingkan. |
| | Card 3 | **Hasil Panen Terbaik**: Nasinya harum dan pulen. |
| 4 | Delivery title | Kami mengantar pesanan Anda sampai ke rumah |
| | Delivery text | Area antar sampai 10 km dari toko kami di Magelang. Ongkos kirim dihitung dari jarak ke alamat Anda. |
| 5 | Review title | Apa Kata Pelanggan? |
| 6 | Footer address | Jalan Mrica 3 T26, Lembah Hijau, Magelang 56172, Jawa Tengah |
| | Footer links | Lihat di peta, FAQ, Syarat dan ketentuan, Kebijakan privasi |
| | Footer logos, names only for screen readers | Instagram, Facebook, WhatsApp |

- The banner has [the photo of the Selogriyo rice terraces](https://commons.wikimedia.org/wiki/File:Terasering_Persawahan_Selogriyo.jpg), near Magelang, by Heri Nugroho. The license, CC BY-SA 4.0, requires a credit. The owner decided to show no credit on the page (2026-12-27).
- Section 3 has three cards with an icon in a soft green square, as on the old page. The icons are `Sprout`, `Coins` and `ThumbsUp`. The sprout replaced a check badge, because it shows "ditanam tanpa pestisida" (owner, 2026-12-28).
- Section 4 has a picture of a courier on a scooter with a sack of rice in a courier bag: [delivery.svg](../../public/images/delivery.svg). The scooter is from [Openclipart](https://openclipart.org/detail/332442/scooter), CC0, in our colors. The other parts are our own drawing. No credit is necessary.
- The three cards contain demo claims. See [PRODUCT.md](../PRODUCT.md#evidence-on-hand).
- The server sends only reviews with 5 stars to this page, but the title does not say so. If the shop opens for real buyers, send all reviews or say it in the title.

## Layout

| Part | Phone | From 640px | From 1024px |
| --- | --- | --- | --- |
| Banner | Text at the bottom of the photo | The same | Text on the left |
| Products | Swiper row with dots. Cards are at least 260px wide and grow to fill the row | The same | The same |
| Reasons | One below the other | 3 columns | 3 columns |
| Delivery | Text above the picture | The same | Text on the picture, at the left |
| Reviews | The same row as the products, without dots. All reviews that the server sends | The same | The same |
| Navigation | Floating pill at the bottom, shop name at the top of the page | The same | Floating pill at the top, over the banner |
| Footer | One column, with space for the floating pill | 3 columns | 3 columns |

## Data

| Data | Request | Use |
| --- | --- | --- |
| Products | `GET /products` | `_id` for the cart, `name`, `slug`, `price`, `weightPerUnit`, `images[0]`, `stock`. Products without stock go to the end |
| Reviews | `GET /reviews` | Up to 5. `rating`, `comment`, `user.name`. Leave out reviews without a comment |
| Session | `GET /me` | "Masuk" or "Akun", and if the cart and the profile are loaded |
| Profile | `GET /customers/user` | Profile picture in the navigation |
| Cart | `GET /customers/cart`, only for a signed-in customer | Number of items in the navigation |

Products and reviews are separate promises from `clientLoader`, so a slow or failed reply for reviews does not stop the products.

## Behavior

- **"Pilih beras" and "Produk"** scroll to the products.
- **A product card** shows the photo, the name, the price and "Tambah", without the weight and the price per kg (owner, 2026-12-29).
- **A product card** opens `/produk/<slug>`.
- **"Tambah"** sends `POST /customers/cart` with a quantity of 1. The button shows a spinner, then a check mark while the number at the cart changes. The number counts all packages, so it also changes for a second package of the same rice.
- **"Tambah" without a session** opens `/masuk?lanjut=/%23produk`, and the buyer comes back to the products after signing in.
- **"Lihat di peta"** opens the position of the shop in Google Maps in a new tab.
- **The logos** open the home pages `instagram.com`, `facebook.com` and `whatsapp.com` in a new tab, until the shop has accounts.
- **"FAQ", "Syarat dan ketentuan" and "Kebijakan privasi"** go to `/faq`, `/syarat-dan-ketentuan` and `/kebijakan-privasi`. Each page comes later with its own specification.
- **The floating pill** stays visible while scrolling. It shows "Masuk" without a session, and "Akun" with the profile picture and the cart number with a session.
- **The current page** is a green pill with white icon and word. On desktop, "Produk" is green after the buyer clicks it, until they open another page or click the shop name. On phones, the other items are only icons, with a name for screen readers.
- **The dots** below the products are buttons that move the row. They are not shown when all products fit.

## States

| State | What the buyer sees |
| --- | --- |
| Products load | Four gray cards of the same size |
| Products fail | "Produk tidak bisa dimuat" and the button "Coba lagi" |
| No products | "Belum ada beras yang dijual." |
| No stock | "Stok habis" in the place of "Tambah" |
| Not enough stock for one more | "Stok tidak cukup untuk menambah lagi" |
| "Tambah" fails | "Beras belum masuk ke keranjang, coba lagi" |
| Reviews load, fail or are empty | The section is not shown |
| Unknown URL | "Halaman tidak ditemukan" and the button "Kembali ke beranda" |
| Unexpected error | "Terjadi kesalahan" and the button "Kembali ke beranda" |

## What this page builds

This is the first page, so it also needs:

- The project: `package.json`, Vite, React Router, TypeScript, Tailwind and HeroUI, with `strictPort` on 5173.
- `app.css` with the variables of DESIGN.md, and the two fonts as files in the project.
- `root.tsx` with the loading screen and the error page.
- `shop.layout.tsx` with both navigations and the footer.
- The pictures: banner photo, `delivery.svg` and the three brand logos.
- The API modules `auth`, `cart`, `product` and `review`, only with the requests in the table above.
- `price.utils.ts` for the Rupiah format.

The links to the product, cart, order, account, FAQ and legal pages show the 404 page until those pages exist.

## Acceptance

- Checked at 375px, 768px and 1440px, with the keyboard, and with reduced motion.
- All states above are seen, not only written.
- Text on the banner photo and on the floating pill has a contrast of at least 4.5:1 at the three widths, also while content moves below the pill. Icons in the pill need 3:1.
- `typecheck` and `build` pass, and the fonts load from the production build.
- The owner gets pictures of phone and desktop.
