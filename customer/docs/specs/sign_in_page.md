# Sign-in page

- **Date**: 2026-12-27
- **Status**: approved by the owner and built on 2026-12-27. The owner still has to check the built page
- **Built page**: [phone](../design/sign_in/phone.jpg), [desktop](../design/sign_in/desktop.jpg)
- **URL**: `/masuk`, public. `/masuk?lanjut=<path>` opens that path after signing in
- **Look**: [DESIGN.md](../DESIGN.md)

## Goal

A buyer signs in with phone number and password, and continues where they were.

### Not in this page

- Sign-up. It has its own [page](sign_up_page.md).
- Sign-out. It comes with the account page.
- "Lupa kata sandi". The server has no password reset, so a link would go nowhere.
- "Ingat saya". The server decides how long a session lasts: 6 hours.

## Text

Written with the copywriting skill, and approved by the owner on 2026-12-27.

| Part | Text |
| --- | --- |
| Browser tab | Masuk - Toko Beras AD |
| Shop name | Toko Beras AD |
| Title | Masuk ke akun Anda |
| Field 1 | Nomor handphone. Fixed "+62" at the start, placeholder "Contoh: 8123456789" |
| Field 2 | Kata sandi |
| Eye button, only for screen readers | Tampilkan kata sandi, Sembunyikan kata sandi |
| Button | Masuk |
| Below the button | Belum punya akun? Daftar |
| Message after signing in | Halo, Budi Santoso |

## Layout

The page has no navigation, no footer and no "back" link (owner, 2026-12-27). It uses the same colors, fonts, corners, card, button and illustration style as the home page. The frame is `auth.layout.tsx`, which the sign-up page uses too.

| Part | Below 1024px | From 1024px |
| --- | --- | --- |
| Background | The same scene as on desktop. Below 640px: [rice_field_phone.svg](../../public/images/rice_field_phone.svg), with a larger mountain and rice plant for a narrow screen | [rice_field.svg](../../public/images/rice_field.svg), from 640px: one mountain, two green fields and one golden rice plant below a warm cream sky |
| Form | White card in the center of the page, at most 440px wide, 16px from the edges | White card in the center of the page, 440px wide |
| Shop name | At the top of the card | At the top of the card |

- The picture is as wide as the window and stands on the bottom edge. The sky color `#FBF4DC` is the background of the page and continues above the picture. It is a CSS background, so each screen downloads only its own file and screen readers do not read it. The sign-up page uses both pictures too.
- **Restraint** (owner, 2026-12-27): "Masuk" is the darkest shape on the page. The picture has few large shapes and nothing behind the card that needs attention. The banner photo and a picture with a house, trees and many plants were too busy.
- **Color** (owner, 2026-12-27): clear and natural colors, not muted. Sky `#FBF4DC`, mountain `#C3E3AC`, fields `#93CC70` and `#63AE46`, leaves `#4F9A38`, stems `#3C6F2D`, rice `#EFA91F` and `#F4BF45`. The owner chose the cream sky instead of a light blue one. A version with only pale greens looked washed out. These colors are only for the picture, not for buttons, text or status.
- The card has 16px corners and, at all widths, a larger soft shadow: `0 12px 40px rgb(20 60 20 / 0.16)`. The space inside is 20px, and 40px from 1024px. From 1024px, there is also more space between the parts: 32px below the shop name and above the button, 24px between the fields.
- The title uses the size of a section title: 22px, and 26px from 1024px.
- The fields and the button are 48px high and as wide as the card. The text in the fields is 16px at all widths, because an iPhone zooms into smaller fields.
- The complete form is visible without scrolling at 375 x 667px and larger. In a lower window, the page scrolls and no part of the card is cut off.

## Phone number

The server accepts only `+62…`. Buyers write their number in different ways, so the page changes it before it sends it:

| Buyer types | Page sends |
| --- | --- |
| `8123456789` | `+628123456789` |
| `08123456789` | `+628123456789` |
| `628123456789`, `+62 812-3456-789` | `+628123456789` |

It removes spaces and dashes, then `+62` or `62` and a `0` at the start. The old page did not do this: `0812…` became `+620812…`, which passed the check, and the buyer always got the message about a wrong password.

## Behavior

