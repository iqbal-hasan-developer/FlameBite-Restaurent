# Firebase Menu Data Model

Phase 8A prepares Firestore menu collections and seed tooling only. The public
`/menu` page still uses local data until Phase 8B.

## Stable ID Rules

- Use stable document IDs for all internal logic.
- Never use translated labels as document IDs, filter keys, cart identity, or route logic.
- Display text should come from localized fields such as `name.en`, `name.bn`,
  `description.en`, and `description.bn`.
- `foods.categoryId` must match a stable category document ID.
- The local UI category `friedChicken` maps to Firestore category ID
  `fried-chicken`.

## Collections

### `categories`

Document IDs:

- `combo`
- `burger`
- `pizza`
- `biryani`
- `fried-chicken`
- `drinks`
- `dessert`

Fields:

- `id`
- `name: { en, bn }`
- `slug`
- `description?: { en, bn }`
- `icon?: string`
- `image?: string`
- `sortOrder: number`
- `isActive: boolean`
- `createdAt`
- `updatedAt`

### `foods`

Food documents represent normal single menu items.

Fields:

- `id`
- `slug`
- `name: { en, bn }`
- `description: { en, bn }`
- `image`
- `categoryId`
- `itemType: "single"`
- `price`
- `compareAtPrice?: number`
- `rating?: number`
- `prepTime?: { en, bn }`
- `badge?: { en, bn }`
- `isFeatured: boolean`
- `isPopular: boolean`
- `isAvailable: boolean`
- `spiceLevels: array`
- `addons: array`
- `toppings: array`
- `comboOptions: array`
- `sortOrder: number`
- `createdAt`
- `updatedAt`

### `combos`

Combo documents represent orderable deal items.

Fields:

- `id`
- `slug`
- `name: { en, bn }`
- `description: { en, bn }`
- `image`
- `itemType: "combo"`
- `includedItems: array`
- `price`
- `compareAtPrice?: number`
- `discountLabel?: { en, bn }`
- `rating?: number`
- `prepTime?: { en, bn }`
- `badge?: { en, bn }`
- `isFeatured: boolean`
- `isPopular: boolean`
- `isAvailable: boolean`
- `addons?: array`
- `toppings?: array`
- `comboOptions?: array`
- `sortOrder: number`
- `createdAt`
- `updatedAt`

### `addons`

Reusable add-ons that can also be embedded in food documents for fast reads.

Fields:

- `id`
- `name: { en, bn }`
- `price`
- `categoryIds?: string[]`
- `isActive`
- `sortOrder`
- `createdAt`
- `updatedAt`

### `toppings`

Reusable toppings that can also be embedded in food documents for fast reads.

Fields:

- `id`
- `name: { en, bn }`
- `price`
- `categoryIds?: string[]`
- `isActive`
- `sortOrder`
- `createdAt`
- `updatedAt`

## Seed Script

Run manually from the project root:

```bash
npm run seed:menu
```

The script uses Firebase Admin SDK and reads `.env.local` for:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

The script writes these collections:

- `categories`
- `foods`
- `combos`
- `addons`
- `toppings`

It uses stable document IDs and merge writes, so rerunning updates documents
without duplicating them. Existing `createdAt` values are preserved; `updatedAt`
is refreshed.

## Security Notes

Future public menu reads may allow public read access for active menu documents,
but writes should remain admin-only.

Recommended direction:

- Public clients can read active menu data in Phase 8B/8C.
- Menu writes should go through authenticated admin server actions.
- Admin editing should verify Firebase Auth ID tokens and
  `ADMIN_EMAIL_ALLOWLIST`, matching the orders dashboard pattern.

Do not add unsafe public write rules for menu collections.

## Phase 8B Usage

Phase 8B can introduce a server-side menu loader that reads:

- active categories ordered by `sortOrder`
- active foods ordered by `sortOrder`
- active combos ordered by `sortOrder`

The public menu UI can then map Firestore `categoryId` values into existing
stable UI filters while preserving local fallback data during rollout.
