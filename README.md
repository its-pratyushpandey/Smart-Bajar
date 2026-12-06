# 🛍️ Smart Mall Management System

A production-quality, AI-powered **Smart Mall Management System** built with the **MERN stack** (MongoDB, Express, React, Node.js). It supports a full multi-shop mall with three role-based dashboards (Mall Administrator, Shop Owner, Customer), real-time notifications, automated billing, returns/refunds, loyalty points, and **15 genuinely data-connected AI features**.

---

## ✨ Highlights

- **3 role-based dashboards** with JWT auth + bcrypt + RBAC middleware.
- **Multi-shop mall management** — shops, shop-wise inventory, products, orders, returns, reviews.
- **Complete commerce flow** — catalog → cart → checkout → order → invoice → delivery → returns → refunds → reviews → loyalty.
- **15 AI features** integrated with real application data (Groq-first, Gemini-second, with an automatic rule-based fallback engine).
- **Real-time updates** via Socket.IO (notifications, order/return/refund/loyalty events).
- **Premium UI/UX** — Tailwind design system, KPI cards, Recharts dashboards, responsive tables, skeletons, empty/error states, animations.

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite 5, React Router 6, Tailwind CSS 3, Recharts, lucide-react, axios, socket.io-client |
| Backend | Node.js, Express 4, Mongoose 8, Socket.IO 4, JWT, bcryptjs, helmet, morgan, compression, multer, express-rate-limit |
| Database | MongoDB |
| AI | Google Gemini (`@google/generative-ai`), Groq API + built-in rule-based fallback |
| Auth | JWT access + refresh tokens, bcrypt password hashing, role-based access control |

---

## 📁 Project Structure

```
smart-mall/
├── backend/
│   ├── server.js                # HTTP + Socket.IO bootstrap
│   └── src/
│       ├── config/              # env.js, db.js, constants.js
│       ├── models/              # 12 Mongoose models
│       ├── controllers/         # route handlers
│       ├── routes/              # REST route definitions
│       ├── services/            # business logic (orders, AI, billing…)
│       ├── middleware/          # auth, validation, error handling, upload, rate limit
│       ├── utils/               # ApiError, helpers, response envelope
│       └── seed/                # realistic demo data seeder
└── frontend/
    ├── vite.config.js           # dev proxy → backend
    └── src/
        ├── lib/                 # api.js, services.js, utils.js, nav.js, constants.js
        ├── context/             # Auth, Cart, Notification, Toast
        ├── components/          # ui/ kit, common/, layout/
        ├── hooks/               # useApi (useFetch / useAsyncAction)
        └── pages/               # customer/, shop/, admin/, ai/, shared
```

---

## 🗄️ Database Models

`User`, `Shop`, `Product`, `Customer`, `Order`, `OrderItem`, `Payment`, `ReturnRequest`, `Review`, `Notification`, `LoyaltyTransaction`, `AIRecommendation` — with validation, references, indexes, virtuals and hooks.

---

## 🤖 The 15 AI Features

All AI endpoints return a `meta` object (`{ source, model, latencyMs, aiEnabled, reason, generatedAt }`) so the UI shows whether a result came from **Gemini**, **Groq**, or the **rule-based fallback**.

| # | Feature | Endpoint | Access |
|---|---------|----------|--------|
| 1 | AI Shopping Assistant | `POST /ai/assistant` | Customer |
| 2 | Smart Product Recommendations | `GET /ai/recommendations` | Customer |
| 3 | AI Mall Navigator | `GET/POST /ai/navigator` | Public |
| 4 | Visual Product Search | `POST /ai/visual-search` (multipart image) | Customer |
| 5 | AI Price Comparison | `GET /ai/price-comparison` | Public |
| 6 | Smart Discount Predictor | `GET /ai/discounts` | Customer |
| 7 | AI Demand Forecasting | `GET /ai/demand` | Owner/Admin |
| 8 | Inventory Intelligence | `GET /ai/inventory` | Owner/Admin |
| 9 | AI Sales Prediction | `GET /ai/sales-forecast` | Owner/Admin |
| 10 | Customer Behavior Analytics | `GET /ai/behavior` | Owner/Admin |
| 11 | AI Review Sentiment Analysis | `POST /ai/sentiment` | Any |
| 12 | AI Review Summarizer | `GET /ai/review-summary/:productId` | Any |
| 13 | Intelligent Return Assistant | `GET /ai/returns` | Owner/Admin |
| 14 | AI Customer Support | `POST /ai/support` | Customer |
| 15 | Personalized Shopping Experience | `GET /ai/personalized` | Customer |

> **AI credentials:** set `GROQ_API_KEY` and/or `GEMINI_API_KEY` in `backend/.env`. Groq is tried first; if it fails, Gemini is tried next, followed by the deterministic **rule-based fallback engine**. Check configured providers at `GET /api/v1/ai/status`.

---

## 🔌 REST API Overview

Base URL: `http://localhost:<PORT>/api/v1`

