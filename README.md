# FlameBite BD Restaurant Ordering Template

A reusable Bangladesh-focused restaurant ordering website template built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, and Firebase.

The demo brand is `FlameBite BD`, but the template includes admin settings and homepage content management so it can be reused for many restaurants.

## Features

### Customer

- Premium mobile-first homepage.
- English/Bangla language toggle.
- Firestore-powered public menu with local fallback.
- Categories, foods, combos, addons, toppings, and availability states.
- Local cart with customization support.
- Hardened checkout with server-side total recalculation.
- COD, bKash manual payment, and Nagad manual payment.
- Order success page.
- Customer order tracking by order number and phone.

### Admin

- Firebase Auth admin login.
- Admin allowlist via `ADMIN_EMAIL_ALLOWLIST`.
- Orders dashboard with status and payment updates.
- Food management.
- Combo management.
- Category management.
- Global addon/topping management.
- Coupon and delivery zone management where configured.
- Restaurant settings management.
- Homepage content management.
- Hosted image URL previews and fallbacks.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Framer Motion
- Firebase Auth
- Firestore
- Firebase Admin SDK

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values.

Required production variables:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `ADMIN_EMAIL_ALLOWLIST`
- `NEXT_PUBLIC_SITE_URL`

`NEXT_PUBLIC_*` values are public browser config values. `FIREBASE_PROJECT_ID`,
`FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `ADMIN_EMAIL_ALLOWLIST` are
server-only and must not be exposed to client code. `FIREBASE_PRIVATE_KEY` should
be stored as one line with escaped newlines, and `NEXT_PUBLIC_SITE_URL` must be the
deployed production domain.

Do not commit `.env.local` or upload Firebase service account JSON files to GitHub.

## Commands

```bash
npm install
npm run dev
npm run lint
npm run build
npm run start
```

Available seed command:

```bash
npm run seed:menu
```

The seed command creates or updates menu-related Firestore collections:
`categories`, `foods`, `combos`, `addons`, and `toppings`. It uses fixed document
IDs with merge writes, so it is safe to rerun for the template seed data, but it
will reset seeded fields to the values in `scripts/seed-menu.mjs`. Review the
script before running it against customized production data.

## Deployment

See [Deployment Guide](docs/deployment-guide.md).

Recommended Vercel setup:

- Install command: `npm install`
- Build command: `npm run build`
- Output: Next.js default

Recommended Render setup:

- Build command: `npm install && npm run build`
- Start command: `npm run start`
- Node version: `>=20.9.0`; Node 22 LTS recommended

## Production Docs

- [Firebase Security Rules Guide](docs/firebase-security-rules.md)
- [Deployment Guide](docs/deployment-guide.md)
- [Client Handover Guide](docs/client-handover-guide.md)
- [Production Checklist](docs/production-checklist.md)
- [Firebase Data Model](docs/firebase-data-model.md)
- [Firebase Menu Data Model](docs/firebase-menu-data-model.md)

## Notes

- Public menu data reads from Firestore first, then local fallback.
- Orders are created through server actions using Firebase Admin SDK.
- Firebase Storage upload is not included; use hosted image URLs for MVP.
- Before real deployment, configure Firebase rules, test order creation, and complete the production checklist.
