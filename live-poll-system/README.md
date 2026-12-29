# PulsePoll — Live Poll with Instant Results (SSE)

**DATHEON Full-Stack Internship — Week 3 (Task 7: Real Time)**  
A real-time polling application powered by **Node.js, Express.js, Server-Sent Events (SSE), HTML5, CSS3, and Vanilla JavaScript**. Every valid vote broadcasts immediately to all connected browser windows with zero page refreshes.

---

## Features

- **Instant Real-Time Broadcasting (SSE)** — Streams live poll snapshots and updates via `GET /events` using native browser `EventSource`.
- **Server-Side One-Vote-Per-Browser Protection** — Issues a cryptographically random `HttpOnly; SameSite=Lax` cookie (`poll_voter_id`) and validates duplicate votes strictly on the server (`409 Conflict`).
- **Live Connection Monitoring & Auto-Reconnect** — Displays `Connected`, `Reconnecting...`, and `Connection lost`, automatically reconnects, and re-syncs latest results via both SSE `snapshot` and `GET /api/poll`.
- **Animated Live Visualization** — Smooth CSS percentage bars, vote counters, active viewer count, winning/tied option indicator, subtle flash highlights on updated rows, and a live activity log.
- **Disconnect Cleanup & Keep-Alive Heartbeats** — Removes closed SSE connections cleanly on `close`/`error` and sends periodic `: heartbeat` comments.
- **In-Memory Storage Notice** — Follows the DATHEON Week 3 specification: poll counts and voter cookies live in process memory and **reset whenever the server restarts**.

---

## SSE Architecture

```text
Browser A ── POST /api/vote ──► Express Server (pollStore.js)
                                       │
                                       ▼ (validate cookie + option)
                               sseBroker.broadcast("poll-update")
                         ┌─────────────┼─────────────┐
                         ▼             ▼             ▼
                    Browser A     Browser B     Browser C   (via GET /events)
```

Headers returned by `GET /events`:
- `Content-Type: text/event-stream; charset=utf-8`
- `Cache-Control: no-cache, no-transform`
- `Connection: keep-alive`
- `X-Accel-Buffering: no`

---

## Project Structure

```text
live-poll-system/
├── public/
│   ├── index.html              # Dark navy & violet live polling dashboard
│   ├── css/styles.css          # Gradient design system, animated bars, responsive layout
│   ├── js/app.js               # EventSource client, voting UI, reconnection & activity log
│   └── favicon.svg
├── server/
│   ├── routes/pollRoutes.js    # GET /api/health, GET /api/poll, POST /api/vote, GET /events
│   ├── services/pollStore.js   # In-memory poll state & server-side voter-cookie registry
│   ├── services/sseBroker.js   # Active SSE clients, heartbeats, broadcasts & cleanup
│   └── server.js               # Express server entry point
├── tests/
│   └── poll.test.js            # Automated tests (3 SSE clients, duplicates, simultaneous votes)
├── screenshots/                # Live 3-browser & mobile verification screenshots
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## API Documentation

| Method | Route | Description | Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Server health & active SSE client count | `200` |
| `GET` | `/api/poll` | Latest poll state + voter status; sets `poll_voter_id` cookie if absent | `200` |
| `POST` | `/api/vote` | Records `{ "optionId": "..." }` vote, broadcasts SSE update | `201`, `400`, `409` |
| `GET` | `/events` | Server-Sent Events stream (`snapshot`, `poll-update`, `viewers`) | `200` |

---

## Installation & Running

```bash
cd live-poll-system
npm install
npm start
```

Open `http://localhost:3001` in **three separate browser windows** (or incognito/distinct profiles to simulate distinct browsers) and vote in one — all other windows update instantly without refreshing.

---

## Testing

Run the automated test suite:

```bash
npm test
```

Tests verify:
- Initial poll snapshot and `HttpOnly; SameSite=Lax` voter cookie generation
- Empty and invalid option rejection (`400 Bad Request`)
- Real-time SSE delivery across **3 concurrent connected streams**
- Duplicate vote rejection from the same browser cookie (`409 Conflict`)
- Disconnected client cleanup & updated viewer count broadcast
- **5 simultaneous votes** from distinct browsers reflected accurately
- Reconnecting client immediately receiving the synchronized latest snapshot

---

## Screenshots

| Live Poll Dashboard (Desktop — After Multi-Browser Votes) | Mobile View (390px) |
| --- | --- |
| ![Desktop Live Poll](screenshots/desktop-live-poll.png) | ![Mobile Live Poll](screenshots/mobile-live-poll.png) |

| Initial State (Desktop) |
| --- |
| ![Desktop Initial](screenshots/desktop-initial.png) |

---

## License

MIT © 2026 Rashmi Gowda.
