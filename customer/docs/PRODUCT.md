# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React Router 8 in framework mode with `ssr: false`, HeroUI 3, Tailwind CSS 4 and lucide-react. The full list and the rules are in [AGENTS.md](AGENTS.md#stack).

## Users

**Primary: households in and near Magelang.** A family member buys 5 to 25 kg of rice for the home, often on a phone, and buys again every few weeks. The job: get good rice at home before the old rice is finished, without carrying a heavy sack.

**Secondary: people who review this portfolio project.** Employers in Indonesia, and owners of small businesses who could order a similar shop. They judge the craft, and whether the shop looks trustworthy and sells.

If the two conflict, design for the household. A shop that works well for a household is also the best proof for a reviewer.

## Product Purpose

An online shop for one rice store, Toko Beras AD. Buyers choose rice, pay online and follow the order until delivery.

This is a portfolio project (owner, 2026-12-27). Success means that a reviewer sees a familiar shop that is made with great care, and that a household could complete an order without help.

## Positioning

The store delivers its own rice, in the area of 10 km around the store in Magelang. A marketplace or a national brand cannot say this.

The home page has four messages: the quality of the rice, the price per kg, the shop in Magelang, and its delivery. The owner chose quality for the banner (2026-12-27). The exact text is in [specs/home_page.md](specs/home_page.md#sections).

Do not write that the price is lower than nearby. Show the price per kg, so that the buyer can compare.

## Operating Context

- Use at home, often on a phone, during the day.
- Payment is online through Midtrans Snap. An unpaid order expires after 24 hours.
- The shipping fee depends on the distance: Rp2.000 per km, at least Rp5.000. The buyer pays it together with the rice, online or in cash at delivery (COD).
- An address needs a position on a map, at most 10 km from the store.

## Capabilities and Constraints

- Pages: home, product, sign-in, sign-up, cart, checkout, payment result, orders, order details, invoice, account, profile and 404. Old behavior is in [LEGACY.md](LEGACY.md#old-pages).
- Text that users see is in Indonesian.
- A product has a name, one or more sizes, an optional description, up to 5 photos and one stock in kg. Each size has a weight in kg and a whole-number price, and all sizes share the stock.
- A review has stars, a comment and up to 3 photos.
- There is no password reset, because the server has no endpoint for it.
- The admin app is a separate project.

## Brand Commitments

- The name is "Toko Beras AD".
- Green `#3C6F2D` stays as the brand color. The old interface used `#3D6F2E`, which looks the same.
- The old logo, the other colors and the fonts can change.
- The owner chose the standard look of an online grocery shop, without a special feature, at the quality of Good Eggs (2026-12-27).
- The owner rejects a crowded marketplace and a look that is too playful. The owner first also rejected a template look, but then accepted a familiar page on purpose.

## Evidence on Hand

- Store address: Jalan Mrica 3 T26, Lembah Hijau, Magelang 56172, Jawa Tengah.
- Stock photo of a rice field: `client/public/Hero.jpg`.
- Photos: only stock photos. There are no photos of the real packages, the store or its people.
- Do not use `client/public/Hero 2.jpeg`. It shows ears of wheat, not rice.
- "Organic, without pesticides" and "lower price than nearby" are demo claims, which the owner approved. If the shop opens for real buyers, each one needs proof.
- Do not say that the rice has a stable glycemic index. The owner did not confirm it, and it is a health claim.
- Do not invent buyer numbers, awards, certificates or press. Mark demo reviews as demo data in the seed data.
- The social links of the old footer go to the home pages of Facebook, Instagram and X. The store has no known accounts. For now, the logos in the new footer also go to the home pages of Instagram, Facebook and WhatsApp (owner, 2026-12-27).
- WhatsApp number of the store: +62 877-8983-3477, for the order details and the invoice (owner, 2027-01-01). The logo in the footer does not use it.
- Opening hours: Monday to Saturday, 08.00 to 16.00 (owner, 2026-12-31).

## Product Principles

1. Delivery to the home is what other shops cannot copy. Show the area and the shipping fee before the checkout.
2. A price always shows its package weight, so that the buyer can compare. A product card is the exception: it shows only the starting price.
3. Say only what is true, and show it with facts: weight, price, distance, date.
4. A repeated order must be faster than the first one.
5. One clear action on each screen.

## Accessibility & Inclusion

No standard was requested. Default: WCAG 2.2 level AA, body text of at least 16 px, and touch targets of at least 44 px.
