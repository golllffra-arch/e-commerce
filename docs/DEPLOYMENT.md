# Deployment Guide

## 1. Local development

```bash
npm install
cp .env.example .env   # fill JWT_SECRET
npm run db:migrate     # creates SQLite dev.db
npm run db:seed        # admin user + sample products
npm run dev            # http://localhost:3000
```

Admin login: `admin@dashaintees.com.np` / `Admin@12345` (change after first login —
or set `ADMIN_EMAIL`/`ADMIN_PASSWORD` in `.env` before seeding).

## 2. Production architecture

| Piece        | Recommended service        |
|--------------|----------------------------|
| Next.js app  | Vercel                     |
| PostgreSQL   | Neon (serverless Postgres) |
| Uploads      | Vercel Blob / Cloudinary   |
| Email (reset)| Resend / SendGrid          |

## 3. Switching from SQLite to PostgreSQL

1. Create a Neon (or any) Postgres database.
2. Update `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. `.env`: `DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"`
4. `npm run db:migrate` (creates the production schema), then `npm run db:seed`.

The schema already avoids SQLite-only features (lists stored as JSON strings,
statuses as plain strings), so no model changes are needed.

## 4. Environment variables (Vercel)

```
DATABASE_URL=postgresql://...            # Neon
JWT_SECRET=<long random string>          # openssl rand -hex 32
APP_URL=https://yourdomain.com

PAYMENT_ENV=prod                         # "dev" = sandbox (default), "prod" = live
KHALTI_SECRET_KEY=live_secret_key_...    # Khalti merchant panel
ESEWA_MERCHANT_CODE=...                  # eSewa merchant scd

ADMIN_EMAIL=...                          # only used by prisma seed
ADMIN_PASSWORD=...
```

> eSewa live: `https://esewa.com.np/epay/main` + status API. Khalti live:
> `https://pay.khalti.com`. Both are switched automatically by `PAYMENT_ENV`.

## 5. Deploying to Vercel

```bash
npm i -g vercel
vercel            # first deploy
vercel --prod
```

Add the env vars above in the Vercel dashboard (Settings → Environment Variables),
then run the migration once:

```bash
vercel build       # builds locally first if you want to catch errors
npx prisma migrate deploy   # against the production DATABASE_URL
vercel --prod
```

Set the `prisma` build command note: Vercel runs `prisma generate` automatically
if you add it to the `build` script:

```json
"build": "prisma generate && next build"
```

## 6. File uploads in production

The dev upload endpoint writes to `public/uploads` (local disk). On Vercel that
filesystem is ephemeral — replace `src/lib/uploads.ts` `saveDesignUpload` with:

- **Vercel Blob**: `@vercel/blob` → `put(filename, file, { access: "public" })`
- **Cloudinary**: unsigned/authenticated upload with your cloud name + key

Keep the same return contract: `{ url }` so nothing else changes.

## 7. Passwords & emails in production

- Reset emails: wire Resend/SendGrid in `/api/auth/forgot-password` (the dev
  route returns the link in the response body instead — never do that in prod).
- Optional SMS for order status: Integrate a provider like Sparrow SMS or
  TextIt Nepal, or keep WhatsApp Business manual updates.

## 8. Festival-season checklist (before launch)

1. Set real Khalti/eSewa keys, test a live Rs 1 payment each.
2. Test COD order → admin status flow end-to-end.
3. Seed/verify stock numbers; hide sold-out designs (`active=false`).
4. Run `npm run build` and confirm zero errors; smoke-test on mobile viewport.
5. Submit sitemap to Google Search Console; verify OG tags on the homepage.
6. Add your real product photos (replace `/products/*.svg` placeholder art).
7. Change the seeded admin password.
