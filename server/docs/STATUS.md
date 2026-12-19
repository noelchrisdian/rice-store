# Status

Project progress only. Decisions, findings and open questions are in [ADR.md](ADR.md).

Last update: 2026-12-19. Branch: `server-typescript-upgrade`, including uncommitted changes.

## Progress

| Stage | State |
| --- | --- |
| Analyze `cart`, `inventory`, `order` and their dependencies | Done |
| Audit the reference modules | Done by reading, type check and offline probes |
| Owner review | Done, except P-04 to P-07 |
| Record decisions in `ADR.md` | Done |
| Update `AGENTS.md` with the accepted decisions | Done |
| Application code changes | Done and tested locally. Not committed, not deployed |
| Migrate `product` to TypeScript | Done |

## Approved work

| Work | Source | State |
| --- | --- | --- |
| Remove the old convention `.txt` file | ADR-001 | Done by the owner |
| Fix the broken `id_schema` imports and ID validation | F-01, X-03 | Done |
| Hash the password on profile update | X-01 | Done |
| Remove the password from responses | X-02 | Done |
| Use one error class, map library errors, log unknown errors | ADR-002 | Done |
| Cancel Snap sessions, add the expiry job, flag late payments | ADR-004 | Done |
| Move Midtrans calls and emits out of the transaction block | F-13 | Done |
| Authenticate the admin socket room | F-05 | Done |
| Store name, price and weight on the order line | ADR-005 (F-08) | Done |
| Block expired stock | ADR-006 | Done |
| Merge equal cart products, one cart for each user | F-09 | Done |
| Repair existing data: plain-text passwords, old order lines, duplicate carts | X-01, ADR-005, F-09 | **Scripts are ready and tested locally. Not run on the real database** |
| Reject a quantity above the stock in `AddItem` | ADR-007 | Done |
| Validate cart products and handle deleted products | F-07 | Done |
| Validate pagination | ADR-003 | Done |
| Reject empty values | F-11 | Done |
| Check the product in the inventory update | F-12 | Done |
| Fix the admin order and user list filters | X-04 | Done |
| Check the HTTP status in the client, not the text | F-15 | Done |
| Fix the type check errors; migrate `product.model` and `user.model` | F-14 | Done |

"Done" means that the code is in the working tree and passed the tests below.

## Before the first start with the real database

Not done. These steps change real data, so the owner must approve them.

1. Make a database backup.
2. Run `node src/scripts/repair_passwords.ts` and `node src/scripts/repair_orders.ts` from `server/`. Without `--apply` they only print counts.
3. Run them again with `--apply`. `repair_orders.ts` must run before the server starts, because the unique index on `cart.user` cannot build while a user has two carts.
4. Deploy the server and the client together. The old client sends the text `undefined` as the new password when a user saves a profile without a password.
5. Start the server. The expiry job runs immediately and then every 5 minutes. It closes all unpaid orders that are older than 24 hours and returns their stock.

## Waiting for the owner

- Approval for the database steps above
- P-07 (new, see ADR.md)
- P-04 to P-06. These need a check or a sandbox test and do not block the approved work

## Migration to TypeScript

| State | Modules |
| --- | --- |
| `.ts` | `cart`, `inventory`, `order`, `product`, `core`, `shared`, `user.model` |
| `.js` | `review`, `users` (except `user.model`), `app.js` |

## Audit coverage

### Inspected

- Read in full: `cart`, `inventory`, `order`, `product`, `review`, `users`, `shared` (not the files in `shared/public`), `core`, `app.js`, `package.json`, `tsconfig.json`, `Project TypeScript Convention.txt`.
- Read in part: the client services, routes and pages that use the three modules.
- Compared with `HEAD`: the previous JavaScript of `order.helper`, `order.utils`, `cart.helper`, and the auth, error handler, validation, ID and socket shared files.

### Tests on 2026-12-19

| Check | Result |
| --- | --- |
| `pnpm typecheck` | 0 errors |
| Client `eslint` and `vite build` | Pass |
| Orders, cart, inventory and repair script, Midtrans stubbed | 83 of 83 pass |
| Product API, errors, users, admin lists, reviews, socket, repair script, Cloudinary stubbed | 100 of 100 pass |
| Full application with the real Midtrans sandbox: checkout, cancel, cancel after a payment method is chosen, expiry | Pass |

All tests used a temporary local MongoDB replica set. The test scripts are not in the repository.

### Not verified

- Nothing ran in a browser or against the real database or Cloudinary.
- A real late payment, and the real Midtrans webhook. They were tested with stubs.
- `review`, `auth`, `admin` and `global` got only the approved fixes. They did not get a full audit.

### Type check baseline

0 errors. `allowJs` is on in `tsconfig.json`, so that imports of `.js` modules have types. Remove it after the migration.
