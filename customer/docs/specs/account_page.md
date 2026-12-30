# Account page

- **Date**: 2026-12-30
- **Status**: approved by the owner and built on 2026-12-30. The owner still has to check the built page
- **Built page**: [phone](../design/account/phone.jpg), [desktop](../design/account/desktop.jpg)
- **URL**: `/akun`, only for signed-in buyers
- **Look**: [DESIGN.md](../DESIGN.md)

## Goal

A buyer sees which account is in use, finds the profile and the delivery addresses, and can sign out.

This is the first of three phases of the account area. Each phase has its own specification, approval and commit. The checkout comes after the third, because each order needs a saved address.

| Phase | Page | URL |
| --- | --- | --- |
| 1 | Account, this file | `/akun` |
| 2 | Profile and password | `/akun/profil` |
| 3 | Delivery addresses, with the form and the map | `/akun/alamat`, `/akun/alamat/tambah`, `/akun/alamat/<id>` |

### Not in this page

- **Orders.** They have their own page in the navigation.
- **Deleting the account.** The server cannot do it.
- **Editing.** This page only shows the account. The picture is not a button.

## Decisions of the owner (2026-12-30)

| Subject | Decision |
| --- | --- |
| Content | Picture, name and phone number, two links and "Keluar". Nothing else |
| Picture | At the left, with the name and the phone number beside it, on phones and desktop |
| Desktop | The same page in one narrow column in the center, without a side menu |
| Signing out | Without a confirmation, then the home page with a message |
| Navigation on phones | The floating pill stays on this page. The pages of phase 2 and 3 have the top bar of the cart |

The picture alone would not be sufficient: buyers without their own picture all see the same one. The phone number is what the buyer signs in with.

## Text

| Part | Text |
| --- | --- |
| Browser tab | Akun - Toko Beras AD |
| Title | The name of the buyer |
| Below the name | +62 812-3456-7890 |
| Breadcrumb, desktop | Beranda, then Akun |
| First link | Ubah profil. Nama, foto, kontak, dan kata sandi |
| Second link | Alamat pengiriman. Tempat kami mengantar beras Anda |
| Button | Keluar |
| Message after signing out | Anda sudah keluar |
| Signing out fails | Anda belum keluar, coba lagi |

## Layout

1. **Picture**, round, at the left. The name and the phone number are beside it. Picture, cards and breadcrumb share one left edge.
2. **One white card with the two links**, with a line between them. Each one has an icon, a title, a line of small text and a chevron. The complete row opens the page.
3. **"Keluar"** in its own white card, without a chevron, so that nobody presses it by accident.
4. **Footer** of the shop. Below 1024px, it starts below the first screen, so that the floating pill is not on a dark background.

Below 1024px, the shop name is at the top and scrolls away, as on the home page. From 1024px, the breadcrumb is above the picture. The column is at most 560px wide.

### Space

| Between or size | Phone | Desktop |
| --- | --- | --- |
| Picture | 72px | 88px |
| Name | 22px | 32px |
| Shop name or breadcrumb and the picture | 16px | 24px |
| Picture and name | 16px | 24px |
| Name and phone number | 4px | 4px |
| Picture and the card | 24px | 32px |
| The two cards | 16px | 16px |
| Row with a link, height | 80px | 80px |
| "Keluar", height | 60px | 60px |
| Inside a card, left and right | 16px | 24px |

## Behavior

- **Without a session**, `/akun` opens `/masuk?lanjut=/akun`. The buyer comes back here after signing in.
- **"Ubah profil"** opens `/akun/profil`, and **"Alamat pengiriman"** opens `/akun/alamat`. Both show the 404 page until their phase is built.
- **"Keluar"** ends the session on the server. The app then forgets the data of the buyer, so the picture and the number at the cart disappear from the navigation. The cart itself stays on the server for the next time.
- **Back after signing out** does not return to `/akun`. The home page takes its place in the history.
- **Motion**: the links and "Keluar" get a light green background when pressed or with a pointer on them. A link keeps it until the next page opens. Only "Keluar" also becomes slightly smaller (scale 0.98), because it is its own card. Nothing moves when the page opens (owner, 2026-12-30).

## States

| State | What the buyer sees |
| --- | --- |
| Page loads | The old page stays until the data arrives. With a direct link, the loading screen of the app |
| No picture, or it does not load | The icon `UserRound` on a light circle |
| Very long name | At most two lines, then "…" |
| The account data fails | The icon and the title "Akun", without a phone number. The links and "Keluar" still work |
| Signing out | A spinner takes the place of the icon, and the button ignores more presses |
| Signing out fails | The buyer stays here, with the message from the table above |
| The session ended | The sign-in page, then back here. This also happens after "Keluar", because the buyer is already signed out |

