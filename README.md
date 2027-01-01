# EcoVerda

[![CI](https://img.shields.io/github/actions/workflow/status/Praansu/eco-verda/ci.yml?style=flat-square)](https://github.com/Praansu/eco-verda/actions)
[![License](https://img.shields.io/badge/License-MIT-1F2328?style=flat-square)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16.2+-1F2328?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-1F2328?style=flat-square&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Tailwind](https://img.shields.io/badge/Tailwind-4.0+-1F2328?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

Eco-friendly marketplace built to learn **Next.js properly**. Not a tutorial clone — real features, real bugs, real fixes.

**Live demo:** https://eco-verda.vercel.app (demo login `admin@ecoverda.com` / `admin123`, payments in demo mode, no real charge)

### Screenshots (live demo, Dec 2026)

![Storefront with search and category filters](docs/storefront.png)

*Storefront: URL-synced search and category filters over the seeded catalogue.*

![Cart with quantity controls and total](docs/cart.png)

*Database-backed cart: quantity controls, line totals, server-side total at checkout.*

![Order detail showing pending status](docs/order.png)

*Demo order placed on the live site: status pending, address and price snapshot saved. With Stripe keys set, the webhook flips this to paid.*

![Seller dashboard screenshot](docs/seller-dashboard.png)

*Seller dashboard (admin only): order and revenue summary, product list with edit and delete, category management. Sign in with the demo admin account above and open /seller. A Seller link appears in the header for admins only.*

## Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Database | SQLite in local dev, PostgreSQL in production (Prisma ORM) |
| Auth | NextAuth v5 (beta) with Prisma adapter, JWT sessions |
| Payments | Stripe Checkout + webhooks |
| UI | Lucide React |

## Quick Start

```bash
# 1. Install deps
npm install

# 2. Configure env (Prisma reads .env, not .env.local)
cp .env.example .env
# Set NEXTAUTH_SECRET (openssl rand -base64 32), DATABASE_URL, NEXTAUTH_URL

# 3. Setup database + seed (15 demo products, admin@ecoverda.com / admin123)
npx prisma generate
npx prisma db push
npx ts-node --transpile-only prisma/seed.ts

# 4. Run dev
npm run dev
```

## Payments

Checkout works in two modes:

- **Demo mode** (no Stripe keys): placing an order saves it as `pending`
  and clears the cart. No payment is processed.
- **Stripe mode** (`STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` set):
  the order API creates a Stripe Checkout session and redirects to it.
  The webhook at `/api/webhooks/stripe` verifies the signature, marks the
  order `paid` (idempotent), and decrements stock. Expired sessions cancel
  the pending order.

Test webhooks locally:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

## Features

- ✅ Product listing + detail pages
- ✅ Cart stored in the database (Prisma), persists across sessions
- ✅ Auth: register / login, protected cart, checkout and orders
- ✅ Search with URL-synced filters (debounced)
- ✅ Checkout with Stripe Checkout, webhook-verified payment, stock decrement on payment
- ✅ Demo mode without Stripe keys (order saved as pending)
- ✅ Seller dashboard (admin only): product and category management, order list with status controls
- ✅ Product reviews: signed-in users post, update, or delete their one review per product; average rating shown on the product page

## What I Learned

- **App Router + Server Components** change how you think about data fetching
- **Prisma** relations and transactions keep cart → order → payment consistent
- **Stripe webhooks** are tricky locally — use `stripe listen --forward-to`, verify signatures, and make handlers idempotent
- **URL-synced search** = shareable, bookmarkable, SEO-friendly filters

## Deploying

Live demo: https://eco-verda.vercel.app (demo login `admin@ecoverda.com` / `admin123`; Stripe runs in demo mode there until real test keys are added). For your own deployment, the setup is:

1. Hosted Postgres (Neon free tier), switch `provider` in `prisma/schema.prisma` from `sqlite` to `postgresql`
2. Vercel project with env vars: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
3. Stripe webhook endpoint pointing at `https://<domain>/api/webhooks/stripe` for `checkout.session.completed` and `checkout.session.expired`

## Project Structure

```
eco-verda/
├── src/
│   ├── app/              # App Router pages + API routes (orders, webhooks)
│   ├── components/       # React components
│   └── lib/              # Utilities (Prisma, Stripe, auth)
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Demo data
├── public/               # Static assets
└── .env.example          # Env template
```

## License

MIT — use it, break it, improve it.
