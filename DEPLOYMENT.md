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

## Database

The existing database was upgraded with the ordered scripts under `prisma/manual-migrations/`. Take a backup before applying any new script. The current scripts are one-time migrations and must not be rerun against an already-upgraded database.

Restore a custom-format backup into an empty database with PostgreSQL 18 `pg_restore`; always test restore in staging before relying on a backup.

For scheduled backups, run `npm run db:backup` from cron or the hosting
platform scheduler. Set `BACKUP_RETENTION_DAYS` only when automatic deletion of
older `hotel-pj-*.dump` files is intended. Copy backups to separate durable or
object storage; a backup stored only on the application host is not sufficient.

## Remaining external choices

Actual deployment needs a hosting target, domain/DNS access, a production PostgreSQL instance, and TLS configuration. Configure monitoring, scheduled backups, and secret rotation on that target.
