# Deliverable 2 — REST & WebSocket API Architecture

Base: `https://api.freshfleet.pk/v1`. JSON only. Auth: `Authorization: Bearer <access JWT>` (15 min) + `refresh_token` httpOnly cookie (7 days, rotating, stored hashed in `refresh_tokens`). Every error: `{ "error": { "code", "message" } }` with correct HTTP status. Every success: `{ "data": ... }`.

RBAC roles: `C` customer, `O` restaurant owner/staff, `R` rider, `A` admin, `—` public.

## Auth & users
| Method | Path | Purpose | Auth | RBAC |
|---|---|---|---|---|
| POST | /auth/otp/request | Send OTP to phone (customers) | — | — |
| POST | /auth/otp/verify | Verify OTP → tokens | — | — |
| POST | /auth/login | Password login (staff/riders/admin) | — | — |
| POST | /auth/refresh | Rotate refresh → new access pair | refresh cookie | any |
| POST | /auth/logout | Revoke refresh row | JWT | any |
| GET | /me | Profile + role-scoped extras | JWT | any |
| PATCH | /me | Update name/email | JWT | any |
| GET | /me/addresses | List addresses | JWT | C |
| POST | /me/addresses | Add address `{label,text,lat?,lng?}` | JWT | C |
| DELETE | /me/addresses/:id | Soft-delete own address (ownership check) | JWT | C |

Rate limits (per IP + per identity): OTP request 3/hour; login 5/15min; refresh 30/hour; public restaurant browse 120/min.

## Restaurants & menu (public browse)
| Method | Path | Purpose | Auth | RBAC |
|---|---|---|---|---|
| GET | /restaurants?city=&cuisine=&q=&featured=&page= | Open restaurants; `q` does dish search | — | — |
| GET | /restaurants/:id | Detail + menu grouped by category | — | — |
| GET | /restaurants/:id/items/:itemId | Item + eligible modifiers | — | — |

## Restaurant partner (owner dashboard)
| Method | Path | Body | RBAC |
|---|---|---|---|
| GET | /partner/orders?status= | — | O (own restaurant only) |
| POST | /partner/orders/:id/accept | — | O |
| POST | /partner/orders/:id/reject | `{reason}` | O |
| POST | /partner/orders/:id/status | `{status:'preparing'\|'ready'}` | O |
| PATCH | /partner/store | `{isOpen?, prepMinutes?}` | O |
| GET/POST | /partner/categories | `{name,sort?}` | O |
| POST/PATCH/DELETE | /partner/items[/:id] | `{name,price,emoji?,tag?,categoryId}` | O |
| POST | /partner/items/:id/availability | `{available}` | O |
| GET/PUT | /partner/modifiers | `{name,price}` / `{itemIds[]}` | O |
| GET | /partner/analytics?range=7d | revenue by day, top items, AOV | O |
| GET | /partner/payouts | per-order share after commission | O |

Authorisation rule: every `/partner/*` route resolves `restaurant_id` from the JWT's staff mapping (`restaurant_staff`) — IDOR prevented by construction.

## Customer ordering
| Method | Path | Body | RBAC |
|---|---|---|---|
| GET | /promos/validate?code=&subtotal= | `{valid,pct,maxDiscount}` | C |
| POST | /orders | `{restaurantId,items:[{itemId,qty,spice?,modifierIds[],note?}],addressId,promoCode?,paymentMethod,scheduledFor?,instructions?,idempotencyKey}` → 201 `{data:order}`; replay returns same order | C |
| GET | /orders | Own history, paginated `?cursor=` | C |
| GET | /orders/:id | Own order + status history | C |
| POST | /orders/:id/cancel | Only while `placed/accepted` | C |
| POST | /orders/:id/review | `{restaurantStars,riderStars,tip?,comment?}` — delivered only | C |
| POST | /orders/:id/chat | In-app masked message | C / R (same order) |

Server recomputes all money (prices, promo, zone fee, surge, tax) — client totals are advisory only. Idempotency: `Idempotency-Key` header or body key; unique index dedups; 24h replay window.

