import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import type { EventItem, RegistrationItem, SessionUser, UserRole } from "./types";

export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, message: string, code = "ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

interface GlobalWithDb {
  __eventGridLocalDb?: DatabaseSync;
  __eventGridDbPath?: string;
}

const g = globalThis as typeof globalThis & GlobalWithDb;

function getDb(): DatabaseSync {
  const configuredPath = process.env.LOCAL_DB_PATH
    ? path.resolve(process.env.LOCAL_DB_PATH)
    : path.resolve(process.cwd(), "data", "events.db");

  if (g.__eventGridLocalDb && g.__eventGridDbPath === configuredPath) {
    return g.__eventGridLocalDb;
  }

  fs.mkdirSync(path.dirname(configuredPath), { recursive: true });
  const db = new DatabaseSync(configuredPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'organiser')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Conference',
      event_date TEXT NOT NULL,
      venue TEXT NOT NULL,
      capacity INTEGER NOT NULL CHECK (capacity > 0),
      featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('confirmed', 'waitlisted', 'cancelled')),
      waitlist_position INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_reg
      ON registrations (event_id, lower(email))
      WHERE status <> 'cancelled';

    CREATE INDEX IF NOT EXISTS idx_reg_event_status
      ON registrations (event_id, status, waitlist_position, created_at);
  `);

  // Seed default events once when empty
  const eventCountRow = db.prepare("SELECT COUNT(*) AS cnt FROM events;").get() as { cnt: number };
  if (eventCountRow.cnt === 0) {
    const insertEvent = db.prepare(`
      INSERT INTO events (id, title, description, category, event_date, venue, capacity, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?);
    `);

    const seedEvents = [
      [
        "evt-agentic-ai",
        "Agentic AI Systems Workshop",
        "Hands-on engineering lab covering multi-step tool-calling agents, structured evaluation harnesses, and safe deployment patterns for full-stack teams.",
        "AI & ML",
        "2027-02-14T10:00:00+05:30",
        "Alliance Innovation Auditorium, Bengaluru",
        2,
        1
      ],
      [
        "evt-nextjs-postgres",
        "Next.js & PostgreSQL Architecture Summit",
        "Deep-dive conference on React Server Components, Row Level Security, connection pooling, and zero-downtime database migrations.",
        "Full Stack",
        "2027-02-22T09:30:00+05:30",
        "Koramangala Tech Forum, Bengaluru",
        40,
        1
      ],
      [
        "evt-spatial-arvr",
        "Spatial Computing & AR/VR Design Studio",
        "Interactive studio exploring Unity XR workflows, 3D usability heuristics, and real-time spatial prototyping with live headset demos.",
        "AR/VR",
        "2027-03-04T14:00:00+05:30",
        "XR Lab Block B, Bengaluru",
        18,
        1
      ],
      [
        "evt-product-analytics",
        "Bengaluru Product Analytics Meetup",
        "Evening fireside chat and lightning talks focused on event telemetry, cohort modeling, and real-time operational dashboards.",
        "Data",
        "2027-03-18T17:30:00+05:30",
        "Indiranagar Collective Hall, Bengaluru",
        25,
        0
      ],
      [
        "evt-cloud-security",
        "Cloud Security & Auth Hardening Clinic",
        "Practical workshop covering OAuth 2.0, PKCE, HttpOnly sessions, CSRF defenses, and Supabase RLS policy verification.",
        "Security",
        "2027-03-29T11:00:00+05:30",
        "HSR Developer Hub, Bengaluru",
        12,
        0
      ]
    ];

    for (const row of seedEvents) {
      insertEvent.run(...row);
    }
  }

  // Optional organiser account seeded strictly from environment variables (never hardcoded!)
  const orgEmail = (process.env.ORGANISER_EMAIL || "").trim().toLowerCase();
  const orgPassword = process.env.ORGANISER_PASSWORD || "";
  if (orgEmail && orgPassword.length >= 8) {
    const existingOrg = db
      .prepare("SELECT id FROM users WHERE lower(email) = ?;")
      .get(orgEmail) as { id: string } | undefined;
    if (!existingOrg) {
      db.prepare(`
        INSERT INTO users (id, full_name, email, password_hash, role)
        VALUES (?, ?, ?, ?, 'organiser');
      `).run(crypto.randomUUID(), "EventGrid Organiser", orgEmail, hashPassword(orgPassword));
    }
  }

  g.__eventGridLocalDb = db;
  g.__eventGridDbPath = configuredPath;
  return db;
}

function mapEventRow(row: Record<string, unknown>): EventItem {
  const capacity = Number(row.capacity);
  const confirmedCount = Number(row.confirmed_count ?? 0);
  const waitlistCount = Number(row.waitlist_count ?? 0);
  const availableSeats = Math.max(capacity - confirmedCount, 0);
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    category: String(row.category),
    eventDate: String(row.event_date),
    venue: String(row.venue),
    capacity,
    featured: Boolean(row.featured),
    createdAt: String(row.created_at),
    confirmedCount,
    waitlistCount,
    availableSeats,
    isFull: confirmedCount >= capacity
  };
}

function mapRegistrationRow(row: Record<string, unknown>): RegistrationItem {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    eventTitle: row.event_title ? String(row.event_title) : undefined,
    eventDate: row.event_date ? String(row.event_date) : undefined,
    venue: row.venue ? String(row.venue) : undefined,
    userId: row.user_id ? String(row.user_id) : null,
    fullName: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    status: String(row.status) as RegistrationItem["status"],
    waitlistPosition:
      row.waitlist_position === null || row.waitlist_position === undefined
        ? null
        : Number(row.waitlist_position),
    createdAt: String(row.created_at)
  };
}

/* ---------- Events ---------- */
export function localListEvents(category?: string): EventItem[] {
  const db = getDb();
  const baseSql = `
    SELECT
      e.*,
      COALESCE(SUM(CASE WHEN r.status = 'confirmed' THEN 1 ELSE 0 END), 0) AS confirmed_count,
      COALESCE(SUM(CASE WHEN r.status = 'waitlisted' THEN 1 ELSE 0 END), 0) AS waitlist_count
    FROM events e
    LEFT JOIN registrations r ON r.event_id = e.id
    ${category && category !== "All" ? "WHERE e.category = ?" : ""}
    GROUP BY e.id
    ORDER BY e.event_date ASC;
  `;
  const rows = (
    category && category !== "All"
      ? db.prepare(baseSql).all(category)
      : db.prepare(baseSql).all()
  ) as Record<string, unknown>[];
  return rows.map(mapEventRow);
}

export function localGetEventById(id: string): EventItem | null {
  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT
        e.*,
        COALESCE(SUM(CASE WHEN r.status = 'confirmed' THEN 1 ELSE 0 END), 0) AS confirmed_count,
        COALESCE(SUM(CASE WHEN r.status = 'waitlisted' THEN 1 ELSE 0 END), 0) AS waitlist_count
      FROM events e
      LEFT JOIN registrations r ON r.event_id = e.id
      WHERE e.id = ?
      GROUP BY e.id;
    `
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapEventRow(row) : null;
}

