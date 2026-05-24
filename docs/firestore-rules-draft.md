# Firestore Security Rules Draft

This project should use Firebase Admin SDK server actions for sensitive writes.
Do not allow public client writes to orders.

## Recommended Direction

- Public users should not directly create or update `orders` from the browser.
- Orders should be created by server actions or route handlers using
  `lib/firebase/admin.ts`.
- Admin dashboard access should use Firebase Auth.
- Admin users should be checked against `ADMIN_EMAIL_ALLOWLIST` server-side.
- Public order tracking should use a server route/action requiring both
  `orderNumber` and `customerPhone`.
- Menu, coupon, and delivery zone writes should be admin-only.
- Public reads can be selectively enabled later for active menu/category data,
  if products are moved to Firestore.

## Draft Rules

These rules intentionally block public writes. They are a starting point, not a
final production policy.

```txt
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }

    // Keep direct public order access closed. Use Admin SDK server routes.
    match /orders/{orderId} {
      allow read, write: if false;
    }

    // Public reads can be enabled later if delivery zones are shown from
    // Firestore. Writes should remain admin-only through server routes.
    match /deliveryZones/{zoneId} {
      allow read: if false;
      allow write: if false;
    }

    match /coupons/{couponId} {
      allow read, write: if false;
    }

    match /foods/{foodId} {
      allow read: if false;
      allow write: if false;
    }

    match /categories/{categoryId} {
      allow read: if false;
      allow write: if false;
    }

    match /siteSettings/{settingId} {
      allow read, write: if false;
    }

    match /reviews/{reviewId} {
      allow read: if false;
      allow write: if false;
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## Admin Access Note

Firestore security rules cannot read `ADMIN_EMAIL_ALLOWLIST` from environment
variables. Use a trusted server action with Admin SDK to check the authenticated
admin email before performing dashboard writes.
