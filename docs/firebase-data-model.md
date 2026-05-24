# Firebase Data Model

Phase 5A keeps menu/products local. Firestore is prepared for orders, delivery
settings, coupons, and future restaurant-managed content.

## Collections

### `orders`

Customer orders created by trusted server actions using the Firebase Admin SDK.
Public clients should not write directly to this collection.

Fields:

- `orderNumber`: customer-facing order ID, for example `BDR-20260522-0001`
- `customerName`: full customer name
- `customerPhone`: Bangladesh phone number used for delivery and tracking
- `customerEmail`: optional email
- `deliveryAddress`: full delivery address and landmark
- `deliveryZoneId`: stable delivery zone ID
- `deliveryZoneName`: display name copied at order time
- `deliveryCharge`: delivery fee applied to the order
- `estimatedDeliveryTime`: delivery estimate copied at order time
- `orderNote`: optional customer note
- `paymentMethod`: `cod` | `bkash` | `nagad`
- `transactionId`: manual payment transaction ID for bKash/Nagad
- `paymentStatus`: `pending` | `payment_submitted` | `payment_verified` | `failed` | `refunded`
- `orderStatus`: `pending` | `confirmed` | `preparing` | `out_for_delivery` | `delivered` | `cancelled`
- `items`: ordered item snapshots with IDs, names, images, quantity, selected options, and totals
- `subtotal`: sum of item totals before delivery and discounts
- `discountAmount`: applied discount amount
- `total`: final payable amount
- `couponCode`: optional coupon code used
- `source`: order source, for example `web`
- `createdAt`: server timestamp
- `updatedAt`: server timestamp

Manual payment rule:

For bKash and Nagad manual payments, the customer submits a transaction ID
during checkout. The admin later verifies the payment manually and changes
`paymentStatus` to `payment_verified`, then moves `orderStatus` to
`confirmed` when the restaurant accepts the order.

### `deliveryZones`

Restaurant-managed delivery areas and fees.

Suggested fields:

- `name`
- `charge`
- `estimatedDeliveryTime`
- `isActive`
- `sortOrder`
- `createdAt`
- `updatedAt`

### `coupons`

Restaurant-managed coupons.

Suggested fields:

- `code`
- `type`: `percentage` | `fixed` | `free_delivery`
- `value`
- `isActive`
- `minimumSubtotal`
- `startsAt`
- `expiresAt`
- `usageLimit`
- `usedCount`
- `createdAt`
- `updatedAt`

### `foods` Later

Future Firestore source for menu items after local data is migrated.

Suggested fields:

- `name`
- `description`
- `image`
- `categoryId`
- `price`
- `compareAtPrice`
- `rating`
- `prepTime`
- `isFeatured`
- `isPopular`
- `isAvailable`
- `badge`
- `spiceLevels`
- `addons`
- `toppings`
- `comboOptions`
- `includedItems`
- `sortOrder`
- `createdAt`
- `updatedAt`

### `categories` Later

Future Firestore source for menu categories.

Suggested fields:

- `name`
- `slug`
- `icon`
- `image`
- `isActive`
- `sortOrder`

### `siteSettings` Later

Restaurant brand and operational settings.

Suggested fields:

- `brandName`
- `phone`
- `whatsapp`
- `messenger`
- `address`
- `openingHours`
- `paymentInstructions`
- `socialLinks`
- `theme`

### `reviews` Later

Customer review display content.

Suggested fields:

- `customerName`
- `area`
- `rating`
- `quote`
- `isPublished`
- `sortOrder`
- `createdAt`
