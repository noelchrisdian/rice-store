# Address pages

- **Date**: 2026-12-31
- **Status**: approved by the owner on 2026-12-31, built on 2026-12-31
- **Pictures**: [phone](../design/address/phone.jpg), [desktop](../design/address/desktop.jpg)
- **URL**: `/akun/alamat` (list), `/akun/alamat/tambah` and `/akun/alamat/<id>` (form), only for signed-in buyers
- **Look**: [DESIGN.md](../DESIGN.md), and the form of the [profile page](profile_page.md)

## Goal

A buyer saves the places where we deliver their rice, each with an exact position on a map, and chooses the main one.

This is phase 3 of the [account area](account_page.md). The checkout comes next, because each order needs a saved address. The server is ready since 2026-12-23, see [address_feature.md](../../../server/docs/specs/address_feature.md). It needs no change.

### Not in these pages

- **Address search, and text that comes from the map.** Both would send the address of the buyer to another company.
- **Choosing the address of an order.** That is part of the checkout.
- **Shipping fee.** It comes on the checkout page.
- **Marking an address that is outside the area.** This can only happen after the shop moves or the area becomes smaller. The checkout must handle it.

## Decisions of the owner (2026-12-30)

| Subject | Decision |
| --- | --- |
| List | One card for each address, without a small map |
| Actions | "Ubah", "Hapus" and "Jadikan utama" |
| Deleting | A question first. For the main address, it says which one takes its place |
| Limit | 10 addresses |
| Form | A full page. It has a small map that does not move |
| Large map | Full screen on phones, a pop-up on desktop. The pin stays in the center, and the buyer moves the map |
| Start of the map | New address: the position of the buyer, so the browser asks for permission. Saved address: the saved position, without asking |
| Area | A circle of 10 km around the shop. Outside it, the button is inactive |
| Fields filled in already | Recipient and phone number of the account. They can be changed |
| Label | Quick choices "Rumah", "Kos" and "Kantor", or the buyer types another one |
| Leaving without saving | No warning |
| Map service | Only the map pictures of OpenStreetMap |
| Card in the list | Pencil and trash icon at the top right, as in the cart, on phones and desktop (2026-12-31) |
| Order of the form | Map first (2026-12-31) |

## Text

### List

| Part | Text |
| --- | --- |
| Browser tab | Alamat pengiriman - Toko Beras AD |
| Title | Alamat pengiriman |
| Breadcrumb, desktop | Beranda, Akun, Alamat pengiriman |
| Mark of the main address | Utama |
| Notes | Catatan: Pagar hijau, di sebelah warung |
| Actions | Jadikan utama. For screen readers, the icons are "Ubah Rumah" and "Hapus Rumah", with the label of the address |
| Main button | Tambah alamat |
| No addresses | Belum ada alamat. Tambahkan alamat agar beras bisa kami antar. |
| 10 addresses | Maksimal 10 alamat, hapus salah satu untuk menambah yang baru |
| Messages | Alamat disimpan. Alamat dihapus. Alamat utama diganti |

**Question before deleting:** title "Hapus alamat ini?", then the label and the full address. For the main address, if another one remains: "Setelah itu, Kos menjadi alamat utama." Buttons "Batal" and "Hapus".

### Form

| Part | Text |
| --- | --- |
| Browser tab | Tambah alamat, or Ubah alamat, then - Toko Beras AD |
| Title | Tambah alamat, or Ubah alamat |
| Breadcrumb, desktop | Beranda, Akun, Alamat pengiriman, then the title |
| Map without a position | Lokasi di peta, with "Pilih lokasi di peta" in the frame |
| Map with a position | Lokasi di peta, with "Ubah lokasi" below the picture |
| Alamat lengkap | Placeholder "Nama jalan, nomor rumah, RT/RW, kelurahan" |
| Catatan untuk kurir (opsional) | Placeholder "Contoh: pagar hijau" |
| Label alamat | Placeholder "Contoh: Rumah Ibu". Choices Rumah, Kos, Kantor |
| Nama penerima | Name of the account |
| Nomor handphone | Number of the account, with the fixed "+62" |
| Button | Simpan |

### Large map

Title "Pilih lokasi", close button "Tutup", zoom buttons "Perbesar peta" and "Perkecil peta" (only for screen readers), "Gunakan lokasi saya" and "Pilih lokasi ini". One text is above the button:

