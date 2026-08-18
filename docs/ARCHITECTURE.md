# Dashain & Tihar T-Shirts — Architecture

Full-stack e-commerce for a Nepali custom t-shirt printing business.
Seasonal niche: Dashain + Tihar festival t-shirts, sold only in
Kathmandu / Bhaktapur / Lalitpur.

## Tech Stack (final)

| Layer        | Choice                                   | Why |
|--------------|------------------------------------------|-----|
| Frontend     | Next.js 16 (App Router) + React 19 + Tailwind v4 | One codebase, SSR for SEO ("Dashain t-shirt Nepal"), Vercel-ready |
| Backend      | Next.js API route handlers               | Same process as frontend, zero extra ops |
| Database     | PostgreSQL (Prisma ORM)                  | Relational fit for orders/items/inventory |
| Dev DB       | SQLite (same Prisma schema, swap `provider`) | Zero-setup local dev; switch to Postgres for deploy |
| Auth         | Custom JWT (jose, HS256) + bcryptjs, httpOnly cookie | Full control, no NextAuth config burden |
| Payments     | COD (default) + eSewa + Khalti (sandbox/prod via env) | Both popular Nepali gateways |
| Design tool  | Fabric.js (canvas)                       | Text/image, drag/resize/rotate, t-shirt mockup |
| State        | Zustand (client) + server-side cart (guest cookie) | Cart persists for guests and logged-in users |
| Validation   | Zod                                     | Schema validation on every API boundary |
| Storage      | Local disk `public/uploads` (dev)        | Swap to Vercel Blob / Cloudinary for prod |
| Hosting      | Vercel + Neon Postgres                  | Free tier, auto SSL, zero server admin |

## Folder structure

```
src/
  app/
    page.tsx                 # Homepage (hero, urgency, collections)
    products/                # Catalog (filters)
    products/[slug]/         # Product detail + reviews
    design-tool/             # In-browser design canvas
    cart/                    # Cart page
    checkout/                # Checkout (city locked to 3)
    orders/[id]/             # Confirmation + tracking
    account/                 # Dashboard: login, register, orders, addresses
    admin/                   # Admin panel (orders, products, stats)
    api/                     # Route handlers (REST)
  components/                # UI + feature components
  lib/                       # prisma, auth, payments, uploads, utils
  store/                     # zustand stores (cart, auth)
  proxy.ts                   # Route guard (admin, account)
prisma/
  schema.prisma
  seed.ts                    # Admin user + sample festival products
public/
  products/                  # Seed product art (SVG)
  uploads/                   # Customer design uploads (gitignored)
docs/
  ARCHITECTURE.md
  DEPLOYMENT.md
```

## Database schema (Prisma)

- **User** — name, email (unique, opt.), phone (unique, opt.), passwordHash,
  role (`CUSTOMER` | `ADMIN`), resetToken + expiry
- **Address** — saved addresses per user (label, name, phone, city, street)
- **Product** — slug, title, description, category (`DASHAIN|TIHAR|BOTH`),
  price (NPR), comparePrice, colors[], sizes[], images[], stock,
  featured, active
- **Review** — rating 1-5 + comment, unique per (product, user)
- **Cart** — one per user OR per guestId cookie
- **CartItem** — STOCK (links product) or CUSTOM (snapshot: title,
  designImage, designNotes, designMeta JSON, size, color, qty, unitPrice)
- **Order** — orderNumber, customer snapshot (name, phone, email, city,
  street), paymentMethod (`COD|ESEWA|KHALTI`), paymentStatus
  (`PENDING|PAID|FAILED|REFUNDED`), orderStatus
  (`PENDING_PAYMENT|RECEIVED|PRINTING|SHIPPED|DELIVERED|CANCELLED`),
  subtotal/deliveryFee/total, gatewayRef, statusHistory JSON
- **OrderItem** — snapshot of each item (incl. custom design data)

