const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { formatBookingRef } = require("./config");

class HttpError extends Error {
  constructor(statusCode, message, code = "ERROR", details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

function isUniqueConstraintError(err) {
  if (!err) return false;
  const msg = String(err.message || "");
  return (
    /UNIQUE constraint failed/i.test(msg) ||
    err.errcode === 2067 ||
    err.errcode === 1555
  );
}

function mapBookingRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    booking_ref: formatBookingRef(row.id),
    customer_name: row.customer_name,
    email: row.email,
    phone: row.phone,
    appointment_date: row.appointment_date,
    appointment_time: row.appointment_time,
    description: row.description || "",
    created_at: row.created_at
  };
}

function createDatabase(dbPath) {
  const resolvedPath =
    dbPath === ":memory:"
      ? ":memory:"
      : path.resolve(dbPath || path.join(__dirname, "bookings.db"));

  if (resolvedPath !== ":memory:") {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);

  // Enable WAL mode for concurrent reads and busy timeout for lock serialization.
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      appointment_date TEXT NOT NULL,
      appointment_time TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      CONSTRAINT unique_appointment_slot UNIQUE (appointment_date, appointment_time)
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_date
      ON bookings (appointment_date);
  `);

  const stmtHealth = db.prepare("SELECT 1 AS ok;");
  const stmtBookedSlotsForDate = db.prepare(`
    SELECT appointment_time
    FROM bookings
    WHERE appointment_date = ?
    ORDER BY appointment_time ASC;
  `);
  const stmtListAll = db.prepare(`
    SELECT id, customer_name, email, phone, appointment_date, appointment_time, description, created_at
    FROM bookings
    ORDER BY appointment_date ASC, appointment_time ASC, id ASC;
  `);
  const stmtListByDate = db.prepare(`
    SELECT id, customer_name, email, phone, appointment_date, appointment_time, description, created_at
    FROM bookings
    WHERE appointment_date = ?
    ORDER BY appointment_time ASC, id ASC;
  `);
  const stmtGetById = db.prepare(`
    SELECT id, customer_name, email, phone, appointment_date, appointment_time, description, created_at
    FROM bookings
    WHERE id = ?;
  `);
  const stmtInsert = db.prepare(`
    INSERT INTO bookings (
      customer_name,
      email,
      phone,
      appointment_date,
      appointment_time,
      description
    ) VALUES (?, ?, ?, ?, ?, ?);
  `);
  const stmtDeleteById = db.prepare(`
    DELETE FROM bookings
    WHERE id = ?;
  `);

  function checkHealth() {
    const row = stmtHealth.get();
    return Boolean(row && row.ok === 1);
  }

  function getBookedTimesForDate(dateStr) {
    return stmtBookedSlotsForDate.all(dateStr).map((r) => r.appointment_time);
  }

  function listBookings({ date } = {}) {
    const rows = date ? stmtListByDate.all(date) : stmtListAll.all();
    return rows.map(mapBookingRow);
  }

  function getBookingById(id) {
    return mapBookingRow(stmtGetById.get(id));
  }

  /**
   * Inserts a booking atomically inside a BEGIN IMMEDIATE transaction.
   * Relies on SQLite's UNIQUE(appointment_date, appointment_time) constraint
   * so simultaneous requests for the same slot can never both succeed.
   */
  function createBookingAtomic(booking) {
    db.exec("BEGIN IMMEDIATE;");
    try {
      const result = stmtInsert.run(
        booking.customer_name,
        booking.email,
        booking.phone,
        booking.appointment_date,
        booking.appointment_time,
        booking.description || ""
      );
      const inserted = stmtGetById.get(Number(result.lastInsertRowid));
      db.exec("COMMIT;");
      return mapBookingRow(inserted);
    } catch (err) {
      try {
        db.exec("ROLLBACK;");
      } catch {}
      if (isUniqueConstraintError(err)) {
        throw new HttpError(
          409,
          `The slot on ${booking.appointment_date} at ${booking.appointment_time} has already been booked. Please choose another available time.`,
          "SLOT_ALREADY_BOOKED"
        );
      }
      throw err;
    }
  }

  function deleteBookingAtomic(id) {
    db.exec("BEGIN IMMEDIATE;");
    try {
      const existing = stmtGetById.get(id);
      if (!existing) {
        db.exec("ROLLBACK;");
        throw new HttpError(
          404,
          `Booking reference ${formatBookingRef(id)} was not found.`,
          "BOOKING_NOT_FOUND"
        );
      }
      stmtDeleteById.run(id);
      db.exec("COMMIT;");
      return mapBookingRow(existing);
    } catch (err) {
      if (err instanceof HttpError) throw err;
      try {
        db.exec("ROLLBACK;");
      } catch {}
      throw err;
    }
  }

  function close() {
    db.close();
  }

  return {
    path: resolvedPath,
    checkHealth,
    getBookedTimesForDate,
    listBookings,
    getBookingById,
    createBookingAtomic,
    deleteBookingAtomic,
    close
  };
}

module.exports = {
  createDatabase,
  HttpError,
  isUniqueConstraintError
};
