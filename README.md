# DATHEON Full-Stack Internship Projects

Projects built by **Rashmi Gowda** for the **DATHEON Full-Stack Internship**.

| Week | Task | Project | Main Stack | Status |
| --- | --- | --- | --- | --- |
| 1 | Task 1 | [Personal Developer Portfolio](./personal-developer-portfolio/) | HTML5, CSS3, Vanilla JS | Completed |
| 2 | Task 6 | [Appointment Booking System](./appointment-booking-system/) | Node.js, Express, SQLite | Completed |
| 3 | Task 7 | [Live Poll with Instant Results](./live-poll-system/) | Node.js, Express, SSE | Completed |
| 4 | Task 8 | Event Registration with Login | Next.js, Supabase, PostgreSQL | Planned |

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

## Security Note
No API keys, database passwords, `.env.local` files, or Supabase service-role keys are committed to this repository.
