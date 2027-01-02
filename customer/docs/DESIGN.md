---
name: Toko Beras AD
description: A familiar online grocery shop for rice, delivered in Magelang
colors:
  accent: "#3C6F2D"
  accent-hover: "#2C5521"
  accent-foreground: "#FFFFFF"
  accent-soft: "#E4EEDF"
  background: "#F6F8F5"
  foreground: "#17231A"
  surface: "#FFFFFF"
  surface-secondary: "#EEF2EC"
  muted: "#56635A"
  default: "#E9EEE7"
  separator: "#DDE4DA"
  field-border: "#7F8C82"
  warning: "#8F5400"
  danger: "#B3261E"
typography:
  display:
    fontFamily: "Rubik, sans-serif"
    fontSize: "50px"
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: "Rubik, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "Rubik, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3
  price:
    fontFamily: "Rubik, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.3
  lead:
    fontFamily: "Nunito Sans, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Nunito Sans, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Nunito Sans, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  photo: "8px"
  control: "12px"
  card: "16px"
  banner: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-banner:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent-hover}"
    rounded: "{rounded.control}"
    height: "52px"
    padding: "0 28px"
  product-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
    padding: "16px"
---

<!-- SEED: established with the user before implementation; re-run /impeccable document once there's code to capture the actual tokens and components. -->

# Design System: Toko Beras AD

Product facts are in [PRODUCT.md](PRODUCT.md). Code rules are in [AGENTS.md](AGENTS.md).

Labels: **Approved** comes from an answer or a choice of the owner on 2026-12-27. **Proposed** comes from Claude and can change without a discussion about the complete design.

## Overview

**Creative North Star: "The familiar shop, done carefully"**

**Approved.** The owner chose the standard look of an online grocery shop: photo banner, white product cards, one green. A buyer knows immediately how to use it. The owner also chose "fully standard" when asked for a special feature, and accepts that the page looks familiar. Do not add unusual layouts, maps as decoration, or surprise effects. Two parts have their own character, as the owner asked: the floating glass navigation and the delivery picture.

The quality comes from execution: good photos, exact spacing, clear prices, complete loading, empty and error states, and natural Indonesian text.

