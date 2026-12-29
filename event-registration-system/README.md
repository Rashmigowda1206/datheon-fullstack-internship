# EventGrid — Event Registration Site with Login

**DATHEON Full-Stack Internship — Week 4 (Task 8: Next.js + Supabase + PostgreSQL + Playwright)**  
A full-stack event management and registration platform featuring authentication, limited-seat enforcement via atomic database locking, automatic ordered waiting lists with promotion on cancellation, a protected organiser dashboard, and automated Playwright end-to-end tests.

---

## Main Features

- **Public Event Website** — Editorial midnight-navy hero, featured events, upcoming events, category filtering, live capacity bars, and full event detail pages.
- **User Authentication & RBAC** — Register, log in, log out, `HttpOnly` sessions, protected participant portal (`/my-registrations`), and strict server-side organiser authorization (`/organiser` returns `403 Access Denied` to non-organisers and `401` on `/api/organiser/*`).
- **Atomic Seat Allocation (Zero Overbooking)** — Prevents exceeding capacity during simultaneous requests using row-level PostgreSQL locking (`SELECT ... FOR UPDATE` inside `register_for_event`) in Supabase mode, and atomic `BEGIN IMMEDIATE` transactions in local demo mode.
- **Automatic Waiting List & Promotion** — Full events accept new registrations onto an ordered waiting list (`#1`, `#2`, ...). Cancelling a confirmed seat automatically promotes the earliest waiting participant.
- **Duplicate Protection** — Enforces case-insensitive uniqueness on `(event_id, lower(email))` for active registrations (`409 Conflict`).
- **Organiser Dashboard** — Event capacity overview, event creation form, participant search, confirmed vs. waitlisted filters, and cancellation control.

---

## Dual-Mode Backend Architecture

| Mode | Trigger | Database & Auth |
| --- | --- | --- |
| **Supabase Production Mode** | `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set | Supabase Auth + PostgreSQL + RLS + `register_for_event` / `cancel_registration_and_promote` RPCs |
| **Local Demo Mode** | Supabase env vars left blank | Built-in persistent SQLite (`node:sqlite`), `scrypt` hashed passwords, SHA-256 hashed revocable `HttpOnly` session cookies, atomic `BEGIN IMMEDIATE` locking |

> **Important:** Local Demo Mode exists so the app and Playwright E2E suite run cleanly out of the box without exposing or fabricating Supabase credentials. Production Vercel deployments **must** connect Supabase PostgreSQL using `supabase/migrations/001_initial_schema.sql`.

---

## Technologies

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, Lucide Icons
- **Backend:** Next.js Route Handlers, Server Components, Zod validation
- **Database & Auth:** Supabase PostgreSQL (`@supabase/ssr`, `@supabase/supabase-js`) + Row Level Security; `node:sqlite` for local demo fallback
- **Testing:** Playwright Test (`@playwright/test`)

---

## Project Structure

```text
event-registration-system/
├── app/
│   ├── api/
│   │   ├── auth/                 # register, login, logout, me
│   │   ├── events/               # list & event detail
│   │   ├── registrations/        # create (atomic), list own, cancel + auto-promote
│   │   └── organiser/            # RBAC-protected overview & event management
│   ├── events/[id]/              # Event detail + live registration form
│   ├── login/ & register/        # Auth pages
│   ├── my-registrations/         # Protected participant portal
│   ├── organiser/                # Server-protected organiser dashboard (403 denied otherwise)
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                  # Public landing page
├── components/                   # Navbar, Footer, EventExplorer, RegistrationForm, Dashboards
├── lib/
│   ├── supabase/                 # browser + SSR server + server-only admin clients
│   └── data/                     # Unified store adapter, local SQLite engine, auth, Zod schemas
├── supabase/
│   └── migrations/001_initial_schema.sql
├── tests/
│   └── event-registration.spec.ts
├── screenshots/
├── middleware.ts
├── playwright.config.ts
├── .env.example
├── .gitignore
└── README.md
```

---

## Database Schema & Seat Allocation Logic

Migration file: [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql)

- **`profiles`**: `id` (FK `auth.users`), `full_name`, `email`, `role` (`'participant' | 'organiser'`), `created_at`
- **`events`**: `id`, `title`, `description`, `category`, `event_date`, `venue`, `capacity`, `featured`, `created_at`
- **`registrations`**: `id`, `event_id` (FK), `user_id` (FK nullable), `full_name`, `email`, `phone`, `status` (`'confirmed' | 'waitlisted' | 'cancelled'`), `waitlist_position`, `created_at`
- **Partial Unique Index:** `UNIQUE (event_id, lower(email)) WHERE status <> 'cancelled'`
- **Atomic RPC (`register_for_event`)**: Acquires `SELECT * FROM events WHERE id = p_event_id FOR UPDATE`, checks duplicate active email, counts confirmed rows inside the lock, and inserts either `confirmed` or `waitlisted` with sequential `waitlist_position`.
- **RLS Policies:** Direct client inserts into `registrations` are blocked; reads are scoped to row owner or `is_organiser()`.

---

## Environment Setup & Running Locally

1. Install dependencies:
   ```bash
   cd event-registration-system
   npm install
   ```
2. Copy `.env.example` to `.env.local` (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
   - **To run in Local Demo Mode:** Leave Supabase keys blank and optionally set `ORGANISER_EMAIL` and `ORGANISER_PASSWORD` (8+ chars) to seed a local organiser login.
   - **To run with Supabase PostgreSQL:** Create a Supabase project, run `supabase/migrations/001_initial_schema.sql` in the SQL Editor, promote your organiser profile (`UPDATE public.profiles SET role = 'organiser' WHERE email = 'you@example.com';`), and fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY`.
