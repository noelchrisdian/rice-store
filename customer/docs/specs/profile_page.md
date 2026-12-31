# Profile page

- **Date**: 2026-12-30
- **Status**: approved by the owner on 2026-12-30, built on 2026-12-31
- **Pictures**: [phone](../design/profile/phone.jpg), [desktop](../design/profile/desktop.jpg)
- **URL**: `/akun/profil`, only for signed-in buyers
- **Look**: [DESIGN.md](../DESIGN.md), and the form of the [sign-up page](sign_up_page.md)

## Goal

A buyer corrects their name, photo, phone number or email, and can choose a new password.

This is phase 2 of the [account area](account_page.md). Phase 3 is the delivery addresses.

### Not in this page

- **Removing the photo.** The server cannot do it. The buyer can only choose another one.
- **Forgotten password.** It needs a verification by email and comes after the rebuild. This page is only for buyers who know their password.
- **Ending the sessions on other devices** after a new password. This is in the next development plan of the server (S-16).
- **Verifying the new phone number or email.** The shop sends no SMS and no email.

## Decisions of the owner (2026-12-30)

| Subject | Decision |
| --- | --- |
| Forms | One form with photo, name, phone number and email, and one button "Simpan". The password has its own form below it |
| Password form | Closed behind the row "Ubah kata sandi", which opens it in place |
| After saving | The buyer stays on this page and sees a message |
| Current password | Necessary for a new password, a new phone number or a new email. Not for the name or the photo |
| New phone number | A pop-up repeats the number before it is saved, because a typing mistake locks the buyer out |
| Photo | The buyer moves and zooms it in a round frame. Full screen on phones, a pop-up on desktop |
| Wrong passwords | 10 in 15 minutes for each account, both forms together. Then the server blocks more |
| Navigation on phones | The top bar of the cart, without the floating pill. "Simpan" is at the end of the form, because the keyboard would push a fixed button over the fields |
| Leaving without saving | No warning |
| Place of the picture | At the left on the page, so that it stays at its place when the buyer comes from `/akun` |
| Password for a new phone number or email | In the pop-up. This changes the earlier decision that the field appears in the form |

## Text

| Part | Text |
| --- | --- |
| Browser tab | Ubah profil - Toko Beras AD |
| Title | Ubah profil |
| Breadcrumb, desktop | Beranda, then Akun, then Ubah profil |
| Button at the picture | Ubah foto |
| Fields | Nama lengkap. Nomor handphone, with the fixed "+62". Email |
| Button of the form | Simpan |
| Row of the password | Ubah kata sandi |
| Password fields | Kata sandi saat ini. Kata sandi baru, with the placeholder "Minimal 5 karakter". Ulangi kata sandi baru |
| Button of the password form | Simpan kata sandi |
| Messages after saving | Profil disimpan. Kata sandi berhasil diubah |

**Crop window:** title "Atur foto", slider "Perbesar foto" (only for screen readers), button "Pakai foto", close button "Tutup".

**Pop-up for a new phone number or email:**

| Part | Text |
| --- | --- |
| Title | Sudah benar? |
| If the number changes | Nomor handphone baru, +62 813-9876-5432, "Mulai sekarang, Anda masuk dengan nomor ini." |
| If the email changes | Email baru, budi.santoso@email.com |
| Field | Kata sandi saat ini |
| Buttons | Periksa lagi, Simpan |

## Layout

1. **Picture**, round, at the left, with "Ubah foto" beside it. On desktop, the title is above the button.
2. **White card with the form**: three fields in one column and "Simpan" over the full width.
3. **White card "Ubah kata sandi"**: one row with a lock and a chevron. When open, the three fields and "Simpan kata sandi" are below the row, in the same card.
4. **Footer** of the shop.

Below 1024px, the top bar has the back arrow and "Ubah profil". From 1024px, the breadcrumb is above the picture. The column is at most 560px wide.

### Space

| Between or size | Phone | Desktop |
| --- | --- | --- |
| Picture | 88px | 104px |
| Top bar or breadcrumb and the picture | 16px | 24px |
| Picture and "Ubah foto" | 16px | 24px |
| Picture and the form card | 24px | 32px |
| Inside a card | 16px | 24px |
| Between fields | 20px | 20px |
| Last field and the button | 24px | 24px |
| The two cards | 16px | 16px |
| Row "Ubah kata sandi", height | 60px | 60px |
| Fields and buttons, height | 48px | 48px |
| Pop-up for the number | Screen minus 16px at each side | 440px |
| Crop window | Full screen | 480px |

## Behavior

### Profile

- **"Simpan"** is gray and inactive until something is different from the saved profile. A phone number that is only written differently, such as with "0" or without dashes, is not a change.
- **Only the name or the photo changed:** "Simpan" saves immediately.
- **The phone number or the email changed:** the page first checks all fields, then the pop-up opens. It shows only what changed and asks for the current password. "Simpan" there saves everything, also the name and the photo. "Periksa lagi" closes it and changes nothing.
- **On phones, the pop-up opens without the keyboard**, so that the buyer can read the complete number first. On desktop, the password field is selected.
- **Closing the pop-up while it saves** does not stop the request. With a wrong password, the pop-up opens again with the error.
- **After saving**, the message appears, "Simpan" is inactive again, and the navigation has the new picture.
- **Text in the other form stays**, because the page does not reload.

### Photo