export function localCreateEvent(input: {
  title: string;
  description: string;
  category: string;
  eventDate: string;
  venue: string;
  capacity: number;
  featured: boolean;
}): EventItem {
  const db = getDb();
  const id = `evt-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO events (id, title, description, category, event_date, venue, capacity, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?);
  `).run(
    id,
    input.title,
    input.description,
    input.category,
    new Date(input.eventDate).toISOString(),
    input.venue,
    input.capacity,
    input.featured ? 1 : 0
  );
  return localGetEventById(id)!;
}

export function localUpdateEvent(
  id: string,
  input: {
    title: string;
    description: string;
    category: string;
    eventDate: string;
    venue: string;
    capacity: number;
    featured: boolean;
  }
): EventItem {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const existing = db.prepare("SELECT id FROM events WHERE id = ?;").get(id);
    if (!existing) {
      db.exec("ROLLBACK;");
      throw new AppError(404, "Event not found.", "EVENT_NOT_FOUND");
    }
    const confirmedRow = db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM registrations WHERE event_id = ? AND status = 'confirmed';"
      )
      .get(id) as { cnt: number };
    if (input.capacity < confirmedRow.cnt) {
      db.exec("ROLLBACK;");
      throw new AppError(
        400,
        `Capacity cannot be reduced below ${confirmedRow.cnt} already confirmed participants.`,
        "CAPACITY_BELOW_CONFIRMED"
      );
    }
    db.prepare(`
      UPDATE events
      SET title = ?, description = ?, category = ?, event_date = ?, venue = ?, capacity = ?, featured = ?
      WHERE id = ?;
    `).run(
      input.title,
      input.description,
      input.category,
      new Date(input.eventDate).toISOString(),
      input.venue,
      input.capacity,
      input.featured ? 1 : 0,
      id
    );
    db.exec("COMMIT;");
    return localGetEventById(id)!;
  } catch (err) {
    if (err instanceof AppError) throw err;
    try {
      db.exec("ROLLBACK;");
    } catch {}
    throw err;
  }
}

