# DATHEON Full-Stack Internship Projects

Projects built by **Rashmi Gowda** for the **DATHEON Full-Stack Internship**.

| Week | Task | Project | Main Stack | Status |
| --- | --- | --- | --- | --- |
| 1 | Task 1 | [Personal Developer Portfolio](./personal-developer-portfolio/) | HTML5, CSS3, Vanilla JS | Completed |
| 2 | Task 6 | [Appointment Booking System](./appointment-booking-system/) | Node.js, Express, SQLite | Completed |
| 3 | Task 7 | [Live Poll with Instant Results](./live-poll-system/) | Node.js, Express, SSE | Completed |
| 4 | Task 8 | [Event Registration with Login](./event-registration-system/) | Next.js, Supabase, PostgreSQL | Completed |

## Completed Projects

### Week 1 — Personal Developer Portfolio (`personal-developer-portfolio/`)
A responsive, accessible developer portfolio with dark/light theme persistence, categorized technical skills, 12 verified GitHub projects with interactive detail modals, education and certification records, a clearly marked resume placeholder with printable summary, and client-side contact form validation.

See [`personal-developer-portfolio/README.md`](./personal-developer-portfolio/README.md) for setup, screenshots, and deployment instructions.

### Week 2 — Appointment Booking System (`appointment-booking-system/`)
A full-stack appointment scheduling platform (**SlotLock**) built with Node.js, Express 5, SQLite (`node:sqlite`), and a clean light SaaS frontend. Features an interactive monthly calendar, real-time slot availability, strict client/server validation, atomic `BEGIN IMMEDIATE` + `UNIQUE(appointment_date, appointment_time)` double-booking prevention (`409 Conflict` under concurrent requests), and instant cancellation with slot release.

See [`appointment-booking-system/README.md`](./appointment-booking-system/README.md) for API docs, schema, screenshots, and test instructions.

### Week 3 — Live Poll with Instant Results (`live-poll-system/`)
A real-time polling dashboard (**PulsePoll**) built with Node.js, Express 5, and Server-Sent Events (`GET /events` + `EventSource`). Features instant broadcasts across connected browsers, server-side `HttpOnly; SameSite=Lax` one-vote-per-browser cookie verification (`409 Conflict` on duplicates), connection status monitoring (`Connected`, `Reconnecting...`, `Connection lost`), automatic reconnection sync, animated percentage bars, and a clear in-memory storage notice.

See [`live-poll-system/README.md`](./live-poll-system/README.md) for SSE architecture, API docs, screenshots, and test instructions.

### Week 4 — Event Registration Site with Login (`event-registration-system/`)
A full-stack event management platform (**EventGrid**) built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, Supabase PostgreSQL (`@supabase/ssr`), and Playwright E2E testing. Includes Supabase Auth + RBAC (`401`/`403` organiser dashboard protection), PostgreSQL RLS & atomic `FOR UPDATE` RPC migration (`register_for_event`, `cancel_registration_and_promote`), automatic waiting lists with cancel promotion, local SQLite demo fallback (so the app and Playwright suite run out of the box without exposing credentials), and automated Playwright tests covering Scenarios A–K.

See [`event-registration-system/README.md`](./event-registration-system/README.md) for Supabase setup, migration SQL, Playwright test results, screenshots, and Vercel deployment steps.

## Security Note
No API keys, database passwords, `.env.local` files, or Supabase service-role keys are committed to this repository.
