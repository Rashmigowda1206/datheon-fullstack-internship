# SlotLock — Appointment Booking System

**DATHEON Full-Stack Internship — Week 2 (Task 6: API & Database)**  
A full-stack appointment scheduling platform built with **Node.js, Express.js, SQLite, HTML5, CSS3, and Vanilla JavaScript** featuring atomic server-side concurrency protection against double bookings.

---

## Features

- **Interactive Monthly Calendar** — Navigate months, see today's indicator, automatically block past dates and Sundays (closed).
- **Live Slot Availability** — Fetches real-time slot statuses (`Available`, `Booked`, `Past`, `Closed`) via `GET /api/availability?date=YYYY-MM-DD`.
- **Full-Stack Validation** — Strict validation on both client and server (name length, email format, phone digits, real calendar dates, opening hours, and past slot rejection).
- **Atomic Double-Booking Protection** — Database-level `UNIQUE(appointment_date, appointment_time)` constraint combined with SQLite `BEGIN IMMEDIATE` write transactions returns `409 Conflict` when two users submit the exact same slot simultaneously.
- **Instant Cancellation & Slot Release** — Cancel via booking reference (e.g., `APT-0001` or `1`) or directly from the bookings table with confirmation modal. Cancelled slots become immediately bookable again.
- **Modern Light SaaS UI** — Clean white/light canvas, deep navy typography, teal/emerald accents, loading indicators, empty states, toast notifications, and responsive mobile layout.

---

## Technologies

- **Backend:** Node.js (`>=22.5`, built-in `node:sqlite`), Express.js 5, CORS
- **Database:** SQLite (WAL mode, busy timeout, `BEGIN IMMEDIATE` transactions, `UNIQUE` constraint)
- **Frontend:** Semantic HTML5, CSS3 (Grid & Flexbox), Vanilla JavaScript (ES6+), Fetch API
- **Testing:** Node.js built-in test runner (`node:test`) covering Scenarios A–F + headless Edge UI verification

---

## Project Structure