**Approved.** The reference for quality is [Good Eggs](https://www.goodeggs.com). Take from it:

- A white and very light ground, with one green for actions.
- Photos that carry the color of the page.
- Quiet cards with a thin edge or a soft shadow, and much space around them.

Do not take its popups, promotion bars, rotating banner or long category menu. The owner rejected the look of a crowded marketplace.

The owner chose the composition from a sketch. Pictures of the built home page: [phone](design/home/phone.jpg) and [desktop](design/home/desktop.jpg). Each page has its own folder in `design/`.

**Key Characteristics:**

- One accent color
- Real photos, and flat illustrations for the delivery and the sign-in page
- A floating glass navigation
- The price per kg is on the product page
- Light theme only
- Little motion

## Colors

Fresh and neutral: near-white with a slight green tint, dark green-black text, and one strong green.

The names are those of the HeroUI 3 theme variables, so set them once in `app/app.css` and use the utilities, such as `bg-accent` and `text-muted`. `accent-hover` and `accent-soft` are normally calculated by HeroUI. Set them only if the result differs clearly from the values here.

### Primary

- **Rice Leaf Green** (#3C6F2D): main buttons, links, the shop name, the selected state, focus rings and rating stars. This is the brand color that must stay. White text on it has a contrast of 6.0:1.
- **Deep Leaf** (#2C5521): hover and pressed state of the green, and text on the soft green.
- **Soft Leaf** (#E4EEDF): background of a selected item.

### Neutral

- **Rice White** (#F6F8F5): page background.
- **White** (#FFFFFF): cards, navigation, forms.
- **Mist** (#EEF2EC): photo placeholder and quiet areas inside a card.
- **Night Leaf** (#17231A): text.
- **Stem Gray** (#56635A): supporting text. Contrast of at least 5.6:1 on all light grounds here.
- **Separator** (#DDE4DA): lines between items. Only decoration.
- **Field Edge** (#7F8C82): border of input fields. It has 3:1 against white, which a control needs.

### Status

- **Amber** (#8F5400): something waits for the buyer. Its light background is #FBF0DC.
- **Red** (#B3261E): errors, cancelled orders, delete actions.

### Named Rules

**The One Green Rule.** Green means "you can press this" or "this is selected". Do not use it for decoration. Icons next to plain information, and the small stars in the review totals, are Stem Gray.

**The Status Rule.** Color shows if the buyer must act. The text always says the status, because color alone is not sufficient.

| Order status | Chip color |
| --- | --- |
| Belum dibayar | Amber |
| Diproses, Dikirim | Neutral (`default`) |
| Selesai | Green |
| Dibatalkan | Red |

## Typography

**Display Font:** Rubik. **Body Font:** Nunito Sans. Both have soft, open shapes that stay clear at small sizes, and both are free fonts from Google Fonts.

Keep the font files in the project. The old app lost its fonts in the production build because it imported them from Google inside the CSS.

### Hierarchy

| Role | Desktop | Phone | Use |
| --- | --- | --- | --- |
| Display | 50px / 700 | 32px | Banner title, once on each page |
| Headline | 26px / 600 | 22px | Section titles |
| Title | 18px / 600 | 16px | Product name, card title |
| Price | 19px / 600 | 18px | Prices and totals |
| Product page | 32px / 600, price 26px / 600 | 26px, price 26px | Name and price of the product page |
| Lead | 19px / 400 | 17px | Text under the banner title |
| Body | 16px / 400 | 16px | All other text, inputs and buttons |
| Small | 14px / 400 | 14px | Dates, helper text |

### Named Rules

**The Full Price Rule.** On the product page, the price of a chosen size never stands alone. Show the package weight and the price per kg near it: "Rp90.000", "5 kg, Rp18.000 per kg". This line follows the chosen size. Before a choice, there is only the starting price, "Mulai Rp54.000" (owner, 2027-01-02). No empty place is reserved for the line: it fades in, and the sizes glide down by its height with the first choice. Everywhere else, the weight is part of the name, such as "Beras Rojo Lele 5 kg" (owner, 2027-01-02): in the cart, the checkout, the orders, the invoice and the window after adding. The cart shows one price for each line, for its quantity (owner, 2026-12-29). A product card shows only the starting price: "Mulai Rp54.000", or "Rp80.000" for a rice with one size (owner, 2027-01-02).

Use tabular numbers for prices, quantities and totals. Keep paragraphs shorter than 70 characters per line. Toasts and error messages are one sentence without a period: join a second part with a comma and a small letter, such as "Akun belum bisa dibuat, coba lagi" (owner, 2026-12-27). Write sentence case, never all capitals. The exceptions are the banner title and the short section titles of the home page, which are in title case and aligned left: "Beras Kami", "Kenapa Harus Toko Beras AD?" and "Apa Kata Pelanggan?".

## Layout

**Approved** on desktop: wide photo banner, section title, then a row of product cards. The content is at most 1280px wide.

**Proposed** on desktop: the banner of the home page is wider than the content, at most 1408px, with 16px space to the edges of the screen. The floating navigation is over it, so that the glass effect is visible.

**Approved** at all widths: the products and the reviews of the home page are in Swiper rows, not in a grid (owner, 2026-12-27). A card is at least 260px wide. If all cards fit, they grow to fill the row, so there is no empty space. If not, a part of the next card is visible, and the buyer moves the row by hand. It never moves automatically. Dots that the buyer can click are below the products only, not below the reviews. Turn on the keyboard and accessibility modules of Swiper. Set the space between cards in `app.css`, not with `spaceBetween`: Swiper measures the cards without that space, and then shows dots when all cards fit.

**Approved** for the product page (owner, 2026-12-28): several photos are a Swiper row with the dots on the photo, on a small white pill. The reviews there have dots below. Both rows do not use the keyboard module, because the arrow keys would also move them behind the photo viewer. The dots work with the keyboard.

**Proposed** for the other parts on phones, as on the built home page:

- 16px side margin, with 12px between cards. The Swiper row continues to the right edge of the screen.
- The banner is shorter, with the text at the bottom of the photo.
- The floating pill at the bottom has four items: Beranda, Keranjang, Pesanan, Akun. Only the current page has a word. The shop name is at the top of the page, directly on the page background without a white bar, and scrolls away.
- The main action of a page, such as "Tambah ke keranjang" or "Bayar", stays visible above the floating pill.
- **Approved**: the product page has no floating pill. A bar of 56px with a back arrow, the shop name and the cart stays at the top. "Tambah ke keranjang", 52px high, stays at the bottom without a white bar behind it, and stops above the footer (owner, 2026-12-28).
- **Approved**: the cart has the same top bar, with "Keranjang" in the center and no cart icon. "Beli" is at the same place as "Tambah ke keranjang", with the total at the right inside it (owner, 2026-12-29). With a short cart, the footer starts below the first screen.
- **Approved**: the pages below `/akun` also have this top bar, with their own title and without the pill. The main button is at the end of the form, because the keyboard would push a fixed button over the fields (owner, 2026-12-30).

| Width | Side margin | Gap |
| --- | --- | --- |
| Below 640px | 16px | 12px |
| From 640px | 24px | 16px |
| From 1024px | 24px, then centered | 24px |

Space between sections is 48px on phones and 64px on desktop. The space above a title is larger than the space below it. Forms and the checkout use one column of at most 640px. From 1024px, the checkout can have a second column for the order total.

## Elevation & Depth

Almost flat. White cards on the light ground already show the levels.

- **Card** (`0 2px 10px rgba(20, 40, 20, 0.07)`): product cards. It is the value of `shadow-surface`.
- **Form card** (`0 12px 40px rgba(20, 60, 20, 0.16)`): the white card on the illustration of the sign-in and sign-up pages.
- **Overlay**: the default `shadow-overlay` of HeroUI for dialogs, menus and messages.

Do not put a card inside a card. Use a separator or space.

## Shapes

Soft corners that become smaller inside: banner 24px, card 16px, control 12px, photo in a card 8px. These are `rounded-3xl`, `rounded-2xl`, `rounded-xl` and `rounded-lg` with the default `--radius: 0.5rem` of HeroUI. Buttons are not pills. Only the navigation, the cart count and the status chips are fully round.

## Imagery

- Banner: [the photo of the Selogriyo rice terraces](https://commons.wikimedia.org/wiki/File:Terasering_Persawahan_Selogriyo.jpg), near Magelang, by Heri Nugroho. The license, CC BY-SA 4.0, requires a credit. The owner decided to show no credit on the page (2026-12-27).
- Put a dark green gradient below text on a photo, and check a contrast of at least 4.5:1 at each width.
- Product photos show the complete package in a white 4:3 frame, with empty space at the sides, and have an `alt` text with the product name. On the product page the frame is square, and the photo fills it.
- Do not use photos of wheat, foreign food or people who seem to be buyers of this shop.
- Illustrations are flat, with few large shapes, no outlines on large shapes and no detailed faces. [delivery.svg](../public/images/delivery.svg) is on the home page.
- [rice_field.svg](../public/images/rice_field.svg), and [rice_field_phone.svg](../public/images/rice_field_phone.svg) below 640px, are the background of the sign-in page. Their colors are livelier (owner, 2026-12-27): sky `#FBF4DC`, mountain `#C3E3AC`, fields `#93CC70` and `#63AE46`, leaves `#4F9A38`, stems `#3C6F2D`, rice `#EFA91F` and `#F4BF45`. Use these colors only in illustrations.
- The browser icon is a white "AD" in Rubik on the brand green (owner, 2026-12-27).
- Icons come from lucide-react. It has no brand logos in version 1.96, so the logos of Instagram, Facebook and WhatsApp come from Simple Icons (CC0), as files. Do not use emoji.

## Components

Only parts from the approved sketch are here. Use the HeroUI component first, and set its look with the theme variables.

### Buttons

Calm and clear. Green with white text, 44px high, 12px corners. Hover makes the green darker. Pressing makes it slightly smaller (scale 0.98). While it loads, it keeps its width and shows a spinner. A "Simpan" that has nothing to save is gray. One main button for each area; the others are `outline` or `ghost`. On a photo, the button is white with dark green text.

### Product card

Photo, name, then the starting price, such as "Mulai Rp54.000". There is no button: the complete card opens the product page, where the buyer chooses the size (owner, 2027-01-02). "Mulai" is 16px and normal, and it is not there for a rice with one size. While pressed, the card has a scale of 0.98. A product without stock for its smallest size stays visible, with a gray "Stok habis" in the place of the price. In a card narrower than 240px, the photo is square. While loading, a placeholder has about the same size as the card.

### Breadcrumb

Only from 1024px, and only on pages that the floating navigation does not have: the product, the checkout, the order details, the invoice, and the pages below "Akun". "Keranjang", "Pesanan" and "Akun" have none, because the navigation already marks them (owner, 2027-01-02). It shows "Beranda", each page before, then the current page in semibold, with a chevron between them, such as Beranda, Pesanan, the order number, Invoice. It is 14px and stands above the content (owner, 2026-12-28). It uses the links of React Router, because the links of the HeroUI component load the complete app again.

### Order card

Only on the product page from 1024px: "Atur pesanan", the quantity to add with the stock next to it, how many are already in the cart, the subtotal and the button. It is 320px wide, and 264px below 1280px. The quantity field is 132px wide and 48px high, with minus and plus of 44px. The subtotal is Night Leaf, because green means that you can press it. Before the buyer chooses a size, the card has only the title and the gray text "Pilih ukuran dulu", and its place keeps the full height, so that the description does not move (owner, 2027-01-02).

### Sizes

A radio group with the title "Ukuran", below the price on the product page (owner, 2027-01-02). Each size is a button of 44px with a thin edge, such as "5 kg". The chosen one has a green edge, a light green surface and green text. A size without enough stock is gray. Nothing is chosen at first, except for a rice with one size. On phones, the main button is a green "Pilih ukuran" until then.

### Cart

One white card with all rice and a line between them (owner, 2026-12-29). Each one has a photo of 96px, the name, the price for its quantity, the quantity field and a gray trash icon of 20px. From 1024px, it is one row, and "Ringkasan belanja" is a second card at the right, 360px wide, and 320px below 1280px. Phones have no summary card. A stock problem is a red line below the name or the quantity, and the main button is gray with the text "Periksa stok beras dulu". The empty cart shows the product cards of the home page, so that the buyer can add rice directly (owner, 2026-12-29). They are in a grid, not in a Swiper row: two in each row on phones, and three from 640px (owner, 2026-12-30).

### Checkout

White cards with 12px between them: address, rice, payment method and summary. From 1024px, the summary with the button is a second card at the right, as in the cart. On phones, the button stays at the bottom with the total in it (owner, 2026-12-31).

A choice is a row with a round mark of 22px, and the chosen row is Soft Leaf. The payment methods are full rows of at least 56px with a gray icon, not the logo of the company. "Transfer bank" opens the banks below it, and names the chosen bank when it is closed. In the address list, a press on the row chooses the address, and pencil, trash icon and "Jadikan utama" are their own buttons.

While something is missing, the button is gray and says what to do, such as "Pilih metode pembayaran". When nothing is missing, it changes from gray to green in 200ms.

A row is light gray under the mouse and Soft Leaf immediately when pressed. It does not shrink. The banks fade in and the arrow turns, both in 200ms. While the order is sent, the address and the payment method are inactive (owner, 2027-01-01).

### Payment result

One white card of at most 560px with an icon in a circle of 56px: a clock in the warning color while the order waits for the payment, a white check mark on green when it is paid or confirmed, and a red cross when it is closed. The title is 26px, the countdown 32px in the warning color. "Batalkan pesanan" is red text without an edge. The total is 22px semibold while the order waits for the payment, and the estimated arrival 18px semibold after it. The address starts at the left, below its label. The ordered rice is below the details, with a photo of 48px, the name and the quantity. "Bayar sekarang" shows a spinner until the payment page opens (owner, 2027-01-01).

When the status changes, the complete content fades in for 200ms. The check mark also grows into place in 250ms. The red cross only fades in, and the countdown has no animation.

### Orders

The list has one white card for each order, and the complete card opens the details. The status is a round chip of 28px at the top right. The card has at most one button, which only does its own action. The status buttons above the list look like the quick choices of a form, and on phones the buyer moves them sideways (owner, 2027-01-01).

In the details, the steps "Diproses", "Dikirim" and "Selesai" are circles of 28px in one row. A finished step is green with a white check mark, the current one is Soft Leaf with a green edge and a dot, the others are white with a gray edge (owner, 2027-01-02). The WhatsApp logo is Deep Leaf, so that buyers recognize it. All measures are in [order_pages.md](specs/order_pages.md).

"Beri ulasan" in the details is a green underlined link at the right, 12px below the price, not a button, because too many buttons make the page restless. A reviewed rice has "Sudah diulas" there, in Stem Gray with a check mark (owner, 2027-01-02).

Without orders, or when nothing matches the filters, there is only a flat illustration of 200 x 160px with a title, in the center of the screen (owner, 2027-01-01).

### Row with a link

On the account page: a white card with one row of at least 80px for each page (owner, 2026-12-30). Each row has an icon of 22px in Deep Leaf, a title, a line of small text and a gray chevron of 20px, with a line between the rows. With a pointer on it, or when pressed, the row is Soft Leaf, and it stays so until the next page opens. It does not become smaller, because that leaves a gap at the edge of the card (owner, 2026-12-30). An action such as "Keluar" is in its own card, 60px high, without a chevron. The account area is one column of at most 560px, and everything in it starts at the same left edge.

A row can also open a form in the same card, such as "Ubah kata sandi". It is 60px high, with a semibold title and a chevron that points down, or up when the form is open (owner, 2026-12-30).

### Message

A white bar for 4 seconds, with text of 16px. On phones, it is at the bottom, 92px from the edge, above the navigation pill or the main button (owner, 2026-12-29). From 1024px, it is 104px from the top, so that it does not cover the navigation. A message with a button, such as "Urungkan", stays for 5 seconds. The button is white with a thin edge and green text, at the right of the text (owner, 2026-12-29).

### Drawer and pop-up

After "Tambah ke keranjang", a drawer comes from the bottom below 1024px, and a pop-up is in the center from 1024px (owner, 2026-12-28). Both have one column: a small title with a green check mark, the added rice with its size, "Beras lainnya" as cards with a thin edge, and two buttons. Only the drawer has the quantity. The title and the buttons stay visible, and the middle part scrolls. Corners are 24px.

A pop-up with a question, such as "Sudah benar?", is in the center at all widths, at most 440px wide. It repeats the new value in 22px semibold, and has two buttons of the same width: `outline` to go back, green to continue. On phones, it opens without the keyboard, so that nothing covers the value (2026-12-31).

If the question is about deleting, such as "Hapus alamat ini?", the button to continue is red instead of green (owner, 2026-12-31).

### Crop window

Full screen on phones, 480px wide on desktop (owner, 2026-12-30). The photo is on Night Leaf with a round frame, 24px from the edge of the area. Below it are a slider and one green button. The slider has a line of 6px, green up to a white circle of 24px with a green edge.

### Review form

Full screen on phones, 480px wide on desktop, like the crop window. The five stars are 36px in areas of 48px: gray outlines when empty, filled green when chosen, with a word such as "Bagus" beside "Penilaian". Photos are 80px, with a dark round button of 28px at the corner to remove them, and a dashed frame to add one. The line above the button is 12px, smaller than other text (owner, 2027-01-02).

### Invoice

One white card with text and lines only, no photos (owner, 2027-01-02). On all screens it has the edge of a receipt: square corners, and half circles of 5px cut out of the top and the bottom, 16px apart. From 640px, the rice is in columns. The printed page is always the wide layout on white, without the edge, also from a phone. "Lunas" is the light green pill of "Selesai" with a check mark, and on paper only the green word.

### Address card

One white card for each address (owner, 2026-12-30). The label is in 18px semibold, with "Utama" beside it as a light green pill on the main one. A gray pencil and trash icon of 20px are at the top right, as in the cart (owner, 2026-12-31). Below are the recipient, the phone number, the address and the notes, then "Jadikan utama" as a green word. When another address becomes the main one, or one is deleted, the cards slide to their new place in 200ms, the new main one above the others.

### Map

- **In a form:** a picture of the map that does not move, in the frame of a field, with one row "Ubah lokasi" below it. The complete frame opens the large map.
- **Large map:** full screen on phones, a pop-up of 640px on desktop (owner, 2026-12-30). The pin stays in the center: green with a white edge, and red outside the delivery area. While the buyer drags the map, it lifts by 8px and a dot marks the exact place. The area is a circle in Night Leaf, 2px wide and filled at 8%, because green is difficult to see on a map. The buttons on the map are white with green text and a small shadow.
- The credit "© OpenStreetMap" is always visible.

### Navigation

A floating pill of white glass, in the manner of Apple interfaces (owner, 2026-12-27). On desktop it is at the top, 60px high and as wide as its content: shop name, Produk, Keranjang, Pesanan, then Masuk or Akun, in the same order as on phones (owner, 2026-12-29), without a line between them. On phones it is at the bottom, 64px high, with 16px space around it and the safe area of the phone added.

- Glass: white at 82% on desktop and 60% on phones, where the page below is mostly white and a stronger white hides the effect, `backdrop-filter: blur(20px) saturate(180%)`, a thin white border, and the shadow `0 8px 28px rgba(20, 40, 20, 0.16)`.
- On desktop, each item has an icon and a word. The current page is a green pill (#3C6F2D) with a white icon and word, as on phones (owner, 2026-12-27).
- On phones, the current page is a green pill (#3C6F2D) with a white icon and word. The other items are only icons in Deep Leaf, 48px wide, with an accessible name. No words below the icons (owner, 2026-12-27).
- The icons are `House`, `Wheat`, `ReceiptText`, `ShoppingBag` and `UserRound` from lucide-react.
- With a session, the profile picture of the buyer replaces the `UserRound` icon of "Akun": a circle of 28px with a 2px green ring. Without a picture, or if it fails to load, the circle shows the icon (owner, 2026-12-27).
- Do not use Rice Leaf Green for small text here, because a dark photo below the glass lowers the contrast.
- With `prefers-reduced-transparency`, or without support for the filter, the pill is solid white.
- The number of items in the cart is on the corner of the cart icon, on desktop and phones, and is also for screen readers.
- There is no search bar, because the server has no product search. The shop name in Rubik is the logo (owner, 2026-12-27). "Produk" goes to the products of the home page.
- **Approved**: the cart count is a green circle with a white number. On the green pill of the active page, it is a white circle with a green number (owner, 2026-12-29).

### Footer

Night Leaf (#17231A) with white text, in three columns: shop name with the full address, the opening hours and "Lihat di peta", then the links, then the logos in one row, without visible names. Screen readers get the name from the `alt` text. On phones it is one column, with space at the bottom for the floating pill. The product page, the cart, the checkout, the payment result, the order details and the pages below `/akun` have no pill there, so the space is 32px. On a short page, the footer is at the bottom of the screen.

### Inputs

White, 48px high, with the border "Field Edge" and 12px corners. The text is 16px at all widths. The label is always visible above the field. The selected field has a 2px green ring. An error is red text below the field that says how to correct it, and the edge and the label of the field are red too. A message about the complete form is in a light red box above the fields. In the long address form, it is directly above "Simpan", because the buyer does not see the top of the form there (2026-12-31).

Quick choices for a field, such as "Rumah", are buttons of 44px below it. The chosen one is light green with a green edge.

## Motion

- Color changes take 150ms. Dialogs and menus take 200ms and leave faster than they arrive.
- The highlighted moment is a successful order, where the check mark grows into place on the payment result (owner, 2027-01-01). After "Tambah ke keranjang", the number at the cart grows into place in 250ms.
- **"Pilih ukuran"** on phones scrolls to the sizes. They fade to 40% and back once in 400ms, so that the buyer sees where to choose. With reduced motion, the page jumps there, and the fade stays.
- With the first choice of a size, the line with the price per kg fades in, and everything below it glides down by 28px in 200ms (owner, 2027-01-02). It animates the margin of the line, so that the complete page moves together. With reduced motion, only the fade stays.
- Items of the navigation become slightly smaller when pressed (scale 0.97). With a pointer on them, they get a light green background. The name of a product becomes green when the pointer is on its card.
- Products and reviews fade in for 200ms when their data arrives.
- When a filter loads, the old orders stay at half strength, so that the page does not jump.
- The line between the steps of an order grows from the left in 300ms, then the mark of the current step grows into place. After "Salin", the icon is a check mark for 1.2 seconds (owner, 2027-01-02).
- In the review form, the chosen stars fill one after the other from the left, 30ms apart and 200ms each. After removing a photo, the next ones slide into its place in 200ms.
- The invoice comes out from the top like paper from a printer, in 500ms with the curve of the drawer. Then "Lunas" is stamped on it in 200ms: it fades in and becomes smaller from scale 1.2. Nothing else on the page moves (owner, 2027-01-02).
- "Pilih beras" and "Produk" scroll smoothly to the products. A new page starts at the top without this movement.
- The form card fades in and grows from scale 0.98 in 250ms when the page opens. It plays again between the sign-in and sign-up pages, because their cards have a different size. Error messages fade in for 200ms. The icon of the eye button grows into place in 150ms.
- Movement uses the curve `--ease-out-quint` of HeroUI. Animate only opacity, colors and scale. Drawers also slide, because they follow the finger, the pin lifts while the map is dragged, the invoice comes out like paper, and the photo moves from a product card to the product page. After removing a rice from the cart, the rows below it slide up in 200ms (owner, 2026-12-29). After "Urungkan", the rice fades in and grows from scale 0.98 in 250ms, like the form card (owner, 2026-12-30).
- **From a card to its page:** the photo of the pressed card moves and grows into the photo of the product page in 300ms, with the curve of the drawer. It uses `<ViewTransition>` of React. Going back has no movement. The profile picture moves in the same way from `/akun` to the profile page (owner, 2026-12-30).
- Everything that the buyer can press becomes slightly smaller: 0.97, large cards 0.98, single icons 0.9. Phones show no other reaction to a touch, except the rows of the account page and the checkout, which only change their color. This includes the photo and the name in the cart, and plus and minus.
- While a page loads after a press in the navigation, the pressed item has the light green background.
- The pop-up and the photo viewer open in the same way: they fade in and grow from scale 0.98 in 200ms.
- The scrollbar is a slim rounded bar in Field Edge on the page background. It becomes Rice Leaf Green when the pointer is on it. Firefox shows the same colors in its own shape.
- No effects that start from scrolling, no automatic carousels and no animated numbers.
- With `prefers-reduced-motion`, use only changes of opacity and color, and jump to the products directly.

## Do's and Don'ts

### Do:

- **Do** show the delivery area of 10 km and the shipping fee before the checkout.
- **Do** use the HeroUI variables instead of color codes in components.
- **Do** design the loading, empty, error and "no stock" states together with each page.
- **Do** keep touch targets at 44px or more, with a visible green focus ring.

### Don't:

- **Don't** add promotion bars, countdowns, discount badges or popups on arrival. The only countdown is the real payment deadline, on the payment result and in the order details (owner, 2026-12-31).
- **Don't** repeat the row of three cards with icons. The owner wants it once, for "Kenapa Harus Toko Beras AD?".
- **Don't** put small labels above titles, such as the old "KUALITAS PREMIUM".
- **Don't** use glass outside the navigation, and don't use gradients or colored blur as decoration.
- **Don't** say that the rice has a stable glycemic index.