| Situation | Text | Button |
| --- | --- | --- |
| Position is good | Geser peta sampai pin berada di alamat Anda, and "3,1 km dari toko" | Active |
| The browser looks for the position | Mencari lokasi Anda | Inactive |
| Position not found, or no permission | Lokasi Anda tidak ditemukan, geser peta ke alamat Anda | Inactive |
| Outside the area | Lokasi ini 11,5 km dari toko, kami mengantar sampai 10 km | Inactive |
| Zoomed out too far | Perbesar peta sampai jalan di alamat Anda terlihat | Inactive |

The texts say "alamat Anda" and not "rumah Anda", because the address can also be a "Kos" or a "Kantor".

## Layout

**List:** the cards, main address first and then the newest, with "Tambah alamat" below them. A card has the label with the mark "Utama", and a pencil and a trash icon in gray at the right of it. Below are the recipient, the phone number, the full address and the notes, and at the end "Jadikan utama" as a green word. The main address does not have "Jadikan utama".

**Form:** one white card with one column: map, full address, notes, label, recipient, phone number, "Simpan". The map is first, so that a buyer outside the area knows it before they type an address.

**Large map:** a bar with the title and the cross, the map, then the text and the button. "Gunakan lokasi saya" is at the lower left on the map, and the zoom buttons are at the lower right. The credit "© OpenStreetMap" is always visible in the corner.

Below 1024px, the pages have the top bar with a back arrow and the title, without the floating pill. From 1024px, the breadcrumb and the title are above the content. The column is at most 560px wide.

### Space

| Between or size | Phone | Desktop |
| --- | --- | --- |
| Top bar and the first card | 16px | |
| Breadcrumb and title, title and first card | | 16px, 24px |
| Inside a card | 16px | 24px |
| Between cards | 12px | 12px |
| Last card and "Tambah alamat" | 16px | 24px |
| Icons, and "Jadikan utama" | 44px high | 44px high |
| Between fields | 20px | 20px |
| Last field and "Simpan" | 24px | 24px |
| Fields and buttons, height | 48px | 48px |
| "Alamat lengkap", height | 76px, two lines | 76px |
| Small map, height | 144px and a row of 48px | 180px and a row of 48px |
| Frame without a position, height | 128px | 128px |
| Large map | Full screen | Pop-up of 640px, map 440px high |

## Behavior

### List

- **"Jadikan utama"** saves immediately. The card then goes to the first place, and the others make room in 200ms, like the rows of the cart. With reduced motion, they jump.
- **"Hapus"** opens the question. Its button is red, as an exception to the green button of other pop-ups. The card disappears only after the server has deleted the address.
- **"Tambah alamat"** is gray and inactive with 10 addresses. The list loads the code of the form in advance, so that the form opens immediately.

### Form

- **The label choices** put their word into the field. The choice with the same word as the field is light green.
- **"Simpan"** on a saved address is gray until something is different. On a new address, it is always active.
- **After saving**, the buyer goes back to the page they came from: the list, or later the checkout. If the form was opened directly, they go to the list. The form is then not in the history two times.
- **The first address** becomes the main one automatically.
- **Removing the notes** of a saved address works: the app sends an empty text.

### Large map

- **It opens** after a press on the small map or on "Pilih lokasi di peta".
- **New address:** the browser asks for the position. If the buyer already chose a position in this form, the map opens there and does not ask again.
- **While the browser looks**, the map shows the shop and the complete circle, and a spinner takes the place of the icon in "Gunakan lokasi saya". After 10 seconds without a result, the position counts as not found. If the buyer moves the map in the meantime, a late result does not move it back.
- **Inexact position:** computers often know only the town. The map then opens zoomed out, so that the inexact place is visible.
- **Zoomed out too far:** below zoom level 16, where single buildings are not visible, "Pilih lokasi ini" is inactive. A small error of the finger would be more than 100 m there.
- **Zooming** keeps the pin at its place, with two fingers, the mouse wheel or the buttons. A double press moves the pin there and zooms in.
- **Without dragging:** a press on the map moves the pin there, and the arrow keys move the map.
- **"Pilih lokasi ini"** closes the window, and the small map shows the position. It is not saved yet. If the map still glides after a swipe, the place below the pin at that moment counts.
- **Closing** with the cross, Escape or the back button of the phone keeps the old position.
- **The distance** is a straight line from the shop, calculated like on the server. Outside the area it is rounded up, so that 10,02 km never shows as "10,0 km".

### On `/akun`

The small text below "Alamat pengiriman" shows the main address, such as "Rumah, Jalan Kenanga 12, RT 03/RW 05", in one line that is cut with "…". Without addresses, it is "Belum ada alamat". If the addresses do not load, the present text "Tempat kami mengantar beras Anda" stays.

### Motion

