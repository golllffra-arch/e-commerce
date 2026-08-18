# DashainTees 🪁🪔

E-commerce for a Nepali custom t-shirt printing business — festival-themed
(Dashain + Tihar) tees, sold only in Kathmandu / Bhaktapur / Lalitpur.

## Stack

- **Next.js 16** (App Router) + React 19 + Tailwind CSS v4
- **PostgreSQL + Prisma** (SQLite for zero-setup local dev — same schema)
- Custom **JWT auth** (jose + bcryptjs, httpOnly cookie), guest carts with
  merge-on-login
- **Fabric.js** in-browser design tool with t-shirt mockup
- **eSewa + Khalti** sandbox integrations, **COD** default
- Zod validation, magic-byte upload checks, rate-limited auth endpoints

## Quick start

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

- Store: http://localhost:3000
- Admin: http://localhost:3000/admin — `admin@dashaintees.com.np` / `Admin@12345`
- Docs: `docs/ARCHITECTURE.md` (schema, API, flows), `docs/DEPLOYMENT.md` (prod)

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | dev server |
| `npm run build` / `start` | production build / serve |
| `npm run typecheck` | tsc |
| `npm run lint` | eslint |
| `npm run db:migrate` | prisma migrate dev |
| `npm run db:seed` | admin + sample products |
| `npm run db:studio` | prisma studio |

## Payment sandboxes

Set `PAYMENT_ENV=dev` (default) with:
- `KHALTI_SECRET_KEY` — secret from the Khalti dev console
- `ESEWA_MERCHANT_CODE` — sandbox merchant code (e.g. `EPAYTEST`)

Both verify payments server-side before confirming an order.
