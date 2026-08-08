# The Household Ledger — Next.js Edition

A complete rebuild of the family finance app as a **single Next.js
application** — React frontend + API routes as the backend, one
codebase, one `npm run dev`. No microservices, no Eureka, no API
Gateway, no Kafka — Vercel doesn't run background services or message
brokers, so those pieces are gone entirely, replaced by direct database
queries.

**Stack:** Next.js 14 (App Router) · Prisma ORM · PostgreSQL · JWT auth
(`jsonwebtoken` + `bcryptjs`)

## Why Postgres, not SQLite

SQLite would be the simplest *local* setup, but Vercel's serverless
functions have an ephemeral, mostly-read-only filesystem — a SQLite file
written in one request may not exist in the next. Postgres works
identically in both places, so there's no "switch the database before
deploying" step. Get a free instance in about 2 minutes:

1. Go to **[neon.tech](https://neon.tech)** (or use Vercel's own Postgres
   integration once your project is deployed — either works identically)
2. Sign up, create a project, copy the connection string it gives you
3. Paste it into `DATABASE_URL` in your `.env` file

## Run it locally in VS Code

```bash
npm install
cp .env.example .env
# edit .env: paste your DATABASE_URL, set a JWT_SECRET
npx prisma migrate dev --name init    # creates all tables
npm run seed                          # creates the one admin account
npm run dev
```

Opens at `http://localhost:3000`. Log in with the seeded admin
(`admin@familyfinance.com` / `Admin@123` by default — override via
`ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` before seeding) or register a
new account from `/register` (always joins as `MEMBER`).

## Deploy to Vercel

1. Push this project to a GitHub repo
2. Go to [vercel.com/new](https://vercel.com/new), import the repo
3. Add environment variables in the Vercel project settings:
   - `DATABASE_URL` — your Neon (or Vercel Postgres) connection string
   - `JWT_SECRET` — a long random string (generate one with
     `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`)
4. Deploy. Vercel runs `npm install` (which runs `prisma generate` via
   `postinstall`) then `npm run build` automatically — no extra config
   needed.
5. **Before first use in production**, run the migration and seed once
   against your production database:
   ```bash
   DATABASE_URL="<your production connection string>" npx prisma migrate deploy
   DATABASE_URL="<your production connection string>" npm run seed
   ```
   (Run these from your own machine, pointed at the production
   database — Vercel doesn't run one-off scripts for you automatically.)

That's the entire deployment. No servers to provision, no Docker, no
service registry.

## What changed from the microservices version

| Old (Spring Boot) | New (Next.js) |
|---|---|
| 7 separate services + Eureka + Gateway | 1 app, file-based API routes |
| Kafka (transaction-events, finance-events) | Direct Prisma queries — no eventual consistency to reason about |
| CORS between services | None needed — frontend and API share one origin |
| JWT shared across services via config | Same JWT logic, now in `lib/auth.js` |
| MySQL | PostgreSQL (via Prisma) |
| Swagger per service + gateway aggregation | Not included — see note below |

**No Swagger/OpenAPI docs in this version.** The old project's multi-service
Swagger setup doesn't have a direct equivalent in a single Next.js app.
If you want API documentation, the simplest options are: annotate routes
with JSDoc and generate docs from that, or add a tool like `next-swagger-doc`.
Not included here since it wasn't part of this request — ask if you want
it added.

**Loan interest math is unchanged** — same reducing-balance EMI formula,
ported directly from the old `LoanService.java` to `lib/loanMath.js`.

## Project structure

```
app/
  layout.js, page.js          root layout + redirect
  providers.jsx                AuthProvider + HouseholdProvider wrapper
  globals.css                  design system (same "Household Ledger" tokens)
  login/, register/            public auth pages
  (app)/                       route group - protected pages, shared sidebar layout
    dashboard/, family/, transactions/, finance/, reports/
  api/                         backend - one route.js per endpoint
    auth/, family/, transactions/, finance/, loans/, reports/
lib/                            SERVER-ONLY - Prisma client, JWT/auth helpers, EMI math
components/                     Sidebar, Stamp, EmptyState, LoanCard
context/                        AuthContext, HouseholdContext (client-side)
utils/                          apiClient (fetch wrapper), endpoints, format, emi
prisma/
  schema.prisma                 database schema
  seed.js                       creates the one admin account
```

**Important:** `lib/` is server-only (imports Prisma, which can't run in
the browser). `utils/` is client-safe (fetch-based API calls). Don't mix
these up if you add new code.