| Group | Prefix | Description |
|-------|--------|-------------|
| Auth | `/auth` | register, login, refresh, profile, addresses, wishlist |
| Shops | `/shops` | CRUD, owner's shops (`/shops/mine`) |
| Products | `/products` | CRUD, search/filter/sort, compare, inventory |
| Orders | `/orders` | place order, my orders, status transitions, invoices |
| Payments | `/payments` | pay, summary, mark paid, refund |
| Returns | `/returns` | request, approve/reject, pickup, refund, status history |
| Reviews | `/reviews` | create, list, shop-owner respond |
| Notifications | `/notifications` | list, read, mark all read |
| Loyalty | `/loyalty` | balance, history, redeem, adjust |
| Customers | `/customers` | admin customer management, loyalty adjust |
| Reports | `/reports` | dashboard KPIs, sales, inventory, top products |
| AI | `/ai` | the 15 AI features above |

All responses use the envelope `{ success, message?, data }` (single) or `{ success, data: [], pagination }` (lists), where `pagination = { page, limit, total, pages, hasNext, hasPrev }`.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** ≥ 18
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Backend

```bash
cd backend
cp .env.example .env        # then edit values (see below)
npm install
npm run seed                # add missing demo accounts without replacing existing data
npm run seed:demo           # add linked multi-role sample data
npm run dev                 # or: npm start
```

Backend runs at `http://localhost:5001/api/v1` (see port note below).
If the database already contains users, `npm run seed` adds only missing demo accounts and leaves existing data unchanged. Use `npm run seed:fresh` only when you intend to replace all seeded application data.
`npm run seed:demo` adds demo owners and customers, five shops, 33 products, varied order statuses, reviews, returns, and notifications. It is additive, repeatable, development-only, and does not call external AI providers.

**`backend/.env` keys**

```env
NODE_ENV=development
PORT=5001
API_PREFIX=/api/v1
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/smart_mall
JWT_SECRET=change_this_to_a_long_random_secret
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=change_this_to_another_long_random_secret
JWT_REFRESH_EXPIRES_IN=30d
LOYALTY_POINTS_PER_CURRENCY_UNIT=1
LOYALTY_POINT_VALUE=0.10
DEFAULT_TAX_PERCENT=5
CURRENCY=INR
CURRENCY_SYMBOL=Rs.
GROQ_API_KEY=              # tried first
GROQ_MODEL=qwen/qwen3.8-27b
GEMINI_API_KEY=            # tried if Groq is unavailable or fails
GEMINI_MODEL=gemini-1.5-flash
AI_FALLBACK_ENABLED=true
UPLOAD_DIR=uploads
MAX_UPLOAD_MB=5
```

> ⚠️ **macOS port note:** AirPlay Receiver occupies port **5000**. This project uses **PORT=5001**. If you change the port, also update the proxy targets in `frontend/vite.config.js`.

### 2. Frontend

```bash
cd frontend
cp .env.example .env        # optional; leave VITE_API_URL empty to use the dev proxy
npm install
npm run dev                 # http://localhost:5173
```

Build for production:

```bash
npm run build               # outputs to dist/
npm run preview
```

---

## 🔑 Demo Credentials (from the seeder)

| Role | Email | Password |
|------|-------|----------|
| Mall Administrator | `admin@smartmall.com` | `Admin@123` |
| Shop Owner | `aisha@technova.com` | `Owner@123` |
| Customer | `customer1@example.com` | `Customer@123` |

More shop owners: `rohan@urbanthreads.com`, `priya@homecraft.com`, `vikram@sportzone.com`, `neha@glowup.com` (`Owner@123`).
More customers: `customer1..12@example.com` (`Customer@123`).

The full `seed:fresh` dataset includes 18 users, 5 shops, 50 products, 56 orders, 14 return requests, 90 reviews, and 37 notifications. The additive `seed:demo` fixtures are separate and do not clear existing records.

---

## 🔐 Security & Business Logic

- Passwords hashed with **bcrypt**; JWT access + refresh tokens.
- Role-based authorization middleware (`protect` / `authorize`).
- Input validation, centralized error handling, and per-route rate limiting.
- **Atomic stock decrement** (`findOneAndUpdate` with a `$gte` stock guard) — orders are rejected when stock is insufficient.
- Accurate bill calculation (subtotal, discounts, tax, totals) with transaction-safe order placement (graceful fallback on standalone MongoDB without replica-set transactions).
- Loyalty points awarded only on eligible completed purchases; redemption is guarded.
- Customers can access only their own data; shop owners manage only their own shops; admins oversee the mall.
- Return/refund status changes push real-time customer notifications.

---

## 🛰️ Real-time Events (Socket.IO)

User- and role-scoped rooms emit:
- `notification:new` — sales, discounts, orders, returns, refunds, reviews, loyalty, inventory.
- `order:updated` — order status transitions.
- `loyalty:updated` — points earned/redeemed.

---

## 🧪 Verifying the Setup

```bash
# health
curl http://localhost:5001/api/v1/health

# AI mode (gemini vs fallback)
curl http://localhost:5001/api/v1/ai/status

# login
curl -X POST http://localhost:5001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer1@example.com","password":"Customer@123"}'
```

Frontend requests through `http://localhost:5173/api/...` are proxied to the backend by Vite.

---

## 📜 Scripts

**Backend** (`cd backend`)
| Script | Purpose |
|--------|---------|
| `npm run dev` | Start with `node --watch` |
| `npm start` | Start the server |
| `npm run seed` | Seed demo data (keeps existing) |
| `npm run seed:fresh` | Drop & reseed all demo data |

**Frontend** (`cd frontend`)
| Script | Purpose |
|--------|---------|
| `npm run dev` | Vite dev server (5173) |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview the production build |

---

## 📄 License

MIT.
# Smart-Bajar
