# Meridian Hotel CRM

Hotel CRM built with Next.js 16, React 19, NextAuth, Prisma and PostgreSQL. The UI and API use the local `hotel-pj` database directly.

## Setup

```bash
npm install
cp .env.example .env
npx prisma generate
npm run admin:create
npm run dev
```

Required environment variables:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hotel-pj?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="a-long-random-secret"
```

Default development admin: `admin@meridian.local` / `changeme123`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before running `npm run admin:create` to use different credentials.

## Features

- Live overview metrics and charts from PostgreSQL
- Guest search and server-side pagination
- Customer 360 with stays, paid spend, loyalty, segmentation and interactions
- Guest and booking creation forms with validated writes
- Booking detail and manager/admin editing
- Complaint creation, escalation and resolution
- Booking and complaint ledgers with server-side filters
- Credentials login with `front_desk`, `manager` and `admin` roles
- Validated API writes; booking edits require `manager` or `admin`
- Staff management, password policy, account lockout and audit logs
- Guest editing, booking search and room-type availability checks
- Payment recording/refunds and complaint SLA management

## API

- `GET/POST /api/guests`
- `GET /api/guests/:id`
- `GET/POST /api/bookings`
- `GET/PATCH /api/bookings/:id`
- `GET/POST /api/interactions`
- `PATCH /api/interactions/:id`
- `GET /api/dashboard`
- `GET /api/reference-data`
- `GET /api/availability`
- `POST/PATCH /api/payments`
- `GET/POST/PATCH /api/staff`
- `GET /api/audit-logs`
- `GET /api/health` (public health check)

All API routes require an authenticated staff session.

## Verification

```bash
npm test
npm run test:e2e
npm run build
npm run db:backup
```

For an authenticated API smoke test, start the app and run:

```bash
npm run test:api
```

Manual SQL used to prepare the existing database is kept under `prisma/manual-migrations/`. The database was audited before constraints were added; migrations should not be rerun blindly against an already-migrated database.

To import the source CSV set into an empty database, place the six files in `data/` or set `DATA_DIR`, then run `npm run seed`.