## Rider
| Method | Path | Body | RBAC |
|---|---|---|---|
| POST | /rider/status | `{online}` | R |
| GET | /rider/offers | Active offers w/ payout preview, distance | R |
| POST | /rider/offers/:orderId/accept | — | R (atomic claim: `UPDATE deliveries SET rider_id=... WHERE order_id=? AND rider_id IS NULL` — one winner) |
| POST | /rider/offers/:orderId/decline | — | R |
| POST | /rider/location | `{lat,lng,heading?}` (also via WS) | R |
| POST | /rider/jobs/:id/pickup | — | R (assigned job) |
| POST | /rider/jobs/:id/proof | `{photoUrl}` (pre-signed S3 upload) | R |
| POST | /rider/jobs/:id/complete | `{otp}` — verifies hashed OTP, requires proof | R |
| GET | /rider/earnings?range=today\|week | payouts, tips, trips | R |
| GET | /rider/cash | Unsettled COD orders + total | R |
| POST | /rider/cash/settle | `{orderIds[]}` → settlement record | R |

## Admin
| Method | Path | Body | RBAC |
|---|---|---|---|
| GET | /admin/overview | KPIs, funnel counts, live map snapshot | A |
| GET | /admin/restaurants /riders | Lists + status | A |
| POST | /admin/restaurants/:id/approve /suspend | — | A |
| PUT | /admin/restaurants/:id/commission | `{pct}` | A |
| PUT | /admin/zones/:city | `{fee}` (null clears) | A |
| PUT | /admin/surge | `{city,multiplier,active}` | A |
| POST/GET | /admin/promos | `{code,pct,maxDiscount?}` | A |
| PUT | /admin/restaurants/:id/featured | `{featured}` | A |
| GET | /admin/tickets?status= | — | A |
| POST | /admin/tickets/:id/resolve | `{refund:boolean}` | A |
| GET | /admin/audit | Audit log, paginated | A |

## Payments (gateway-facing)
| Method | Path | RBAC |
|---|---|---|
| POST | /payments/intent | C — creates gateway intent for prepaid orders |
| POST | /payments/webhook/:gateway | — (signature-verified) — idempotent via `payments.idempotency_key`/`external_ref`; updates payment + order in one transaction |

## WebSocket channels (Socket.io)
Auth: JWT in handshake `auth.token`; server joins rooms by role. All events carry `{v:1, at: ISO8601, ...}`.

| Channel (room) | Event | Payload |
|---|---|---|
| `restaurant:{restaurantId}` | `order:new` | `{orderId, code, items:[{name,qty,unitPrice,spice?,addons[],note?}], subtotal, fee, tax, total, paymentMethod, instructions?, placedAt}` |
| `restaurant:{id}` / `customer:{userId}` / `admin` | `order:status` | `{orderId, code, from, to, at, rider?:{id,name,bike}}` — `to` ∈ order_status enum; mirrors `order_status_history` |
| `rider:{riderId}` | `offer:new` | `{orderId, code, restaurantName, dropAddress, distanceKm, payout, isCod, expiresAt}` |
| `rider:{riderId}` | `offer:expire` | `{orderId}` |
| `admin` / `customer:{userId}` | `rider:location` | `{orderId, riderId, lat, lng, heading?, updatedAt}` (throttled to 1/3s per rider; admin gets city-scoped batch every 3s) |
| `customer:{userId}` | `order:eta` | `{orderId, etaMinutes}` |
| `admin` | `metrics:update` | `{gmv, activeOrders, onlineRiders, openTickets}` (10s tick) |

**Traceability:** each `order:status` event is emitted only after the matching `order_status_history` row commits (transactional outbox: events written to an `outbox` table in the same transaction, relayed by worker — no lost events on crash).

**Reconnection / missed events:**
1. Client stores last `at` per channel; on reconnect sends `socket.emit('sync', {since})`.
2. Server replays from `order_status_history` / `outbox` since timestamp (orders are the source of truth, events are replayable).
3. Fallback: on `order:status` gap detection, client refetches `GET /orders/:id`. No polling loops anywhere; only the 10s admin metrics tick and rider-location batching.

## Shared types
`packages/shared` exports TypeScript types (`OrderStatus`, `OrderEvent`, `ApiError`, WS payload interfaces) consumed by `apps/api` (NestJS DTOs) and `apps/web` — single source of truth, zod schemas compiled for runtime validation on both sides.