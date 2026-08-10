# Production deployment

## Required environment

- `DATABASE_URL`: production PostgreSQL connection string with TLS enabled
- `NEXTAUTH_URL`: public HTTPS origin
- `NEXTAUTH_SECRET`: unique 32-byte-or-longer secret
- `NODE_ENV=production`

Do not reuse local database credentials or the local `.env` file.

## Verification before deploy

```bash
npm ci
npx prisma generate
npm test
npm run test:e2e
npm run build
npm run db:backup
npm run db:backup:verify
```

## Docker

```bash
docker build -t meridian-hotel-crm .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL="$DATABASE_URL" \
  -e NEXTAUTH_URL="$NEXTAUTH_URL" \
  -e NEXTAUTH_SECRET="$NEXTAUTH_SECRET" \
  meridian-hotel-crm
```

Verify `GET /api/health` returns HTTP 200 after deployment.
The image also contains a Docker `HEALTHCHECK` that calls this endpoint every 30 seconds.

```bash
npm run health:check -- https://your-domain.example/api/health
```

Run the container behind a reverse proxy or managed load balancer. Terminate HTTPS
there, enable HSTS only after HTTPS and every intended subdomain are confirmed,
limit request sizes, add IP-based rate limiting for login traffic, and preserve
the forwarding headers required by `NEXTAUTH_URL`.

## Cloudflare Workers (OpenNext)

The repository contains `wrangler.jsonc`, `open-next.config.ts`, an Edge
compatibility `middleware.ts`, and a PostgreSQL driver adapter for Workers.
Use these Cloudflare Builds settings:

```text
Build command:  npm run cf:build
Deploy command: npx wrangler deploy
Root directory: /
```

Do not use `npm run build` as the Cloudflare build command: that only creates
the regular `.next` output. `npm run cf:build` creates the deployable
`.open-next/worker.js` bundle used by Wrangler.

Configure these as encrypted Worker secrets/variables:

```text
DATABASE_URL
NEXTAUTH_SECRET
NEXTAUTH_URL=https://<worker-or-custom-domain>
```

The local `localhost:5432/hotel-pj` URL cannot be reached from Cloudflare.
Use a TLS-enabled PostgreSQL database reachable from Workers, or configure
Cloudflare Hyperdrive and provide its PostgreSQL connection URL. Never commit
these values. The application uses Prisma's `pg` driver adapter and Wrangler's
`nodejs_compat` flag for Worker database access.

Before pushing a deployment change, verify the Cloudflare artifact locally:

```bash
npm run cf:build
npx wrangler deploy --dry-run
```

R2 incremental caching is not configured because the current application does
not use ISR. Add it later if cached/revalidated server-rendered pages are
introduced.

## Database

The existing database was upgraded with the ordered scripts under `prisma/manual-migrations/`. Take a backup before applying any new script. The current scripts are one-time migrations and must not be rerun against an already-upgraded database.

Restore a custom-format backup into an empty database with PostgreSQL 18 `pg_restore`; always test restore in staging before relying on a backup.

For scheduled backups, run `npm run db:backup` from cron or the hosting
platform scheduler. Set `BACKUP_RETENTION_DAYS` only when automatic deletion of
older `hotel-pj-*.dump` files is intended. Copy backups to separate durable or
object storage; a backup stored only on the application host is not sufficient.

## Remaining external choices

Actual deployment needs a hosting target, domain/DNS access, a production PostgreSQL instance, and TLS configuration. Configure monitoring, scheduled backups, and secret rotation on that target.