/* ---------- Auth & Sessions ---------- */
export function localRegisterUser(input: {
  fullName: string;
  email: string;
  password: string;
}): { user: SessionUser; sessionToken: string } {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = db
    .prepare("SELECT id FROM users WHERE lower(email) = ?;")
    .get(normalizedEmail);
  if (existing) {
    throw new AppError(409, "An account with this email already exists.", "EMAIL_IN_USE");
  }

  const userId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO users (id, full_name, email, password_hash, role)
    VALUES (?, ?, ?, ?, 'participant');
  `).run(userId, input.fullName.trim(), normalizedEmail, hashPassword(input.password));

  const sessionToken = createLocalSession(userId);
  return {
    user: {
      id: userId,
      fullName: input.fullName.trim(),
      email: normalizedEmail,
      role: "participant"
    },
    sessionToken
  };
}

export function localLoginUser(input: {
  email: string;
  password: string;
}): { user: SessionUser; sessionToken: string } {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const row = db
    .prepare("SELECT id, full_name, email, password_hash, role FROM users WHERE lower(email) = ?;")
    .get(normalizedEmail) as
    | { id: string; full_name: string; email: string; password_hash: string; role: UserRole }
    | undefined;

  if (!row || !verifyPassword(input.password, row.password_hash)) {
    throw new AppError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
  }

  const sessionToken = createLocalSession(row.id);
  return {
    user: {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      role: row.role
    },
    sessionToken
  };
}

function createLocalSession(userId: string): string {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?);"
  ).run(hashToken(rawToken), userId, expiresAt);
  return rawToken;
}

export function localGetUserBySessionToken(rawToken?: string | null): SessionUser | null {
  if (!rawToken) return null;
  const db = getDb();
  const row = db
    .prepare(`
      SELECT u.id, u.full_name, u.email, u.role, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?;
    `)
    .get(hashToken(rawToken)) as
    | { id: string; full_name: string; email: string; role: UserRole; expires_at: number }
    | undefined;

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?;").run(hashToken(rawToken));
    return null;
  }
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role
  };
}

export function localDeleteSession(rawToken?: string | null): void {
  if (!rawToken) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?;").run(hashToken(rawToken));
}

/* ---------- Atomic Registration & Waitlist ---------- */
export function localRegisterForEvent(input: {
  eventId: string;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string;
}): { registration: RegistrationItem; event: EventItem } {
  const db = getDb();
  const cleanEmail = input.email.trim().toLowerCase();

  db.exec("BEGIN IMMEDIATE;");
  try {
    const eventRow = db
      .prepare("SELECT id, capacity FROM events WHERE id = ?;")
      .get(input.eventId) as { id: string; capacity: number } | undefined;

    if (!eventRow) {
      db.exec("ROLLBACK;");
      throw new AppError(404, "Selected event does not exist.", "EVENT_NOT_FOUND");
    }

    const dupRow = db
      .prepare(`
        SELECT id, status FROM registrations
        WHERE event_id = ? AND lower(email) = ? AND status <> 'cancelled';
      `)
      .get(input.eventId, cleanEmail) as { id: string; status: string } | undefined;

    if (dupRow) {
      db.exec("ROLLBACK;");
      throw new AppError(
        409,
        `This email is already registered (${dupRow.status}) for this event.`,
        "DUPLICATE_REGISTRATION"
      );
    }

    const confirmedRow = db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM registrations WHERE event_id = ? AND status = 'confirmed';"
      )
      .get(input.eventId) as { cnt: number };

    let status: "confirmed" | "waitlisted" = "confirmed";
    let waitlistPosition: number | null = null;

    if (confirmedRow.cnt >= eventRow.capacity) {
      status = "waitlisted";
      const maxPosRow = db
        .prepare(
          "SELECT COALESCE(MAX(waitlist_position), 0) AS max_pos FROM registrations WHERE event_id = ? AND status = 'waitlisted';"
        )
        .get(input.eventId) as { max_pos: number };
      waitlistPosition = maxPosRow.max_pos + 1;
    }

    const regId = crypto.randomUUID();
    db.prepare(`
      INSERT INTO registrations (
        id, event_id, user_id, full_name, email, phone, status, waitlist_position
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
    `).run(
      regId,
      input.eventId,
      input.userId,
      input.fullName.trim(),
      cleanEmail,
      input.phone.trim(),
      status,
      waitlistPosition
    );

    const inserted = db
      .prepare(`
        SELECT r.*, e.title AS event_title, e.event_date, e.venue
        FROM registrations r
        JOIN events e ON e.id = r.event_id
        WHERE r.id = ?;
      `)
      .get(regId) as Record<string, unknown>;

    db.exec("COMMIT;");
    return {
      registration: mapRegistrationRow(inserted),
      event: localGetEventById(input.eventId)!
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    try {
      db.exec("ROLLBACK;");
    } catch {}
    if (/UNIQUE constraint failed/i.test(String(err))) {
      throw new AppError(
        409,
        "Duplicate registration detected for this event and email.",
        "DUPLICATE_REGISTRATION"
      );
    }
    throw err;
  }
}

export function localListUserRegistrations(user: SessionUser): RegistrationItem[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT r.*, e.title AS event_title, e.event_date, e.venue
      FROM registrations r
      JOIN events e ON e.id = r.event_id
      WHERE (r.user_id = ? OR lower(r.email) = ?) AND r.status <> 'cancelled'
      ORDER BY r.created_at DESC;
    `)
    .all(user.id, user.email.toLowerCase()) as Record<string, unknown>[];
  return rows.map(mapRegistrationRow);
}

