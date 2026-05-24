# Firebase Seed Notes

Only document actual seed scripts from `package.json`.

## `npm run seed:menu`

Runs `scripts/seed-menu.mjs` with Firebase Admin SDK credentials from `.env.local`
or the current environment.

Creates or updates these Firestore collections:

- `categories`
- `foods`
- `combos`
- `addons`
- `toppings`

When to run:

- Run once after creating a fresh Firebase project if you want the template menu data.
- Run again only when you intentionally want to reapply the template seed values.

Overwrite behavior:

- The script uses fixed document IDs and `set(..., { merge: true })`.
- Missing seed documents are created.
- Existing seed documents have the fields from the script updated.
- Fields not mentioned in the script are preserved.
- `updatedAt` is refreshed every run.

Rerun safety:

- Safe to rerun for template/demo data.
- Be careful on customized production data because seeded fields will be reset to
  the values in `scripts/seed-menu.mjs`.
