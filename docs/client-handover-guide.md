# Client Handover Guide

This guide is for the restaurant owner or manager.

## Admin Login

1. Open `/admin`.
2. Sign in with the admin email and password provided during setup.
3. If access is blocked, ask the developer to add your email to the admin allowlist.

## Managing Orders

- Open `Orders`.
- Use search and filters to find orders.
- Open an order to see customer details, items, delivery address, totals, payment method, and transaction ID.
- For COD orders, confirm and update status as the kitchen processes the order.
- For bKash/Nagad orders, manually check the transaction ID in your merchant app.
- Click `Mark Payment Verified` after confirming payment.
- Update order status: Pending, Confirmed, Preparing, Out for Delivery, Delivered, or Cancelled.

## Managing Foods

- Open `Foods`.
- Add or edit food name, Bangla name, description, image URL, category, price, badge, and availability.
- Use hosted image URLs only.
- Recommended image size: `800 x 800 px`, JPG/PNG/WEBP.
- Configure spice levels, addons, toppings, and combo options inside each food.

## Managing Combos

- Open `Combos`.
- Add or edit combo name, Bangla name, description, image URL, deal price, discount label, and included items.
- Mark combo unavailable if it is sold out.
- Recommended combo image size: `1200 x 800 px` or `800 x 800 px`.

## Managing Categories

- Open `Categories`.
- Edit category names, icons, active status, and sort order.
- Do not change stable IDs for existing categories unless a developer also updates foods using that category.
- Deactivating a category can hide foods assigned to it from the public menu.

## Managing Addons And Toppings

- Open `Addons`.
- Create reusable addons and toppings once.
- Select them later inside food or combo forms.
- Changing a global option does not automatically change already embedded food/combo copies until those items are edited and saved again.

## Homepage Content

- Open `Homepage`.
- Edit hero text, hero image URL, section headings, benefit cards, delivery highlights, and customer reviews.
- Toggle sections or individual cards active/inactive.
- Save changes and refresh the public homepage.

## Restaurant Settings

- Open `Settings`.
- Update restaurant name, logo URL, phone, WhatsApp number, address, social links, business hours, payment settings, and SEO.
- If bKash or Nagad is enabled, make sure the number is correct.

## Image URL Workflow

- Upload images to your website, CDN, Cloudinary, or another public hosting service.
- Paste direct image URLs into admin forms.
- Avoid private Google Drive/Facebook dashboard URLs because they may not render publicly.

## What Not To Touch

- Do not share Firebase service account keys.
- Do not edit environment variables unless you understand them.
- Do not delete Firestore collections manually.
- Do not change stable IDs unless a developer confirms it is safe.