export function localListAllRegistrations(search?: string): RegistrationItem[] {
  const db = getDb();
  const q = search?.trim().toLowerCase() || "";
  const sql = `
    SELECT r.*, e.title AS event_title, e.event_date, e.venue
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    ${
      q
        ? "WHERE lower(r.full_name) LIKE ? OR lower(r.email) LIKE ? OR lower(e.title) LIKE ?"
        : ""
    }
    ORDER BY e.event_date ASC, r.status ASC, r.waitlist_position ASC, r.created_at ASC;
  `;
  const like = `%${q}%`;
  const rows = (
    q ? db.prepare(sql).all(like, like, like) : db.prepare(sql).all()
  ) as Record<string, unknown>[];
  return rows.map(mapRegistrationRow);
}

export function localCancelAndPromote(
  registrationId: string,
  actor: SessionUser
): { cancelled: RegistrationItem; promoted: RegistrationItem | null } {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const regRow = db
      .prepare("SELECT * FROM registrations WHERE id = ?;")
      .get(registrationId) as Record<string, unknown> | undefined;

    if (!regRow) {
      db.exec("ROLLBACK;");
      throw new AppError(404, "Registration not found.", "REGISTRATION_NOT_FOUND");
    }

    const isOwner =
      (regRow.user_id && String(regRow.user_id) === actor.id) ||
      String(regRow.email).toLowerCase() === actor.email.toLowerCase();
    if (actor.role !== "organiser" && !isOwner) {
      db.exec("ROLLBACK;");
      throw new AppError(403, "You are not authorized to cancel this registration.", "FORBIDDEN");
    }

    const eventId = String(regRow.event_id);
    const wasConfirmed = String(regRow.status) === "confirmed";

    db.prepare(
      "UPDATE registrations SET status = 'cancelled', waitlist_position = NULL WHERE id = ?;"
    ).run(registrationId);

    let promoted: RegistrationItem | null = null;

    if (wasConfirmed) {
      const nextWaiting = db
        .prepare(`
          SELECT * FROM registrations
          WHERE event_id = ? AND status = 'waitlisted'
          ORDER BY waitlist_position ASC, created_at ASC
          LIMIT 1;
        `)
        .get(eventId) as Record<string, unknown> | undefined;

      if (nextWaiting) {
        db.prepare(
          "UPDATE registrations SET status = 'confirmed', waitlist_position = NULL WHERE id = ?;"
        ).run(String(nextWaiting.id));

        const promotedRow = db
          .prepare(`
            SELECT r.*, e.title AS event_title, e.event_date, e.venue
            FROM registrations r
            JOIN events e ON e.id = r.event_id
            WHERE r.id = ?;
          `)
          .get(String(nextWaiting.id)) as Record<string, unknown>;
        promoted = mapRegistrationRow(promotedRow);
      }
    }

    // Re-index remaining waitlisted rows cleanly
    const remainingWaitlist = db
      .prepare(`
        SELECT id FROM registrations
        WHERE event_id = ? AND status = 'waitlisted'
        ORDER BY waitlist_position ASC, created_at ASC;
      `)
      .all(eventId) as { id: string }[];

    const updatePos = db.prepare(
      "UPDATE registrations SET waitlist_position = ? WHERE id = ?;"
    );
    remainingWaitlist.forEach((row, idx) => {
      updatePos.run(idx + 1, row.id);
    });

    const cancelledRow = db
      .prepare(`
        SELECT r.*, e.title AS event_title, e.event_date, e.venue
        FROM registrations r
        JOIN events e ON e.id = r.event_id
        WHERE r.id = ?;
      `)
      .get(registrationId) as Record<string, unknown>;

    db.exec("COMMIT;");
    return {
      cancelled: mapRegistrationRow(cancelledRow),
      promoted
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    try {
      db.exec("ROLLBACK;");
    } catch {}
    throw err;
  }
}