- The large map opens like the crop window, and the question like the other pop-ups.
- The map moves directly with the finger. While the buyer drags it, the pin lifts by 8px in 150ms, and a small dot below it marks the exact place. The pin comes down when the map stops. The arrow keys and the zoom buttons do not lift it. With reduced motion, only the dot appears.
- The card that becomes the main address slides above the other cards.
- "Gunakan lokasi saya" and a press on the map move the map in 250ms. With reduced motion, it jumps.

## States

| State | What the buyer sees |
| --- | --- |
| Page loads | The old page stays until the data arrives, and the pressed row on `/akun` stays light green |
| The list does not load | "Terjadi kesalahan" and "Kembali ke beranda", as in the cart |
| The address in the URL does not exist, or belongs to another buyer | The page "Halaman tidak ditemukan" |
| The address was deleted on another device | The message "Alamat ini sudah dihapus", and the current list |
| No position chosen | "Pilih lokasi alamat ini di peta" below the frame |
| Position outside the area, reported by the server | "Lokasi ini di luar area antar 10 km" below the map |
| Full address empty, or shorter than 5 characters | "Isi alamat lengkap", "Alamat minimal 5 karakter" |
| Label or recipient empty | "Isi label alamat", "Isi nama penerima" |
| Phone number empty or not valid | The same messages as on the sign-in page |
| Text too long | The fields stop at the limits of the server: 50 characters for the label, 255 for the others |
| 10 addresses already, reported by the server | The red box "Maksimal 10 alamat, hapus salah satu untuk menambah yang baru" |
| Saving, deleting or changing the main address | Spinner in the button, which keeps its size. More presses do nothing |
| Saving fails | The red box "Alamat belum tersimpan, coba lagi" directly above "Simpan", because the top of the form is not visible there. All text stays |
| Deleting fails | The message "Alamat belum terhapus, coba lagi". The card stays |
| Changing the main address fails | The message "Alamat utama belum diganti, coba lagi" |
| Map pictures do not load | A light gray map with the pin. The rest still works |
| The session ended | The sign-in page, then back here. Text that is not saved is lost |

The first wrong field is selected after "Simpan".

## Data

| Request | Use |
| --- | --- |
| `GET /customers/addresses` | The list, the form of a saved address, and the text on `/akun`. Main address first, then newest |
| `POST /customers/addresses` | New address: `label`, `recipientName`, `phoneNumber`, `fullAddress`, `notes`, `latitude`, `longitude` |
| `PATCH /customers/addresses/:id` | The same fields |
| `PATCH /customers/addresses/:id/default` | "Jadikan utama" |
| `DELETE /customers/addresses/:id` | "Hapus" |
| `GET /customers/user` | Name and phone number for a new address |

### Map pictures

- They come from `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, only when the buyer sees a map. The list and `/akun` load none.
- The [usage rules](https://operations.osmfoundation.org/policies/tiles/) require the visible credit and the address of our site in each request. Browsers send it, as long as the shop does not set a strict `Referrer-Policy`.
- **Privacy:** OpenStreetMap does not get the name or the address of the buyer, but it can see which part of the map they look at, with their IP address. The page "Kebijakan privasi" must say this.
- The service is free without a guarantee. A real shop needs a paid service.
- Browsers give the position only on `localhost` or with HTTPS.

## What these pages build

- `api/address/`: the type, the checks of the fields and the five requests.
- `pages/addresses/` for the list with its question, and `pages/address_form/` for the form and the large map.
- Three packages: `leaflet` 1.9.4, `react-leaflet` 5.0.0 and, only for development, `@types/leaflet` 1.9.23. Leaflet was already chosen in [AGENTS.md](../AGENTS.md). It is loaded only with the form, so the other pages do not become slower.
- The breadcrumb gets a second page between "Beranda" and the current page. The navigation and the footer use the top bar here.
- `/akun` loads the addresses.
- In [DESIGN.md](../DESIGN.md): the address card, the map and the red button in a question.

## Acceptance

- Checked at 320px, 375px, 768px, 1024px and 1440px, with the keyboard only, with a low window, and with reduced motion.
- All states above are seen, not only written.
- 0, 1 and 10 addresses, the longest texts, and an address without notes.
- Position allowed, refused, too slow, inexact, and arriving after the buyer moved the map.
- Just inside and just outside 10 km, the page and the server agree.
- After saving a new address, back does not open the form again.
- Two fast presses on "Simpan" save one address.
- After "Keluar", another buyer sees only their own addresses.
- The tests use mocked replies and mocked map pictures, not the real database and not OpenStreetMap.
- `typecheck` and `build` pass.
- The owner gets pictures of phone and desktop, and checks the position on a real phone.
