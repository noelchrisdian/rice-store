# Sign-up page

- **Date**: 2026-12-27
- **Status**: approved by the owner and built on 2026-12-27. The owner still has to check the built page
- **Built page**: [phone](../design/sign_up/phone.jpg), [desktop](../design/sign_up/desktop.jpg)
- **URL**: `/daftar`, public. `/daftar?lanjut=<path>` opens that path after signing up
- **Look**: [DESIGN.md](../DESIGN.md) and the [sign-in page](sign_in_page.md)

## Goal

A new buyer makes an account and continues where they were, already signed in.

### Not in this page

- **Address.** The old page asked for it, but the server now rejects it here. An address needs a position on a map, so the buyer adds it at the first checkout.
- **Profile picture.** It is optional on the server. The buyer can add it on the profile page. Until then, they have the default picture of the server.
- **Consent to the terms.** The pages for the terms and privacy do not exist yet. Add the sentence and the links when they exist.

## Text

Written with the copywriting skill.

| Part | Text |
| --- | --- |
| Browser tab | Daftar - Toko Beras AD |
| Shop name | Toko Beras AD |
| Title | Buat akun baru |
| Field 1 | Nama lengkap |
| Field 2 | Nomor handphone. Fixed "+62" at the start, placeholder "Contoh: 8123456789" |
| Field 3 | Email |
| Field 4 | Kata sandi. Placeholder "Minimal 5 karakter" |
| Field 5 | Ulangi kata sandi |
| Eye buttons, only for screen readers | Tampilkan kata sandi, Sembunyikan kata sandi |
| Button | Daftar |
| Below the button | Sudah punya akun? Masuk |
| Message after signing up | Akun berhasil dibuat |

## Layout

The page uses the frame of the sign-in page: same background picture, card, shop name, fields and button. Only these parts are different:

| Part | Below 1024px | From 1024px |
| --- | --- | --- |
| Card | At most 440px wide, as on the sign-in page | 640px wide |
| Fields | One column | Name in the first row, then phone number and email, then the two passwords |

- With one column on desktop, the card is 810px high and most laptops must scroll. With two columns it is 606px high.
- On phones the card is 710px high, so small phones scroll. It covers a part of the rice plant.

## Behavior

- **"Daftar"** checks the fields, sends `POST /sign-up`, and then signs the buyer in with `POST /sign-in` (owner, 2026-12-27). The button shows a spinner and cannot be pressed a second time.
- **After signing up**, the page clears the cached data, shows "Akun berhasil dibuat", and opens the path in `lanjut`, or the home page. The rules for `lanjut` are the same as on the sign-in page.
- **If only the sign-in fails**, the account exists already. The page opens `/masuk` with the same `lanjut` and shows "Akun berhasil dibuat, silakan masuk".
- **The password is typed two times**, because the server has no password reset. A buyer with a typing mistake could not get into the account again, and could not use the same phone number or email for a new one.
- **Each password field has an eye button** that shows or hides only that field (owner, 2026-12-27).
- **The phone number** is changed in the same way as on the sign-in page, so `0812…` works. Spaces around the name and the email are removed.
- **"Masuk"** keeps `lanjut`, and takes the place of this page in the browser history.
- **Going back after signing up** never opens this page or "Masuk" again, as on the sign-in page (owner, 2026-12-30).
- **A buyer who is already signed in** goes directly to `lanjut` or the home page.
- **Password managers** save the phone number as the user name, because the buyer signs in with it. The `autocomplete` values are `name`, `username`, `email` and two times `new-password`.
- **No field is selected automatically**, as on the sign-in page.

## States

| State | What the buyer sees |
| --- | --- |
| Name is empty | "Isi nama Anda" below the field |
| Name is too long | "Nama maksimal 255 karakter" below the field |
| Phone number is empty or not valid | The same messages as on the sign-in page |
| Phone number has an account | "Nomor handphone sudah terdaftar" below the field |
| Email is empty | "Isi email Anda" below the field |
| Email is not valid | "Email tidak valid, contoh: budi@email.com" below the field |
| Email has an account | "Email sudah terdaftar" below the field |
| Password is empty or too short | The same messages as on the sign-in page |
| Second password is empty | "Ulangi kata sandi Anda" below the field |
| Passwords are different | "Kata sandi tidak sama" below the second password |
| Sending | Spinner in the button, which keeps its size |
| Too many attempts (429) | "Terlalu banyak percobaan, coba lagi dalam 15 menit" |
| No connection, or another error | "Akun belum bisa dibuat, coba lagi" |

- The last two messages are in the red message box above the fields, as on the sign-in page.
- After an error, all fields keep their text, and the first wrong field is selected.
- If the phone number and the email both have an account, the server reports only one of them.

## Data

| Request | Use |
| --- | --- |
| `GET /me` | Finds out if the buyer is already signed in |
| `POST /sign-up` | `{ name, phoneNumber, email, password, confirmPassword }` as JSON. The server does not start a session. Duplicates give a 400 with `PHONE NUMBER EXISTED` or `EMAIL EXISTED` |
| `POST /sign-in` | `{ phoneNumber, password }`. The server sets the cookie |

A successful sign-up uses 2 of the 10 requests that the server allows for each internet connection in 15 minutes.

## Change on the server

The server rejected names with less than 5 characters, so buyers named "Budi", "Siti" or "Adi" could not sign up. The minimum in `server/src/api/users/user.schema.ts` is now 1 character (owner, 2026-12-27). The profile form uses the same rule.

## What this page builds

- `pages/sign_up/sign_up.page.tsx`, and its route in `shared/layouts/auth.layout.tsx`, which gets the wider card.
- `SignUpSchema` in `auth.schema.ts`, with the same phone number and password rules as the sign-in, and `SignUp` in `auth.api.ts`.
- In `shared/components/`, the parts that both pages use: `auth_form.tsx`, `form_field.tsx` and `password_field.tsx`. The form sends only one request, also when the buyer presses the button two times very fast.
- No new package.
- In the [sign-in specification](sign_in_page.md), "Daftar" does not show the 404 page any more.

## Acceptance

- Checked at 375px, 768px, 1024px and 1440px, with the keyboard only, and with a low window.
- All states above are seen, not only written.
- `0812…`, `812…` and `+62 812-…` make an account that can sign in with each of the other forms.
- "Tambah" on the home page, then "Daftar", then signing up: the buyer comes back to the products and is signed in.
- If the sign-in after the sign-up fails, the buyer comes to `/masuk`.
- The tests use the demo server, not the real database.
- `typecheck` and `build` pass.
- The owner gets pictures of phone and desktop.
