# FreshFleet — Food Delivery Platform (Pakistan / PKR)

## What runs here (preview / Publish)
The published site is the **static demo** (`index.html` + `css/` + `js/`): all four interfaces
(Customer, Restaurant Partner, Rider, Super Admin) fully working against a shared simulated
real-time order engine, persisted in `localStorage`. This is required because the live preview
serves static files only.

**Demo flow to try:** open Customer → add items → checkout (COD) → switch to Restaurant →
accept → preparing → mark ready → switch to Rider → go online → accept the offer →
mark picked up → enter the OTP shown on the customer tracking page → delivered.
Admin sees the ledger, funnel and audit log update live.

## Brand & theme
FreshFleet uses a warm light theme: deep emerald green primary (`#0F7A5A`) for actions and
active states, warm amber accent (`#F59E0B`, deep `#B45309` for text-level contrast) for
highlights and badges, off-white background (`#FAFAF7`) and charcoal text (`#1F2937`).
All colours are CSS design tokens in `css/style.css`; the logo is an inline SVG leaf-bolt mark.

## Production backend (run locally)
The intended production stack (not runnable in this preview): NestJS + Prisma + PostgreSQL +
Redis + Socket.io. The full database schema is in `database/schema.sql`.

```bash
# sketch of local backend bring-up
psql $DATABASE_URL -f database/schema.sql
# then scaffold: nest new api, prisma db pull (introspect schema.sql), socket.io gateway
```

## Structure
- `index.html` — app shell, SEO meta, JSON-LD-ready head
- `css/style.css` — design tokens + all components (light theme, mobile-first)
- `js/data.js` — seed data (10 restaurants, menus, riders, orders)
- `js/store.js` — shared state, order state machine, event bus
- `js/views/*.js` — the four interfaces
- `js/app.js` — router, login, toasts, global actions, logo mark
- `database/schema.sql` — PostgreSQL schema (users → orders → payments/payouts)
- `docs/` — architecture design deliverables (schema, API, monorepo)

## Notes
- Demo data is clearly demo data; reset by clearing localStorage (`freshfleet_v1` key).
- Payment gateways, FCM push and Google Maps require real keys and are represented in test mode.