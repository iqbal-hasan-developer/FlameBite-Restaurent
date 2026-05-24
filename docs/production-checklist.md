# Production Checklist

Use this checklist before handing the site to a restaurant or going live.

## Before Deployment

- [ ] Firebase project created.
- [ ] Firestore enabled.
- [ ] Firebase Auth Email/Password enabled.
- [ ] Admin user created in Firebase Auth.
- [ ] Service account generated.
- [ ] All required production environment variables are ready.
- [ ] `NEXT_PUBLIC_SITE_URL` is set to the deployed domain.
- [ ] `.env.local` is not committed.
- [ ] Service account JSON is not committed or uploaded to GitHub.
- [ ] Seed scripts run if needed.
- [ ] Firestore security rules are reviewed.
- [ ] `npm run lint` passes.
- [ ] `npm run build` passes.

## Public Site Smoke Test

- [ ] Homepage loads.
- [ ] Language switch works in English and Bangla.
- [ ] Menu loads.
- [ ] Menu loads Firestore data when production data exists.
- [ ] Local fallback still works if Firestore menu data is empty.
- [ ] Category filters work.
- [ ] Combo filter works.
- [ ] Search works.
- [ ] Add food to cart.
- [ ] Add combo to cart.
- [ ] Cart quantity controls work.
- [ ] Cart remove works.
- [ ] Checkout validation works.
- [ ] COD order saves to Firestore.
- [ ] bKash/Nagad require transaction ID.
- [ ] bKash/Nagad transaction validation works.
- [ ] Order success page shows order number.
- [ ] Tracking works with order number and phone.

## Admin Smoke Test

- [ ] Admin login works.
- [ ] Non-admin user is blocked.
- [ ] Orders load.
- [ ] Order status update works.
- [ ] Payment verification works.
- [ ] Foods create/edit/archive works.
- [ ] Combos create/edit/archive works.
- [ ] Categories create/edit/deactivate works.
- [ ] Addons/toppings create/edit/deactivate works.
- [ ] Coupons work if enabled.
- [ ] Delivery zones work if enabled.
- [ ] Homepage content saves.
- [ ] Restaurant settings save.

## Production Platform

- [ ] All environment variables are added.
- [ ] `NEXT_PUBLIC_SITE_URL` uses the production URL.
- [ ] No browser console errors during normal customer flow.
- [ ] No localhost URLs in metadata or sitemap.
- [ ] Mobile homepage/menu/cart/checkout are usable.
- [ ] Admin tables/cards are usable on mobile.
- [ ] No broken public images.
- [ ] Firebase rules are reviewed.
- [ ] Backup/export plan is considered for Firestore orders.
- [ ] Restaurant owner has admin login and handover guide.

## Future Hardening

- [ ] Consider custom admin claims for stronger admin authorization.
- [ ] Consider Firebase App Check for abuse resistance.
- [ ] Review Firestore indexes after real order/menu usage grows.
