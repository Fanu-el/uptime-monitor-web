# Echo Web

Echo Web is the Next.js dashboard and public status site. The web process runs locally; the Go API and Postgres run in Docker from the `uptime-monitor-api` repository.

## Run locally

Start the backend first, then from this directory:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

The development server listens at <http://localhost:2324>. Set `NEXT_PUBLIC_API_URL` in `.env.local` if the Go API is not at `http://localhost:3798`.

Build a production bundle with:

```powershell
npm run build
```

## Pages

- `/` — administrator sign-in and the authenticated overview dashboard. The overview summarizes fleet health, 24-hour and 30-day availability, recent response times, and incidents; it does not contain the monitor inventory.
- `/monitors` — create, search, edit, pause, resume, and delete monitors.
- `/incidents` — incident timeline across all monitors.
- `/status` — public, read-only status for monitors published by the administrator.
- `/status/{tenant-slug}` — public status page scoped to one tenant.
- `/admin` — super-admin platform dashboard with fleet health, outages, tenant activity, and read-only service status.
- `/admin/tenants` — separate super-admin page for tenant provisioning and activation/suspension.
- `/settings` — tenant-owned Telegram notification settings.
- `/team` — tenant-admin member account management.
- `/profile` — configure the signed-in user's Telegram ID for outage and recovery alerts.
- `/telegram/authorize/{code}` — one-time browser sign-in to link an Echo tenant account to its Telegram bot chat.

The authenticated pages use the Go API’s database-backed HttpOnly session cookie. Tenant administrators only see their own monitors. The platform super administrator manages tenants and can inspect all monitors read-only. The browser sends credentials to the API using `fetch` with `credentials: "include"`.

## UI architecture

- Next.js App Router separates each product area into its own route.
- TanStack React Query handles server state, refreshes, and cache invalidation.
- React Hook Form and Zod validate monitor configuration.
- Shared UI primitives live in `src/components/ui`; workspace navigation and the authenticated route gate live in `src/components/workspace`.
- The code-level design token source is [`src/app/tokens.css`](./src/app/tokens.css); the component and usage guide is [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md).

Tenant admins can include a teammate's Telegram user ID when creating their account. Monitor alerts go to the configured IDs of all active tenant users. Send `/start` to the tenant bot to see your ID; `/profile` is where each user sets their own alert destination.

## Environment

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3798` | Browser-visible API base URL |