Cities are **not** a table — a locked constant (`CITIES` in
`src/lib/constants.ts`): Kathmandu, Bhaktapur, Lalitpur. Delivery fees:
100 / 120 / 100 NPR. Free delivery above NPR 2,500. Zod rejects any other
city at checkout.

## API surface (REST)

### Auth
| Method | Route | Notes |
|---|---|---|
| POST | /api/auth/register | email+password (+phone), rate-limited, sets session + merges guest cart |
| POST | /api/auth/login | rate-limited, merges guest cart |
| POST | /api/auth/logout | clears session |
| GET | /api/auth/me | current user from cookie |
| POST | /api/auth/forgot-password | issues reset token (dev: returns it in body) |
| POST | /api/auth/reset-password | token + new password |

### Catalog
| Method | Route | Notes |
|---|---|---|
| GET | /api/products | filters: category, size, price, sort, q, featured |
| GET | /api/products/[slug] | detail incl. reviews |
| POST | /api/products/[slug]/reviews | logged-in, 1 per user |
| POST | /api/products | admin create |
| PATCH | /api/products/[id] | admin update |
| DELETE | /api/products/[id] | admin delete |

### Cart (server-side, guest cookie or session)
| Method | Route | Notes |
|---|---|---|
| GET | /api/cart | items + totals + city eligibility |
| POST | /api/cart/items | add STOCK or CUSTOM item |
| PATCH | /api/cart/items/[id] | quantity |
| DELETE | /api/cart/items/[id] | remove |

### Checkout & orders
| Method | Route | Notes |
|---|---|---|
| POST | /api/orders | create order from cart; city validated; COD → RECEIVED; online → PENDING_PAYMENT |
| GET | /api/orders/mine | user's orders |
| GET | /api/orders/[id] | order + tracking (owner, admin, or guest via order number+phone) |
| POST | /api/orders/[id]/reorder | re-add items to cart |

### Payments
| Method | Route | Notes |
|---|---|---|
| POST | /api/payments/esewa/initiate | returns hidden-form fields for eSewa redirect |
| GET | /api/payments/esewa/verify | eSewa return hook → verify → redirect to order |
| POST | /api/payments/khalti/initiate | server calls Khalti EPayment, returns payment_url |
| GET | /api/payments/khalti/verify | Khalti return hook → lookup → redirect to order |

### Uploads
| Method | Route | Notes |
|---|---|---|
| POST | /api/uploads | JPG/PNG/WebP ≤10MB (magic-byte checked), stored under /uploads |

### Admin
| Method | Route | Notes |
|---|---|---|
| GET | /api/admin/orders | queue w/ filters by status |
| PATCH | /api/admin/orders/[id]/status | advance status, restores stock on cancel |
| GET | /api/admin/stats | revenue, order counts by status, top products (date range) |

## Key flows

1. **Guest cart → checkout**: `guest_id` cookie (1y, httpOnly). Add item →
   cart row keyed by guestId. Checkout reads the same cart. No account needed.
2. **Merge on login**: after successful login/register, guest cart items are
   merged into the user's cart (same product+size+color+type → qty summed).
3. **Custom order**: design tool exports PNG → POST /api/uploads → saved URL
   + design metadata (placement, notes, canvas JSON) stored on CartItem →
   admin sees full art + notes in the order queue, approves before printing.
4. **Stock deduction**: decremented at order creation; restored if the order
   is cancelled before printing.
5. **Payments**: COD default. eSewa = server-generated form params →
   client POST → gateway → return hook verifies via eSewa status API.
   Khalti = server initiates, gateway redirects, lookup verifies.

## Security checklist (Phase 8)

Zod validation on every route, bcrypt hashing, JWT in httpOnly cookie,
admin-only checks server-side (never rely on the client), upload magic-byte
validation, in-memory rate limiting on auth endpoints, input length caps,
parameterized queries via Prisma, secure cookie flags in prod.