## Data

| Request | Use |
| --- | --- |
| `GET /customers/user` | `name`, `phoneNumber` such as `+6281234567890`, `avatar.imageURL`. The navigation already loads it |
| `POST /sign-out` | "Keluar" |

No change of the server is necessary.

## What this page builds

- `pages/account/`: the page.
- The user type gets the name and the phone number.
- In [DESIGN.md](../DESIGN.md): the row with a link, and the narrow column.

## Decisions for the next phases

The owner made these decisions on 2026-12-30. They move to the specification of each phase.

### Phase 2: profile and password

- **From the account page:** the picture moves and grows from its place on `/akun` to its place on the profile page, like the photo of a product. Going back has no movement, and with reduced motion the picture does not move.
- One form with photo, name, phone number and email, and one button "Simpan". The password has its own form below it.
- After choosing a photo, a window opens with a round frame. The buyer moves the photo and zooms with two fingers or a slider, then presses "Pakai foto". The app sends a picture of 512 x 512 px. It uses `react-easy-crop`, because HeroUI has no part for this. Removing a photo is not possible, because the server cannot do it.
- The server asks for the current password when the password, the phone number or the email changes. Without this, someone with an unlocked phone could take the account. The field appears in the profile form only when the phone number or the email changes.
- The password gets its own request on the server, separate from the profile. The admin app will use it too. After 10 attempts in 15 minutes, the server blocks more.
- After a new password, the buyer stays signed in and sees "Kata sandi berhasil diubah". An error about the current password is below its field.

### Phase 3: delivery addresses

- **On `/akun`:** the small text below "Alamat pengiriman" shows the default address, such as "Rumah, Jalan Mrica 3", or "Belum ada alamat". It takes the place of "Tempat kami mengantar beras Anda". If the addresses do not load, the old text stays.
- **List:** one card for each address, with the label, the mark "Utama" on the default one, recipient, phone number, full address and notes. The actions are "Ubah", "Hapus" and "Jadikan utama". No small maps.
- **"Hapus"** asks for a confirmation. If the address is "Utama", the confirmation says that the newest remaining address takes its place.
- **10 addresses:** "Tambah alamat" is inactive, with the reason below it. **No addresses:** one sentence and "Tambah alamat".
- **Form:** a full page, with a small map that does not move. Recipient and phone number come from the account and can be changed. The label has the choices "Rumah", "Kos" and "Kantor", or the buyer types another one. The phone number has the fixed "+62", as on the sign-in page. There is no warning when the buyer leaves without saving.
- **Large map:** it opens after a press on the small one, full screen on phones and in a pop-up on desktop. The pin stays in the center and the buyer moves the map. A circle shows the area of 10 km. "Gunakan lokasi saya" goes to the position of the buyer, and "Pilih lokasi ini" returns to the form.
- **Start of the map:** for a new address, it opens at the position of the buyer, so the browser asks for permission at that moment. If the position is not found, it opens at the store with "Lokasi Anda tidak ditemukan, geser peta ke rumah Anda", and "Pilih lokasi ini" is inactive until the buyer moves the map. For a saved address, it opens at the saved position and does not ask.
- **Outside the area:** "Lokasi ini 12,4 km dari toko, kami mengantar sampai 10 km", and the button is inactive.
- **After saving:** back to the list with "Alamat disimpan", or back to the checkout if the buyer came from there.
- **Map pictures** come from OpenStreetMap, with its credit always visible on the map. There is no address search and no automatic text, because that would send the address of the buyer to another company. The pictures are free without a guarantee, so a real shop needs a paid service.
- Browsers give the position only on `localhost` or with HTTPS.

## Acceptance

- Checked at 320px, 375px, 768px, 1024px and 1440px, with the keyboard only, and with reduced motion.
- All states above are seen, not only written.
- After "Keluar": the navigation shows "Masuk", `/akun` asks to sign in, and back does not return to `/akun`. Another buyer who signs in sees only their own data.
- Two fast presses on "Keluar" send one request.
- The home, product, cart, sign-in and sign-up pages still work.
- The tests use replies that are made in the browser, not the real database.
- `typecheck` and `build` pass.
- The owner gets pictures of phone and desktop.
