# Deployment Guide

This app is compatible with standard Next.js production hosting on Vercel or Render.
It uses the App Router, server actions, dynamic Firestore-backed pages, and Firebase
Admin SDK on the server. Do not enable static export.

## Deployment Compatibility

- `package.json` provides the expected production commands: `npm install`, `npm run build`, and `npm run start`.
- `next.config.mjs` keeps Firebase Admin and related server packages externalized for the server runtime.
- Firebase Admin SDK is loaded from server-only modules/actions and reads only private server environment variables.
- Browser Firebase SDK uses only `NEXT_PUBLIC_*` environment variables.
- Public homepage, menu, and checkout pages that depend on live Firestore data are marked dynamic.
- `robots.ts`, `sitemap.ts`, and metadata use `NEXT_PUBLIC_SITE_URL`; set it to the final deployed domain before production.

## 1. Firebase Setup

1. Create a Firebase project.
2. Enable Firestore Database.
3. Enable Firebase Auth with Email/Password.
4. Create the restaurant owner/admin user in Firebase Auth.
5. Create a service account key from Firebase Project Settings.
6. Copy client config values into `.env.local`.
7. Copy Admin SDK values into `.env.local`.
8. Add the admin email to `ADMIN_EMAIL_ALLOWLIST`.

Do not commit `.env.local`, and do not upload a service account JSON file to
GitHub. Add secrets directly in Vercel or Render environment variable settings.

`FIREBASE_PRIVATE_KEY` must be one line with escaped newlines:

```env
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

## 2. Local Setup

```bash
npm install
npm run dev
```

Create `.env.local` from `.env.example`.

Available seed script:

```bash
npm run seed:menu
```

This seeds menu collections such as categories, foods, combos, addons, and toppings.
It uses fixed document IDs and `merge: true`: it creates missing seed documents and
updates the fields present in the script on existing seed documents while preserving
unmentioned fields. It is safe to rerun for the template seed data, but it will reset
seeded fields back to the script values, so review the script before running it
against customized production data.

## 3. Vercel Deployment

1. Push the repository to GitHub.
2. Create a new Vercel project from the repository.
3. Add all `.env.example` variables in Vercel Project Settings.
4. Set `NEXT_PUBLIC_SITE_URL` to the production domain.
5. Deploy.
6. Test the production URL.

Recommended commands:

- Install command: `npm install`
- Build command: `npm run build`
- Output: Next.js default

Vercel usually detects Next.js automatically. Use Node.js `>=20.9.0`; Node 22 LTS
is recommended for this project.

## 4. Render Deployment

Use a Node web service.

- Build command: `npm install && npm run build`
- Start command: `npm run start`
- Add all required environment variables.
- Set Node version to `>=20.9.0`; Node 22 LTS is recommended.

## 5. Required Production Environment Variables

Public variables are exposed to the browser:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_SITE_URL`

Private variables must stay server-only:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `ADMIN_EMAIL_ALLOWLIST`

Production notes:

- `NEXT_PUBLIC_SITE_URL` must be the deployed domain, for example `https://your-site.vercel.app`.
- `FIREBASE_PRIVATE_KEY` must preserve escaped newlines as `\n`.
- Do not place private values in client components or `NEXT_PUBLIC_*` variables.

## 6. Before Deployment Checklist

- Firebase project created.
- Firestore enabled.
- Firebase Auth Email/Password enabled.
- Admin user created in Firebase Auth.
- Service account generated.
- Environment variables ready in the deployment platform.
- Seed scripts run if needed.
- Firestore security rules reviewed for production.
- `.env.local` and service account JSON files are not committed.

## 7. Post-Deployment Smoke Tests

- Homepage loads.
- Menu loads.
- Cart works.
- Checkout COD works and saves an order to Firestore.
- bKash/Nagad transaction validation works.
- Order success page shows order number.
- Order tracking works with order number and phone.
- Admin login works.
- Admin order status update works and appears in tracking.
- Admin foods, combos, categories, addons, settings, and homepage CRUD pages work.
- Mobile homepage, menu, cart, checkout, and admin checks pass.

## 8. Firebase Production Notes

- Review Firestore rules before production.
- Keep privileged writes behind server actions backed by Firebase Admin SDK.
- Use environment variables in the deployment platform for service account values.
- Consider custom admin claims and Firebase App Check later for stronger production security.

## Common Errors

- `Firebase Admin environment variables are missing`: Check server-only env variables.
- `Failed to parse private key`: Reformat `FIREBASE_PRIVATE_KEY` with escaped `\n`.
- Admin login works but access blocked: Check `ADMIN_EMAIL_ALLOWLIST`.
- Images missing: Use direct hosted image URLs, not private dashboard URLs.
