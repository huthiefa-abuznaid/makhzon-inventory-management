# Makhzon | مخزون

Arabic and English inventory manager for tracking products, stock movements and low-stock alerts.

![Dashboard](docs/screenshots/main.png)

*Dashboard preview with sample data.*

## Local setup

Create a dedicated PostgreSQL database. Copy `.env.example` to `.env` and set `DATABASE_URL` to that database. Never point it at an unrelated database.

```powershell
npm install
npm run prisma:generate
npx prisma migrate deploy
npm run dev -- --hostname 127.0.0.1 --port 3002
```

Open [http://127.0.0.1:3002](http://127.0.0.1:3002). If port 3002 is already in use, choose another local port, such as 3003.

The database contains no demonstration inventory. There is no seed command. Product, category, and stock movement changes are persisted in PostgreSQL. Product deletions preserve movement history by archiving products that have stock or movement records.

## Pages and API

- `/` — Database-derived dashboard, charts, inventory values, and alerts.
- `/products` — Search, filters, sorting, pagination, product details, create, update, and delete/archive.
- `/categories` — Category list, create, update, and guarded deletion.
- `/stock` — Searchable movement history and transactional IN/OUT/ADJUSTMENT entry.
- `/alerts` — Low/out-of-stock filters and restocking.
- `/settings` — Language, theme, sidebar, density, and product display preferences.

JSON endpoints are under `/api/products`, `/api/categories`, `/api/stock-movements`, `/api/alerts`, and `/api/dashboard`. Request validation is server-side. Stock changes use serializable transactions, concurrency retries, database constraints, and an `Idempotency-Key`. Historical movements cannot be cascade-deleted.

## Project structure

- `src/app` — App Router pages and API handlers.
- `src/components` — Interface and layout components.
- `src/context`, `src/hooks`, `src/i18n` — Preferences, hooks, and English/Arabic strings.
- `src/lib` — Currency, API validation/response, Prisma client, and inventory services.
- `prisma` — Schema and SQL migrations, including quantity and movement constraints.
- `src/tests` — UI/utilities and isolated database integration tests.

## Verification

```powershell
npm run prisma:validate
npm run prisma:generate
npm test
npm run test:db
npm run lint
npm run build
```

`npm run test:db` only targets the dedicated local `makhzon_test` database and deploys migrations without resetting it. The regular `npm test` suite excludes database integration tests so it cannot write to development data.
