# Product slug, product images and review images

- **Date**: 2026-12-24
- **Status**: agreed with the owner. All three phases are implemented (2026-12-24).
- **Major decisions**: ADR-012 and ADR-013 in [ADR.md](../ADR.md). This file holds the details.

## Goal

- The URL of a product page shows the product name instead of a database ID.
- A product has several images.
- A customer can add images to a review.

### Not in this feature

- The client. The owner rebuilds it in separate work.
- Redirects from old slugs, and slugs that an admin types.
- Editing a review, or removing one image from a review.
- Several images for an avatar or a delivery proof. They keep their single `image` field.
- The cleanup retry for avatars. It is recorded as future work in [STATUS.md](../STATUS.md). Delivery proof has it since ADR-016.

## Terms

| Term | Meaning | Do not use |
| --- | --- | --- |
| **Slug** | The part of the URL that the server makes from the product name | URL name, permalink |
| **Main image** | The first image in the list of a product | Cover, thumbnail |
| **Image cleanup** | The deletion from Cloudinary of images that no product or review uses | Garbage collection |

## Situation before this feature

- The public product routes use the database ID.
- Product names are unique, but names that differ only in letter case are allowed. The check has no unique index, so two simultaneous creates with the same name both succeed (Q15).
- A product has one required `image`. A review has a rating and a comment only.
- If an image deletion fails, the server only logs it. Nothing tries again.

## Phase 1: product slug

`Product.slug` is a required String with a unique index. The server makes it from the name when a product is created or its name changes. The body never contains it.

The rule, in `product.utils.ts`:

1. Remove accents: `Crème` becomes `Creme`.
2. Change to lower case.
3. Replace each group of characters other than `a-z` and `0-9` with one dash.
4. Remove a dash at the start and at the end.

| Name | Slug |
| --- | --- |
| `Beras Pandan Wangi 5 Kg` | `beras-pandan-wangi-5-kg` |
| `Beras Pandan!` and `beras pandan` | `beras-pandan`, so only one of them can exist |
| `Beras 2.5 Kg` | `beras-2-5-kg` |
| `!!!!!` | Empty, so the name is rejected |

No package is necessary.

### Routes

| Route | Product identifier |
| --- | --- |
| `GET /products/:slug` | Slug only |
| `GET /products/:slug/reviews` | Slug only |
| All `/admin/products` routes, the cart body, and review creation | ID, as before |

The replies for products, the cart and order details contain `slug`, so that the client can link to the product page.

### Rules

- When the name changes, the slug changes, and the old link gives a 404.
- Compare slugs, not names, in the duplicate check. Equal names always have equal slugs.
- `UpdateProductHelper` uses `findOneAndUpdate`, which skips `save` hooks. Set the slug in the helper, not in a hook.

| Case | Reply |
| --- | --- |
| The name has no letter `a-z` or number after step 1 and 2 | `400 'INVALID DATA TYPE'` |
| Another product has the same slug | `400 'PRODUCT NAME EXISTED'`. It replaces `'PRODUCT EXISTED'` |
| Two simultaneous creates with the same slug | One succeeds. The unique index stops the other, with the same `400 'PRODUCT NAME EXISTED'`. Without a change, `ErrorHandler` would reply `'SLUG EXISTED'`, and an admin does not know the slug |
| Unknown slug, or an ID in a public route | `404 'PRODUCT NOT FOUND'` |

## Phase 2: product images

`Product.images` replaces `Product.image`. It is a list of `{ imageURL, imagePublicID }`, both required.

- A product has 1 to 5 images. Each file can be up to 10 MB, as before.
- The order of the list is the order of display. The first image is the main image. There is no separate setting for it.
- Every reply that had `image` for a product now has the full `images` list: product lists, product details, the cart and order details. The client shows only the main image, except on the product details page.

### Create

`POST /admin/products` takes the files in the form field `images`. Their order in the form is their order in the list.

### Edit

`PUT /admin/products/:id` takes new files in `images` and an optional text field `imageOrder` with the final order as JSON:

```json
["rice-store/products/abc", "new", "rice-store/products/def"]
```

- An existing image is identified by its `imagePublicID`.
- Each `new` takes the next uploaded file.
- An existing image that is not in the list is removed.
- If `imageOrder` is missing, the existing images stay and new files are added at the end. A missing field never deletes data.

### Steps of an edit

1. Validate the body, the slug and `imageOrder` against the product. Nothing is uploaded if a check fails.
2. Upload the new files. Wait for all uploads to finish, also if one fails, so that the server knows which images to remove.
3. In one transaction: read the product again, check again that each kept image is still in it, save the product, and add the removed images to the cleanup list.
4. After the commit, delete the removed images from Cloudinary.

| Failure | Result |
| --- | --- |
| One of the uploads fails | Nothing is saved. The images that were uploaded are deleted |
| The uploads succeed and the save fails | The product does not change. The new images are deleted |
| The deletion of an old image fails | The request succeeds and the product is correct. The cleanup job tries again |

Two admins can edit one product at the same time. The last save wins, also for images: it removes an image that the other admin just added, if its list does not contain it. But a save that keeps an image which is already removed is rejected, because the product would show an image that does not exist.

### Errors

| Case | Reply |
| --- | --- |
| No image on create, or an empty `imageOrder` | `400 'IMAGE IS REQUIRED'` |
| More than 5 files, or more than 5 images in total after an edit | `400 'TOO MANY IMAGES, MAXIMUM IS 5'` |
| `imageOrder` is not a JSON list of texts | `400 'INVALID DATA TYPE'` |
| `imageOrder` repeats an image, or its number of `new` entries differs from the number of files | `400 'INVALID IMAGE ORDER'` |
| `imageOrder` has an image that is not in the product | `400 'IMAGE NOT FOUND'` |
| A file in an unknown field | `400 'INVALID FILE UPLOAD'`, as before |

