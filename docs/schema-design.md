# Deliverable 1 — PostgreSQL Schema Specification (QuickBite)

PostgreSQL 15+, InnoDB-equivalent defaults, `utf8mb4`-safe text. All money stored as **integer paisa-free PKR rupees** (matching the demo's integer maths). All timestamps `TIMESTAMPTZ`. Naming: `snake_case`, singular table names, `_id` FK suffix.

## Conventions
- Every table: `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- Mutable tables: `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` maintained by trigger `touch_updated_at()`.
- **Soft delete** (where sensible): `deleted_at TIMESTAMPTZ NULL` on `users`, `restaurants`, `menu_categories`, `menu_items`, `addresses`. All hot queries add `WHERE deleted_at IS NULL`. Orders/payments are never soft-deleted (financial records).
- **Enums** (native PG enums): `user_role`, `order_status`, `payment_status`, `payment_method`, `ticket_status`.

```sql
CREATE TYPE user_role AS ENUM ('customer','restaurant_owner','restaurant_staff','rider','admin');
CREATE TYPE order_status AS ENUM ('placed','accepted','rejected','preparing','ready','assigned','picked_up','delivered','cancelled');
CREATE TYPE payment_status AS ENUM ('pending','authorised','captured','failed','refunded','partially_refunded');
CREATE TYPE payment_method AS ENUM ('cod','jazzcash','easypaisa','card');
CREATE TYPE ticket_status AS ENUM ('open','in_review','resolved');
```

## Tables

### users
| Column | Type | Constraints |
|---|---|---|
| id | BIGSERIAL | PK |
| phone | VARCHAR(20) | UNIQUE, NULL (email-based admins may lack phone) |
| email | VARCHAR(255) | UNIQUE, NULL |
| password_hash | VARCHAR(255) | NULL for OTP-only customers |
| role | user_role | NOT NULL DEFAULT 'customer' |
| name | VARCHAR(120) | NOT NULL |
| **phone_enc / email_enc** | BYTEA | **encrypted PII at rest** (pgcrypto / app-layer AES-256-GCM); plain columns above dropped in prod — see Security notes |
| wallet_credits | INTEGER | NOT NULL DEFAULT 0, CHECK (>= 0) |
| referral_code | VARCHAR(12) | UNIQUE |
| last_login_at | TIMESTAMPTZ | NULL |
| deleted_at / created_at / updated_at | | per conventions |

Indexes: `idx_users_role (role)`, `idx_users_phone (phone)` (login lookup).

### refresh_tokens (JWT refresh strategy)
| Column | Type | Constraints |
|---|---|---|
| id | BIGSERIAL | PK |
| user_id | BIGINT | NOT NULL FK → users(id) ON DELETE CASCADE |
| token_hash | CHAR(64) | NOT NULL UNIQUE (SHA-256 of token, never store raw) |
| expires_at | TIMESTAMPTZ | NOT NULL |
| revoked_at | TIMESTAMPTZ | NULL |
| created_at | | default |

Index: `idx_refresh_user (user_id)`. Rotation: on refresh, old row is revoked and a new row inserted in one transaction.

### rider_profiles (1:1 with users where role='rider')
| Column | Type | Constraints |
|---|---|---|
| user_id | BIGINT | PK, FK → users(id) ON DELETE CASCADE |
| bike_number | VARCHAR(20) | NOT NULL |
| city | VARCHAR(40) | NOT NULL |
| rating | NUMERIC(2,1) | NOT NULL DEFAULT 0 |
| total_trips | INTEGER | NOT NULL DEFAULT 0 |
| is_online | BOOLEAN | NOT NULL DEFAULT false |
| wallet_balance | INTEGER | NOT NULL DEFAULT 0 (payouts + tips) |
| cash_in_hand | INTEGER | NOT NULL DEFAULT 0, CHECK (>= 0) |
| docs_verified | BOOLEAN | NOT NULL DEFAULT false |

### restaurants
| Column | Type | Constraints |
|---|---|---|
| id | BIGSERIAL | PK |
| owner_id | BIGINT | NOT NULL FK → users(id) |
| name | VARCHAR(160) | NOT NULL |
| city | VARCHAR(40) | NOT NULL |
| cuisine | VARCHAR(40) | NOT NULL |
| rating | NUMERIC(2,1) | NOT NULL DEFAULT 0 (denormalised, recomputed from reviews) |
| eta_min / eta_max | SMALLINT | NOT NULL DEFAULT 25 / 45 |
| delivery_fee | INTEGER | NOT NULL DEFAULT 0 |
| min_order | INTEGER | NOT NULL DEFAULT 0 |
| commission_pct | SMALLINT | NOT NULL DEFAULT 18, CHECK (0–40) |
| prep_minutes | SMALLINT | NOT NULL DEFAULT 15, CHECK (5–120) |
| status | VARCHAR | NOT NULL DEFAULT 'pending', CHECK IN ('pending','open','suspended') |
| is_open (owner toggle) | BOOLEAN | NOT NULL DEFAULT true |
| is_featured | BOOLEAN | NOT NULL DEFAULT false |
| addons | JSONB | NOT NULL DEFAULT '[]' (offered modifier ids) |
| deleted_at / created_at / updated_at | | per conventions |

Indexes: `idx_restaurants_city_status (city, status)`, partial `idx_restaurants_open ON restaurants(city) WHERE status='open' AND is_open AND deleted_at IS NULL` (customer browse hot path), `idx_restaurants_featured (is_featured)`.

### restaurant_staff (M:N users ↔ restaurants)
| Column | Type | Constraints |
|---|---|---|
| user_id / restaurant_id | BIGINT | composite PK, FKs |
| role_at_restaurant | VARCHAR | CHECK IN ('owner','manager','kitchen') |

### addresses
id PK; user_id FK NOT NULL; label VARCHAR(20); text TEXT NOT NULL; lat/lng DOUBLE PRECISION; is_default BOOLEAN; deleted_at/created_at/updated_at. Index `idx_addresses_user (user_id)`.

### menu_categories
id PK; restaurant_id FK NOT NULL ON DELETE CASCADE; name VARCHAR(80) NOT NULL; sort INTEGER DEFAULT 0; UNIQUE(restaurant_id, name); soft delete. Index `idx_categories_rest (restaurant_id, sort)`.

### menu_items
| Column | Type | Constraints |
|---|---|---|
| id | BIGSERIAL | PK |
| category_id | BIGINT | NOT NULL FK → menu_categories ON DELETE CASCADE |
| name | VARCHAR(160) | NOT NULL |
| description | TEXT | NULL |
| price | INTEGER | NOT NULL CHECK (price > 0) |
| emoji / image_url | | NULL |
| tag | VARCHAR(20) | NULL, CHECK IN ('Bestseller','Spicy','Veg') |
| is_available | BOOLEAN | NOT NULL DEFAULT true (out-of-stock toggle) |
| spice_level | SMALLINT | DEFAULT 0 CHECK (0–3) |
| search_vector | TSVECTOR | generated column — see index below |
| deleted_at / created_at / updated_at | | per conventions |

Indexes:
- `idx_items_category (category_id)` — FK index.
- **Menu/dish search:** `CREATE INDEX idx_items_search ON menu_items USING GIN (search_vector)` plus trigger keeping `search_vector = to_tsvector('simple', name || ' ' || coalesce(tag,''))`. Cross-restaurant dish search joins to open restaurants.
- Partial: `idx_items_available ON menu_items(category_id) WHERE is_available AND deleted_at IS NULL`.

### modifiers (add-on catalogue) & menu_item_modifiers (M:N)
- `modifiers`: id PK, restaurant_id FK, name VARCHAR(80), price INTEGER CHECK (>0), is_active BOOLEAN. Index `(restaurant_id)`.
- `menu_item_modifiers`: item_id FK, modifier_id FK, composite PK. (Assumption: per-item add-on eligibility; the demo applies restaurant-wide addons — flagged as a refinement.)

### orders
| Column | Type | Constraints |
|---|---|---|
| id | BIGSERIAL | PK |
| code | VARCHAR(12) | NOT NULL UNIQUE (e.g. QB-8841, customer-facing) |
| customer_id | BIGINT | NOT NULL FK → users(id) |
| restaurant_id | BIGINT | NOT NULL FK → restaurants(id) |
| address_text | TEXT | NOT NULL (snapshot — immutable even if address row changes) |
| address_lat / address_lng | DOUBLE PRECISION | NULL |
| subtotal / discount / delivery_fee / tax / total | INTEGER | NOT NULL, total CHECK (> 0) |
| promo_code | VARCHAR(24) | NULL FK → promos(code) |
| payment_method | payment_method | NOT NULL |
| status | order_status | NOT NULL DEFAULT 'placed' |
| delivery_otp | VARCHAR(6) | NOT NULL (hashed in prod: otp_hash) |
| rider_payout | INTEGER | NULL |
| distance_km | NUMERIC(4,1) | NULL |
| **idempotency_key** | VARCHAR(80) | **NOT NULL UNIQUE** — dedup for POST /orders |
| scheduled_for | TIMESTAMPTZ | NULL |
| instructions | TEXT | NULL |
| reject_reason | TEXT | NULL |
| settled | BOOLEAN | NOT NULL DEFAULT false (COD cash handed over) |
| created_at / updated_at | | per conventions |

Indexes (hot paths):
- `idx_orders_customer (customer_id, created_at DESC)` — order history.
- `idx_orders_restaurant_status (restaurant_id, status, created_at DESC)` — partner kanban.
- `idx_orders_rider_status (rider_id, status)` — rider active job/history.
- Partial **active orders**: `CREATE INDEX idx_orders_active ON orders(status, created_at) WHERE status IN ('placed','accepted','preparing','ready','assigned','picked_up')` — admin live map & dispatch.
- `idx_orders_idem UNIQUE (idempotency_key)` — dedup (same as column UNIQUE).

### order_items
id PK; order_id FK NOT NULL ON DELETE CASCADE; menu_item_id FK NULL (NULL if item deleted — name snapshot kept); name VARCHAR(160) NOT NULL; unit_price INTEGER NOT NULL; qty SMALLINT CHECK (qty > 0); spice VARCHAR(10) NULL; addons JSONB NOT NULL DEFAULT '[]'; note TEXT NULL. Index `idx_order_items_order (order_id)`.

### order_status_history (order events)
id PK; order_id FK NOT NULL ON DELETE CASCADE; status order_status NOT NULL; actor_id BIGINT NULL FK → users(id); note TEXT NULL; created_at default. Index `(order_id, created_at)`. **Every WebSocket status event writes a row here first** (traceability: event ⇔ transition).

### payments
| Column | Type | Constraints |
|---|---|---|
| id | BIGSERIAL | PK |
| order_id | BIGINT | NOT NULL UNIQUE FK → orders (1:1) |
| method | payment_method | NOT NULL |
| status | payment_status | NOT NULL DEFAULT 'pending' |
| amount | INTEGER | NOT NULL |
| external_ref | VARCHAR(120) | UNIQUE NULL (gateway txn id) |
| **idempotency_key** | VARCHAR(80) | **NOT NULL UNIQUE** — webhook replay protection |
| refunded_amount | INTEGER | NOT NULL DEFAULT 0 |
| created_at / updated_at | | |

Index: `idx_payments_status (status)`; external_ref unique index is the webhook dedup lookup.

### deliveries (rider assignment, 1:1 with order when assigned)
id PK; order_id FK NOT NULL UNIQUE; rider_id FK NOT NULL → users(id); offered_at TIMESTAMPTZ; accepted_at TIMESTAMPTZ NULL; picked_up_at / delivered_at TIMESTAMPTZ NULL; payout INTEGER NOT NULL; proof_photo_url TEXT NULL; otp_verified BOOLEAN NOT NULL DEFAULT false; created_at/updated_at. Indexes: `(rider_id, delivered_at DESC)` earnings; partial `(order_id) WHERE delivered_at IS NULL` for active jobs.

### rider_locations (hot, ephemeral)
rider_id BIGINT PK/FK; lat/lng DOUBLE PRECISION NOT NULL; heading SMALLINT NULL; updated_at. **Production note:** authoritative source is Redis GEO (`GEOADD riders:<city>`); this table is a 1-per-rider last-known-position cache for persistence/replay. Upsert only, no history.

### rider_settlements & settlement_orders (COD cash-in-hand)
- `rider_settlements`: id PK; rider_id FK; amount INTEGER NOT NULL; method CHECK IN ('hub','bank'); created_at. Index `(rider_id, created_at DESC)`.
- `settlement_orders`: settlement_id FK, order_id FK, composite PK (M:N join of settled COD orders).

### reviews (dual rating, 1:1 with delivered order)
id PK; order_id FK NOT NULL UNIQUE; restaurant_stars SMALLINT CHECK (1–5); rider_stars SMALLINT CHECK (1–5); tip INTEGER NOT NULL DEFAULT 0; comment TEXT NULL; created_at. Index `(order_id)`. Restaurant `rating` denormalisation recomputed by trigger/worker.

### promos
code VARCHAR(24) PK; pct SMALLINT CHECK (1–50); max_discount INTEGER DEFAULT 300; active BOOLEAN DEFAULT true; expires_at TIMESTAMPTZ NULL; created_at.

### delivery_fee_zones
city VARCHAR(40) PK; fee INTEGER NOT NULL CHECK (>= 0); updated_at. (Admin zone override; NULL/absent row = restaurant default.)

### surge_rules
id PK; city VARCHAR(40) NOT NULL ('all' wildcard); multiplier NUMERIC(3,1) CHECK (1.0–3.0); is_active BOOLEAN; created_at/updated_at. Partial unique: only one active rule per city: `CREATE UNIQUE INDEX uniq_surge_active ON surge_rules(city) WHERE is_active`.

### support_tickets
id PK; code VARCHAR(12) UNIQUE (TK-1042); order_id FK NULL; customer_id FK; subject TEXT NOT NULL; amount INTEGER DEFAULT 0 (refund amount); status ticket_status DEFAULT 'open'; refunded BOOLEAN DEFAULT false; resolved_at TIMESTAMPTZ NULL; created_at/updated_at. Index `(status, created_at)`.

### notifications
id PK; user_id FK NOT NULL; channel CHECK IN ('push','sms','inapp'); title VARCHAR(120) NOT NULL; body TEXT; data JSONB NULL; read_at TIMESTAMPTZ NULL; created_at. Index `(user_id, created_at DESC)`, partial unread `(user_id) WHERE read_at IS NULL`.

### audit_logs
id PK; actor_id FK NULL; action VARCHAR(60) NOT NULL; detail TEXT; created_at. Index `(created_at DESC)`, `(action)`.

## Relationships summary
- users 1:1 rider_profiles; users 1:N addresses; users M:N restaurants (restaurant_staff).
- restaurants 1:N menu_categories 1:N menu_items; restaurants M:N modifiers (via restaurant_id) and items M:N modifiers (menu_item_modifiers).
- orders 1:N order_items; orders 1:N order_status_history; orders 1:1 payments; orders 1:1 deliveries (when assigned); orders 1:1 reviews (when delivered).
- rider_settlements M:N orders (settlement_orders).
- All FKs get indexes (listed above).

## Data-integrity flows
1. **Order creation:** single transaction inserts `orders` + `order_items` + first `order_status_history` row; unique `idempotency_key` — on conflict, return the existing order (dedup flow: SELECT by key → if found and <24h old, replay response).
2. **Payment webhook:** transaction updates `payments` + `orders` (if prepaid confirmation) guarded by unique `idempotency_key`/`external_ref`; replays are no-ops returning 200.
3. **Status transition:** app-level state machine (placed→accepted→preparing→ready→assigned→picked_up→delivered; placed→rejected; any pre-ready→cancelled by customer/admin) enforced in API, verified against `order_status_history`.
4. **COD settlement:** transaction marks `orders.settled=true` for the listed orders, decrements `rider_profiles.cash_in_hand`, inserts settlement + join rows.

## Assumptions (flagged)
- Money as integer PKR rupees (no paisa) — matches existing demo maths.
- Per-item modifier eligibility added as refinement over the demo's restaurant-wide addons.
- Single-currency, single-country (Pakistan); no multi-tenant pricing.