```text
appointment-booking-system/
├── frontend/
│   ├── index.html              # Responsive booking UI, confirmation view, cancel modal
│   ├── css/styles.css          # Light SaaS design system (navy, teal, emerald)
│   └── js/app.js               # Calendar, Fetch API client, validation, toasts
├── backend/
│   ├── database/
│   │   ├── config.js           # Opening hours, slot rules, date/ref helpers
│   │   └── db.js               # SQLite schema, WAL setup, atomic insert/delete
│   ├── middleware/
│   │   ├── validation.js       # Query & booking payload validation
│   │   └── errorHandler.js     # Centralized JSON error handling
│   ├── routes/bookings.js      # Express REST API routes
│   └── server.js               # Express entry point serving API + frontend
├── tests/
│   └── api.test.js             # Automated tests (Scenarios A–F & concurrency race)
├── screenshots/                # Desktop, confirmation, manage & mobile screenshots
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Database Schema

Table: `bookings`

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique booking ID (displayed as `APT-0001`) |
| `customer_name` | `TEXT` | `NOT NULL` | Customer's full name |
| `email` | `TEXT` | `NOT NULL` | Normalized lowercase email |
| `phone` | `TEXT` | `NOT NULL` | Phone number (7–15 digits) |
| `appointment_date` | `TEXT` | `NOT NULL` | `YYYY-MM-DD` date |
| `appointment_time` | `TEXT` | `NOT NULL` | 24-hour `HH:MM` slot |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Optional appointment notes |
| `created_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` | UTC creation timestamp |

**Critical Constraint:**
```sql
CONSTRAINT unique_appointment_slot UNIQUE (appointment_date, appointment_time)
```
Every insert runs directly inside `BEGIN IMMEDIATE ... COMMIT` (without relying solely on frontend checks or a separate `SELECT`). When SQLite raises `UNIQUE constraint failed`, the transaction rolls back and the API returns `409 Conflict`.

---

## Opening Hours Policy

- **Days:** Monday – Saturday (`Closed on Sundays`)
- **Hours:** `09:00` – `17:00` (`Lunch break: 13:00–14:00`)
- **Slots (60 min):** `09:00`, `10:00`, `11:00`, `12:00`, `14:00`, `15:00`, `16:00`

---

## API Documentation

### `GET /api/health`
Returns server & SQLite database health status.
- **200 OK:** `{ status: "ok", database: "connected", openingHours, slotDurationMinutes, serverDate, timestamp }`

### `GET /api/availability?date=YYYY-MM-DD`
Returns slot availability for the specified calendar date.
- **200 OK:** `{ date, isOpen, isPastDate, closedReason, slots: [{ time, label, status }], summary: { total, available, booked } }`
- **400 Bad Request:** Missing or invalid calendar date (e.g., `2026-02-30`).

### `GET /api/bookings`
Lists all scheduled bookings ordered by date and time. Optional filter: `?date=YYYY-MM-DD`.
- **200 OK:** `{ count, bookings: [...] }`

### `POST /api/bookings`
Creates a new booking atomically.
- **Body:**
  ```json
  {
    "customer_name": "Asha Rao",
    "email": "asha@example.com",
    "phone": "+91 98765 43210",
    "appointment_date": "2027-01-04",
    "appointment_time": "10:00",
    "description": "Project review"
  }
  ```
- **201 Created:** `{ message, booking }`
- **400 Bad Request:** Validation error (invalid fields, past date/time, Sunday, outside opening hours, malformed JSON).
- **409 Conflict:** Duplicate booking / slot already reserved (`code: "SLOT_ALREADY_BOOKED"`).

### `DELETE /api/bookings/:id`
Cancels an appointment by numeric ID (e.g., `1`) or formatted reference (e.g., `APT-0001`).
- **200 OK:** `{ message, cancelled }`
- **400 Bad Request:** Malformed booking reference.
- **404 Not Found:** Booking does not exist.

---

## Installation & Running

**Prerequisites:** Node.js `v22.5+` (verified on `v24.19.0`, uses built-in `node:sqlite`).

```bash
cd appointment-booking-system
npm install
npm start
```

The Express server serves **both** the REST API and the frontend at:
- Web App: `http://localhost:3000`
- Health Check: `http://localhost:3000/api/health`

Optional configuration: copy `.env.example` to `.env` (or pass environment variables like `PORT=4000 DB_PATH=./data/custom.db npm start`).

---

## Testing

Run the automated test suite covering all required scenarios (A–F):

```bash
npm test
```

| Scenario | Test Coverage | Expected Result |
| --- | --- | --- |
| **A** | Book an available slot | `201 Created`, slot marked `booked` |
| **B** | Book the same slot again | `409 Conflict` (`SLOT_ALREADY_BOOKED`) |
| **C** | 6 simultaneous `POST` requests for the same slot (`Promise.all`) | Strictly `1 × 201 Created`, `5 × 409 Conflict` |
| **D** | Book at `07:00`, `13:00`, `18:00`, or on Sunday | `400 Bad Request` |
| **E** | Invalid name/email/phone, `2026-02-30`, past date, malformed JSON | `400 Bad Request` with field details |
| **F** | Cancel booking (`APT-XXXX`), bad ID, missing ID, re-book | `200`, `400`, `404`, slot freed & re-bookable (`201`) |

---

## Screenshots

| Booking Scheduler (Desktop) | Confirmation & Booked Slot |
| --- | --- |
| ![Booking Desktop](screenshots/desktop-scheduler.png) | ![Confirmation View](screenshots/desktop-confirmation.png) |

| Manage & Cancel Bookings | Mobile View (390px) |
| --- | --- |
| ![Manage Bookings](screenshots/desktop-manage.png) | ![Mobile View](screenshots/mobile-scheduler.png) |

---

## License

MIT © 2026 Rashmi Gowda.
