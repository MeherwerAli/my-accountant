# Accounts Portal

Production-ready full-stack web app for managing cash/official payments, receivables, payables, salaries, and reporting.

## Stack
- Backend: Node.js, TypeScript, Express, Prisma (PostgreSQL), Zod, JWT auth (access + refresh)
- Frontend: React + TypeScript (Vite) with Mantine UI, Recharts
- Exports: CSV (csv-stringify) + PDF (pdfkit)
- Local/dev: docker-compose (postgres + backend + frontend)

## Repository structure
- backend/ – Express API, Prisma schema, seed, Dockerfile
- frontend/ – React app, Vite config, Dockerfile
- docker-compose.yml – local stack
- docs/screenshots – placeholders for UI captures

## Running locally (without Docker)
1) Install dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```
2) Start Postgres (or use Docker) and update `backend/.env` from `.env.example`.
3) Apply database schema & seed
```bash
cd backend
npx prisma migrate dev --name init
npm run prisma:seed
```
4) Run dev servers
```bash
npm run dev        # backend on http://localhost:4000
cd ../frontend
npm run dev        # frontend on http://localhost:5173
```

## Running with Docker Compose
```bash
docker-compose up --build
```
Services:
- postgres:5432
- backend:4000 (runs migrations on start)
- frontend:5173 (serves built static app)

## Testing
- Backend: `cd backend && npm test` (coverage: `npm run test:cov`)
- Frontend: `cd frontend && npm test` (coverage: `npm run test:cov`)

## Environment
- backend/.env.example – API secrets, DB connection, admin seed creds
- frontend/.env.example – `VITE_API_URL` pointing to API (defaults to `http://localhost:4000/api`)

## Authentication & roles
- Login: `POST /api/auth/login` (email/password) -> access & refresh tokens
- Refresh: `POST /api/auth/refresh`
- Logout: `POST /api/auth/logout`
- Roles: ADMIN, ACCOUNTANT (write), VIEWER (read-only enforced for mutating routes)
- Seed admin: `admin@example.com` / `ChangeMe123!` (override via env)

## Core API routes
- /api/cash-payments (CRUD, filters, totals)
- /api/official-payments (CRUD, tax totals)
- /api/invoices, /api/invoices/:id/line-items, /api/invoices/:id/allocations
- /api/vendor-bills, /api/vendor-payments, /api/vendor-allocations
- /api/employees, /api/salaries/due, /api/salaries/payments, /api/salaries/advances
- /api/clients, /api/vendors, /api/categories, /api/projects, /api/tags
- /api/reports/* (cash, official CSV/PDF, receivables aging CSV, payables aging CSV, salary)
- /api/dashboard/summary

All list endpoints support pagination & sorting (`page`, `pageSize`, `sortBy`, `sortOrder`) and the shared filter model (`startDate`, `endDate`, `datePreset`, `partyIds`, `categoryIds`, `projectIds`, `tagIds`).

## Filters (applied everywhere in UI)
- Date filter: start/end + presets (Today, This Week, This Month, Last Month, This Year)
- Party filter: multi-select clients/vendors/employees
- Category/context: categories, projects, tags (multi-select)
- Filters sync to URL query params and drive lists, totals, and exports.

## Data integrity highlights
- Money uses PostgreSQL numeric
- Tax amounts auto-computed server-side but validated
- Soft delete on primary financial records (cash, official, invoices, vendor bills)
- Allocation rules prevent overpayments for invoices and vendor bills
- Salary advances applied FIFO against dues; dashboard shows due/paid/advances
- Audit log captures create/update/delete for financial entities

## Exports & docs
- Official tax report: CSV `/api/reports/official/csv`, PDF `/api/reports/official/pdf`
- Aging reports: `/api/reports/receivables/csv`, `/api/reports/payables/csv`
- Salary report: `/api/reports/salary`
- OpenAPI docs served at `/api/docs`

## Screenshots
Place real screenshots in `docs/screenshots` (see `PLACEHOLDERS.md` for expected files).

## Production build steps
- Backend image: `docker build ./backend` (runs `npm run build`, `prisma generate`)
- Frontend image: `docker build ./frontend --build-arg VITE_API_URL=http://<api>/api`
- Run migrations: `npx prisma migrate deploy` before starting the API
- Seed (optional): `npm run prisma:seed`
