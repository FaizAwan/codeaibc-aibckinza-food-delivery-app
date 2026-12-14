# Deliverable 3 — Monorepo Structure

Tooling: **pnpm workspaces + Turborepo**. Node 20, TypeScript everywhere. The existing static demo is preserved and migrated into `apps/web` so it keeps working during the transition.

```
quickbite/
├── apps/
│   ├── web/                     # Customer + role dashboards (current front-end)
│   │   ├── index.html           # ← current index.html (demo shell)
│   │   ├── css/style.css        # ← current css/style.css (design tokens live here)
│   │   ├── js/                  # ← current js/ (data.js, store.js, views/, app.js)
│   │   └── src/                 # NEW: progressively migrated TS/Vite app
│   │       ├── pages/           # customer, restaurant, rider, admin
│   │       ├── components/      # design-system components (cards, tables, drawers)
│   │       └── lib/             # api client, ws client, types re-export
│   └── api/                     # NestJS backend (production)
│       ├── src/
│       │   ├── auth/            # JWT + refresh rotation, OTP, guards, RBAC decorator
│       │   ├── restaurants/     # partner + public menu endpoints
│       │   ├── orders/          # state machine, idempotent creation, totals engine
│       │   ├── payments/        # gateway intents + signed idempotent webhooks
│       │   ├── delivery/        # dispatch, offers, rider jobs, proof/OTP
│       │   ├── admin/           # oversight, pricing, promos, tickets
│       │   ├── realtime/        # Socket.io gateway + outbox relay
│       │   └── common/          # filters, interceptors, rate-limit config
│       ├── test/                # e2e (supertest) + unit (jest)
│       └── prisma/              # schema.prisma mirroring docs/schema-design.md
├── packages/
│   ├── shared/                  # zod schemas + TS types shared by api & web
│   │   └── src/{order,menu,user,events}.ts
│   ├── config/                  # eslint, tsconfig, tailwind preset
│   └── ui/                      # (later) shared component library extracted from web
├── database/
│   ├── schema.sql               # ← current file, extended per docs/schema-design.md
│   ├── seed.sql                 # demo data (from js/data.js, SQL form)
│   └── migrations/              # prisma migrations (source of truth after Module A)
├── docs/
│   ├── schema-design.md         # Deliverable 1
│   ├── api-design.md            # Deliverable 2
│   ├── monorepo.md              # this file
│   └── rbac.md                  # (Module A) generated RBAC matrix
├── turbo.json
├── package.json                 # workspaces, scripts: dev / build / test / db:migrate
├── .env.example                 # DATABASE_URL, JWT_SECRET, REDIS_URL, gateway keys (placeholders)
└── README.md                    # ← current README, updated with monorepo setup
```

## Migration mapping (current → new)
| Current file | Destination |
|---|---|
| index.html | apps/web/index.html |
| css/style.css | apps/web/css/style.css (tokens later extracted to packages/config tailwind preset) |
| js/data.js | apps/web/js/data.js (demo) + database/seed.sql (SQL equivalent) |
| js/store.js | apps/web/js/store.js now; its state machine logic reimplemented server-side in apps/api/src/orders; web store becomes a thin WS + REST cache |
| js/views/*.js | apps/web/js/views/*.js now; migrated per-page into apps/web/src/pages |
| js/app.js | apps/web/src/app (router + shell) |
| database/schema.sql | database/schema.sql, superseded by prisma migrations |
| README.md | root README.md |

## Migration strategy
Phase 1 (Module A onward): stand up `apps/api` against the extended schema; `apps/web` keeps the localStorage demo but swaps `Store` calls for the API client behind a feature flag (`VITE_API_MODE`). Phase 2: seed data moves to `database/seed.sql`; demo mode retained as offline fallback. Phase 3: views migrate to TypeScript pages consuming `packages/shared` types; `js/store.js` retired once WS state sync is live.