3. Build and run:
   ```bash
   npm run build
   npm start
   # Open http://localhost:3002
   ```

---

## Playwright End-to-End Testing (Scenarios A–K)

```bash
npm run build
npm run test:e2e
```

Verified scenarios in `tests/event-registration.spec.ts`:
- **A.** Open public event website (desktop + mobile overflow check)
- **B.** Register a new participant user
- **C.** Log out and log back in
- **D & E.** Register for an event with open seats & verify confirmation
- **F.** Fill remaining event capacity
- **G & H.** Attempt another registration & verify waiting-list position `#1`
- **I.** Attempt duplicate registration & verify rejection (`409`)
- **J.** Access `/organiser` unauthenticated (`401` API / `Access Denied` page) and as a participant (`403` API / `Access Denied` page)
- **K.** Send **5 simultaneous registration requests** when exactly **1 seat remains** → strictly **`1 confirmed`**, **`4 waitlisted` at positions `[1, 2, 3, 4]`**
- **Bonus:** Cancel confirmed seat → verify waiting-list participant `#1` promotes automatically

---

## Screenshots

| Public Landing Page (Desktop) | Event Detail & Confirmed Registration |
| --- | --- |
| ![Home Desktop](screenshots/desktop-home.png) | ![Event Detail](screenshots/desktop-event-detail.png) |

| Protected Organiser Dashboard | Access Denied (403 / Unauthenticated) | Mobile (390px) |
| --- | --- | --- |
| ![Organiser Dashboard](screenshots/desktop-organiser.png) | ![Access Denied](screenshots/access-denied.png) | ![Mobile Home](screenshots/mobile-home.png) |

---

## Vercel Deployment Instructions

1. Push to GitHub (never commit `.env.local`).
2. Import the repository into Vercel and set **Root Directory** to `event-registration-system`.
3. Configure Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (Server-only / Encrypted)
   - `NEXT_PUBLIC_APP_URL` (your production Vercel URL)
4. Run `supabase/migrations/001_initial_schema.sql` against your Supabase database and promote your organiser account role.
5. Click **Deploy**.

---

## License

MIT © 2026 Rashmi Gowda.