- **"Masuk"** checks the fields and sends `POST /sign-in`. The button shows a spinner and cannot be pressed a second time, because the server allows only 10 attempts.
- **After signing in**, the page clears the cached data, shows "Halo, …", and opens the path in `lanjut`, or the home page. The message is necessary on phones: there, "Masuk" and "Akun" have the same icon.
- **`lanjut`** is used only if it is a path of this app. Another website, such as `//example.com` or `/\example.com`, opens the home page instead. Otherwise a link to our sign-in page could send buyers to a false shop.
- **"Tambah" on the home page** opens `/masuk?lanjut=/%23produk` instead of `/masuk?lanjut=/`. The buyer then comes back to the products and not to the top of the page. The product is not added automatically.
- **The shop name** in the card opens the home page, on phone and desktop (owner, 2026-12-27). The area to press is 44px high.
- **Going back after signing in** never opens this page again, because the next page takes its place in the browser history (owner, 2026-12-30). If the buyer came from "Tambah", "Tambah ke keranjang" or "Masuk", the first press on back shows the same page once more.
- **Going back without signing in** opens the page where the buyer was.
- **"Daftar"** keeps `lanjut`, so that the buyer can continue after signing up. It takes the place of this page in the browser history, so back from "Daftar" opens the page before "Masuk".
- **A buyer who is already signed in** goes directly to `lanjut` or the home page.
- **An admin account** cannot be used here. The page signs the account out again and shows a message.
- **The eye button** shows or hides the password. It does not send the form.
- **No field is selected automatically**, because this opens the keyboard on phones and hides a part of the page.
- **Password managers** can fill both fields, with `autocomplete` `username` and `current-password`. The phone number field opens the number keyboard.

## States

| State | What the buyer sees |
| --- | --- |
| Phone number is empty | "Isi nomor handphone Anda" below the field |
| Phone number is not valid | "Nomor handphone tidak valid, contoh: 8123456789" below the field |
| Password is empty | "Isi kata sandi Anda" below the field |
| Password is too short | "Kata sandi minimal 5 karakter" below the field |
| Sending | Spinner in the button, which keeps its size |
| Wrong number or password (401) | "Nomor handphone atau kata sandi salah" |
| Admin account | "Akun ini bukan akun pembeli" |
| Too many attempts (429) | "Terlalu banyak percobaan, coba lagi dalam 15 menit" |
| No connection, or another error | "Anda belum bisa masuk, coba lagi" |

- The last four messages are in a red message box above the fields, not in a toast, so that they stay until the next attempt. Screen readers read them immediately.
- After an error, the phone number and the password stay in the fields. If a field is wrong, the first wrong field is selected.
- The message for a wrong number and a wrong password is the same, as on the server, so that nobody can find out which numbers have an account.
- 15 minutes is the longest possible wait. The server does not tell the page the exact time.

## Data

| Request | Use |
| --- | --- |
| `GET /me` | Finds out if the buyer is already signed in |
| `POST /sign-in` | `{ phoneNumber, password }`. The reply has `name` and `role`. The server sets the cookie |
| `POST /sign-out` | Only after an admin account signed in |

The server counts sign-in and sign-up together: 10 requests for each internet connection in 15 minutes, also successful ones.

## What this page builds

- `pages/sign_in/sign_in.page.tsx`, and its route in the new `shared/layouts/auth.layout.tsx`.
- `next_path.utils.ts`, which checks `lanjut`. The sign-up page needs it too.
- `api/auth/auth.schema.ts` with the Zod schema, and two requests in `auth.api.ts`.
- The look of input fields and error messages in `app.css`, for all later forms.
- In [DESIGN.md](../DESIGN.md), the new illustration with its colors, and the stronger card shadow.
- The new `lanjut` for "Tambah" in `home.page.tsx`, and in its specification.
- The package `zod`, which is already in the approved stack.
- In [AGENTS.md](../AGENTS.md), the proposed rule for form errors becomes a **Rule**: the action returns them with `data({ errors }, { status: 400 })`.

## Acceptance

- Checked at 375px, 768px and 1440px, with the keyboard only, and with a low window, as when the keyboard of a phone is open.
- All states above are seen, not only written.
- Each row of the phone number table signs in to the same account.
- `lanjut` with `/#produk`, an empty value, `//example.com`, `/\example.com` and `https://example.com`.
- After signing in, the navigation of the home page shows "Akun" and the number of packages in the cart.
- Text and field borders have enough contrast: 4.5:1 for text and 3:1 for borders and icons.
- The tests use the demo server, not the real database.
- `typecheck` and `build` pass.
- The owner gets pictures of phone and desktop.