Multer gives the code `LIMIT_UNEXPECTED_FILE` for too many files and for an unknown field. The `field` of the error is `images` only in the first case. The maximum differs for products and reviews, so make the message where the route sets the maximum, not in `ErrorHandler`.

### Image cleanup

A collection holds the `imagePublicID` of each image that must be deleted.

1. The transaction that removes an image from a product also adds it to the collection. Both happen, or neither.
2. After the commit, the server tries to delete the image from Cloudinary. If this succeeds, it removes the entry. Cloudinary replies `not found` for an image that is already deleted. This also counts as success.
3. If it fails, or the server stops, the entry stays.
4. A job tries all entries again when the server starts and then every hour, until they succeed. One failed entry does not stop the others. Follow the form of `StartOrderExpiryJob`.

It applies to:

- images that an edit removes
- all images of a deleted product, and from phase 3 the images of its reviews
- uploaded images of a request that fails. The server deletes them immediately, and adds an image to the collection only if that deletion fails

Known limit: if Cloudinary and MongoDB both fail directly after an upload, or the server stops between an upload and the save, the image is not in the collection. It stays in Cloudinary unused. No product or review is affected. If possible, the server logs its ID.

## Phase 3: review images

`Review.images` is a list of 0 to 3 images, with the same form as the product images. The rating and the comment stay required. A comment has 5 to 1000 characters, and a line break counts as one (owner, 2027-01-02).

`POST /customers/orders/:orderId/products/:productId/review` takes the files in the form field `images`. A request without images can still be JSON.

- Check the order, its owner, its delivery status and the earlier review before the upload. Check them again in the transaction.
- If an upload or the save fails, no review is saved and the uploaded images are deleted, as in phase 2.
- The images cannot be changed after the review is created.
- The images follow the review: a hidden review also hides its images from customers. Its images stay in Cloudinary, because an admin can show the review again.

| Reply | Contains review images |
| --- | --- |
| `GET /products/:slug/reviews` | Yes |
| `GET /admin/products/:id/reviews` | Yes |
| `GET /reviews` (home page) | No |

More than 3 files give `400 'TOO MANY IMAGES, MAXIMUM IS 3'`.

Known limit: if an admin deletes a product at the same moment that a customer reviews it, the review can be saved after the product is deleted. Its images then stay in Cloudinary unused. No page shows them.

## Phases and release

One commit for each phase, on the branch `server-typescript-upgrade`.

| Phase | Content |
| --- | --- |
| 1 | Product slug |
| 2 | Product images, the image cleanup, and the conversion script |
| 3 | Review images |

Release all phases together with the new client. The current client reads `product.image` and opens products by ID.

### Existing data

The deployed site and the local `.env` of the owner used the same hosted database. Staging uses its own database, `rice-store-staging`, since 2026-12-24. So:

- Do not start this branch with the hosted database before the release. Use another `DB_URL` for development. The tests do not need it.
- The conversion script runs once, at the release, directly before the new server version starts. It does not see changes that are made on the old site after it runs. When the slug index exists, the old server can add only one more product, because its products have no slug.
- The unique index on the slug cannot be built while products have no slug, so the script must run before the new version starts.

The script is one file, `server/convert_products.ts`. It is not committed: `.git/info/exclude` lists it. The owner runs it, because it needs `.env`.

1. It calculates all slugs first. If two products get the same slug, or a slug is empty, it changes nothing and lists these products, so that the owner can rename them.
2. It adds the slug to each product and copies `image` into `images`. It keeps the old `image` field, so that the old site continues to work and a return to it is possible (owner, 2026-12-24). It does not change a product that already has `images`.
3. It adds an empty `images` list to each review. Without it, replies that read the raw document have no `images` field for old reviews.
4. It can run more than once with the same result.

When the new site works well, the owner removes the old field: `db.products.updateMany({}, { $unset: { image: '' } })`. Until then, product replies also contain the old `image`, which can be out of date after an edit. The new client must not use it.

## Tests

Follow the test rules in [AGENTS.md](../AGENTS.md).

**Phase 1**, in `tests/product/` and `tests/review/`:

- The slug rule, with each example in the table.
- Create and rename: the new slug works, the old slug gives a 404, and an edit without a new name keeps the slug.
- Each error in the table, and two simultaneous creates with equal slugs: exactly one succeeds.
- `tests/product/create.test.ts` accepts a name in another letter case. Change it: the name is now rejected.
- The cart and order details contain the slug.

**Phase 2**, in `tests/product/` and `tests/shared/`:

- 1, 5 and 6 images, and the order of the list.
- An edit that keeps, removes, adds and reorders in one save, one that replaces the main image, and one without `imageOrder`.
- Each error in the table, with no upload and no change to the product.
- Each row of the failure table. After a failed deletion, the job deletes the image and removes the entry.
- One failed entry does not stop the others, and `not found` removes the entry.
- An edit that keeps an image which another admin removed during the upload.
- Product deletion with a failed image deletion.

**Phase 3**, in `tests/review/` and `tests/product/`:

- 0, 3 and 4 images, and a JSON request without images.
- Each rejected review uploads nothing. This includes an order of another customer, an order that is not delivered, and a second review.
- Two simultaneous reviews: one is saved, and the images of the other are deleted.
- The table of replies that contain review images, and a hidden review.
- Product deletion also deletes the review images.
