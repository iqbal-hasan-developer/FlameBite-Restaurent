# Firebase Security Rules Guide

This template uses Firebase Admin SDK inside Next.js server actions for privileged reads and writes. Public customers should not write directly to Firestore from the browser.

## Production Rule Strategy

- Keep customer order creation behind the `createOrder` server action.
- Keep admin writes behind Firebase Auth plus `ADMIN_EMAIL_ALLOWLIST` checks in server actions.
- Do not expose Firebase Admin credentials to the browser.
- If you later add direct client Firestore reads/writes, use Firebase custom claims such as `admin: true` and enforce them in rules.
- Test final rules in the Firebase console or emulator before launch.

## Safe Starter Rules

These rules are intentionally conservative. They block public writes and allow public reads only for menu-style collections.

```js
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    function isAdmin() {
      return isSignedIn() && request.auth.token.admin == true;
    }

    match /orders/{orderId} {
      allow read, write: if false;
    }

    match /foods/{docId} {
      allow read: if resource.data.isActive != false && resource.data.isAvailable != false;
      allow write: if isAdmin();
    }

    match /combos/{docId} {
      allow read: if resource.data.isActive != false;
      allow write: if isAdmin();
    }

    match /categories/{docId} {
      allow read: if resource.data.isActive != false;
      allow write: if isAdmin();
    }

    match /addons/{docId} {
      allow read: if resource.data.isActive != false;
      allow write: if isAdmin();
    }

    match /toppings/{docId} {
      allow read: if resource.data.isActive != false;
      allow write: if isAdmin();
    }

    match /coupons/{docId} {
      allow read, write: if isAdmin();
    }

    match /deliveryZones/{docId} {
      allow read: if resource.data.isActive != false && resource.data.isArchived != true;
      allow write: if isAdmin();
    }

    match /settings/{docId} {
      allow read: if docId in ['site', 'homepage'];
      allow write: if isAdmin();
    }
  }
}
```

## Collection Notes

- `orders`: Keep private. Customers track orders through a server action requiring `orderNumber + phone`.
- `foods`, `combos`, `categories`, `addons`, `toppings`: Can be public-read later, admin-write only.
- `coupons`: Keep private; validate through server actions so customers cannot inspect all rules.
- `deliveryZones`: Public-safe if only active zones are exposed.
- `settings`: Public-safe for `site` and `homepage`; admin-write only.

## Current App Pattern

The current app already performs privileged order/admin/menu writes through Firebase Admin SDK server actions. These Firestore rules are an extra production guard, especially if direct client Firestore usage is added later.