- **"Ubah foto"** opens the file window of the device. Phones offer the camera or the gallery there.
- **The crop window** opens with the photo filling the round frame. The buyer moves it with a finger, the mouse or the arrow keys, and zooms with two fingers, the mouse wheel or the slider, up to 3 times.
- **"Pakai foto"** closes the window and shows the result in the picture of the page. It is not saved yet: "Simpan" becomes active.
- **Closing the window** with the cross, Escape or the back button of the phone keeps the old picture.
- The app sends a JPEG of 512 x 512 px, so a photo of 10 MB from a phone uploads fast. Transparent parts become white.

### Password

- **The row** opens and closes the form. Closing it empties the fields.
- **After saving**, the form closes, and the buyer stays signed in.
- **Password managers** see the phone number as the user name, then `current-password` and two times `new-password`.

### Motion

- **From `/akun`**, the picture moves and grows to its place here in 300ms, like the photo of a product. Going back has no movement. With reduced motion, the picture does not move.
- The fields of the password fade in for 200ms. The card gets its new height immediately.
- Both windows open like the other pop-ups: fade and scale from 0.98 in 200ms.

## States

| State | What the buyer sees |
| --- | --- |
| Page loads | The old page stays until the data arrives, and the pressed row on `/akun` stays light green |
| The profile does not load | "Terjadi kesalahan" and the button "Kembali ke beranda", as in the cart |
| No picture, or it does not load | The icon `UserRound` on a light circle |
| A field is empty or not valid | The same messages as on the sign-up page, below the field. The first wrong field is selected |
| Phone number or email of another account | The pop-up closes, and "Nomor handphone sudah terdaftar" or "Email sudah terdaftar" is below the field |
| Current password empty | "Isi kata sandi Anda" below the field |
| Current password wrong | "Kata sandi salah, coba lagi" below the field. The pop-up stays open |
| 10 wrong passwords | "Terlalu banyak percobaan, coba lagi dalam 15 menit" below the field. The name and the photo can still be changed |
| New password shorter than 5 characters | "Kata sandi minimal 5 karakter" |
| New password is the current one | "Kata sandi baru harus berbeda" |
| The two new passwords are different | "Kata sandi tidak sama" |
| The photo cannot be opened, such as some iPhone photos on a computer | The message "Foto ini tidak bisa dibuka, pilih foto lain" |
| Saving | Spinner in the button, which keeps its size. More presses do nothing |
| Saving fails | The red box "Profil belum tersimpan, coba lagi" or "Kata sandi belum berubah, coba lagi" above the fields. All text and the new photo stay |
| The session ended | The sign-in page, then back here. Text that is not saved is lost |

## Data

| Request | Use |
| --- | --- |
| `GET /customers/user` | `name`, `phoneNumber`, `email`, `avatar.imageURL` |
| `PUT /change-profile` | `name`, `phoneNumber`, `email`, and optionally `image` and `currentPassword`, as form data |
| `PUT /change-password` | New. `{ currentPassword, password, confirmPassword }` as JSON |

## Changes on the server

This solves the first part of S-16: before, anyone with an open session could change the password, the phone number and the email.

- **`PUT /change-password`**, for buyers and the admin. It saves the new password only if `currentPassword` is correct.
- **`PUT /change-profile`** asks for `currentPassword` when the phone number or the email is different from the saved one. It does not accept `password` and `confirmPassword` any more.
- **A wrong or missing current password** in `PUT /change-profile` gives a 403 with `CURRENT PASSWORD INCORRECT`, and so does a wrong one in `PUT /change-password`. A 401 would sign the buyer out in the app, and the limit counts only these 403 replies. The server checks the password before it looks for the phone number or email of another account.
- **The limit** counts only wrong current passwords, for each account, in both requests together. After 10 in 15 minutes, a request with a current password gets a 429, also with the correct one. A change of only the name or the photo still works.
- **The old admin app:** its profile form already fails, because it still sends an address. It gets both requests when it is rebuilt.
- Built test-first. The present tests for a new password move from `PUT /change-profile` to the new request.

## What this page builds

- `pages/profile/`: the page, the crop window, the pop-up and the password form.
- `react-easy-crop` 6.3.0, the only new package. HeroUI has no part for this.
- The user type gets the email, and the API functions for the two requests. The shared request function must also send form data, because it now marks everything as JSON.
- The breadcrumb gets a page between "Beranda" and the current page. The navigation and the footer use the top bar of the cart here.
- The function that closes a window with the back button moves from the product page to `shared/`.
- In [DESIGN.md](../DESIGN.md): the row that opens a form, the crop window and the pop-up with a question.

## Acceptance

- Checked at 320px, 375px, 768px, 1024px and 1440px, with the keyboard only, with a low window, and with reduced motion.
- All states above are seen, not only written.
- A photo in portrait and one in landscape, a very large one, one with transparent parts, and one that the browser cannot open.
- After a new phone number, only the new number signs in. After a new password, only the new password signs in.
- Two fast presses on "Simpan" send one request.
- The picture in the navigation and on `/akun` is the new one after saving.
- The row on `/akun` stays green until this page opens. This could not be tested in phase 1.
- The tests in the browser use mocked replies, not the real database. All server tests pass.
- A security review of the changes on the server, because they are about authentication and uploads.
- `typecheck` and `build` pass.
- The owner gets pictures of phone and desktop.
