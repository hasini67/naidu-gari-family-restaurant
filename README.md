# Naidu Gari Family Restaurant — Full-Stack Digital Platform

Production-ready restaurant website, digital menu, pickup pre-ordering, loyalty & birthday rewards, WhatsApp marketing & festival campaign system, QR code poster generator, and secure admin dashboard for **Naidu Gari Family Restaurant, Rajahmundry**.

## Features Implemented

- **Customer Website**: Hero, Highlights, About Us, Popular Dishes, Editable Today's Special, Verified Google Rating Summary (`4.4/5`), Gallery, Google Maps & Opening Hours, Footer.
- **Full Digital Menu (`/menu`)**: 18 categories, live search, Veg / Non-Veg filter, cart integration, sample price verification notices.
- **Online Pickup Pre-Orders (`/order`)**: Cart management, pickup date/time slots, Cash on Pickup, unique Order ID, order status tracker (`Pending → Accepted → Preparing → Ready for Pickup → Completed`), WhatsApp order enquiry.
- **Floating WhatsApp Assistant & Links**: Valid `wa.me/919848978656` links with URL-encoded dish & quantity details.
- **Foodie Family Lead Collection Popup**: Triggers after 10 seconds or 50% scroll, validates Indian phone numbers, prevents duplicates, stores explicit WhatsApp consent + timestamp in PostgreSQL.
- **Loyalty & Birthday Rewards (`/loyalty`)**: Every 10th verified completed meal unlocks a Free Meal coupon; birthday dates unlock configurable Birthday Discount coupons; duplicate redemption protection.
- **Customer Feedback (`/feedback`)**: 1–5 star ratings (Food, Service, Cleanliness, Overall), written feedback, recommendation toggle; private by default.
- **Secure Admin Dashboard (`/admin`)**: JWT + HTTP-only cookie authentication, hashed passwords (`bcryptjs`), Recharts analytics, Menu CRUD + bulk CSV import, Today's Special editor, Gallery image uploader, Leads CSV export, Festival WhatsApp Campaigns (Cloud API + Click-to-WhatsApp fallback), Loyalty & Customer Manager, Orders workflow, Feedback resolution, Printable QR Code & A4 Poster, and Restaurant/Hours/Website Settings.

## Local Development Setup

1. Copy environment config (optional for local dev — embedded PGlite PostgreSQL in `./data/pgdata` works automatically if `DATABASE_URL` is blank):
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development servers (Express API on `:5000`, Vite client on `:5173`):
   ```bash
   npm run dev
   ```
4. Or build and run the unified production server on `http://localhost:5000`:
   ```bash
   npm run build
   npm start
   ```

## Default Admin Login

- **URL**: `/admin`
- **Email**: `admin@naidugari.in` (configurable via `ADMIN_DEFAULT_EMAIL`)
- **Password**: `NaiduGari@2026!` (configurable via `ADMIN_DEFAULT_PASSWORD` — change immediately in Admin → Website Settings)

## Production Deployment (Replit / Render / Railway / VPS)

1. Provision a **PostgreSQL** database and set `DATABASE_URL` in environment variables.
2. Set `JWT_SECRET` to a strong random string and `PUBLIC_SITE_URL` to your deployed domain (e.g. `https://naidugarirestaurant.in`) so QR codes, `sitemap.xml`, and `robots.txt` use the live URL.
3. Optionally configure Meta WhatsApp Business Cloud API credentials:
   - `WHATSAPP_API_TOKEN`
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_API_VERSION=v21.0`
4. Run `npm run build` and `npm start` (port defaults to `5000` or `process.env.PORT`).
