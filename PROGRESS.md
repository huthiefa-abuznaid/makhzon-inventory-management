# Project 03 — Makhzon | مخزون

## Task 01 — Setup and database

Status: DONE. The project has a dedicated local PostgreSQL cluster bound to `127.0.0.1:55432`, separate empty development and test databases, Prisma schema/client, an applied initial migration, local-only credentials in ignored `.env`, and SQL constraints for stock and movement consistency. No unrelated PostgreSQL database was modified.

## Task 02 — Responsive interface

Status: DONE. English/Arabic, RTL/LTR, light/dark/system themes, responsive shell, dashboard, product/category/stock/alert pages, and settings are implemented. The original demonstration fixtures remain read-only test fixtures only; production pages use database-backed APIs.

## Task 03 — Local inventory application

Status: IMPLEMENTED. Product/category APIs and UI mutations, soft deletion where stock history exists, server-side search/filter/sort/pagination, dashboard aggregation, low-stock alerts, and serializable/idempotent stock movements are in place. No authentication or deployment is configured.

## Verification

- Prisma validation and Client generation: passed.
- Development migration applied; migration status up to date.
- Isolated database integration tests: 5 passed; test rows are cleaned up.
- Regular Vitest suite: 6 passed.
- ESLint: passed.
- Production build: passed.
- Browser CRUD smoke test: category and zero-stock product created and deleted; development inventory is empty afterward.
- Browser layout: 360, 390, 768, 1024, 1440, and 1920 px checked across the five data pages and settings; no horizontal page overflow. RTL/LTR, dark theme, and mobile navigation checked.
