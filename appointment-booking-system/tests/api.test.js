/**
 * Automated Integration & Concurrency Tests for Appointment Booking System
 * Uses Node.js built-in test runner (`node --test tests/api.test.js`).
 *
 * Scenarios covered:
 * - Health endpoint & DB connectivity
 * - A. Book an available slot -> 201 Created
 * - B. Book the same slot again -> 409 Conflict
 * - C. Simultaneous concurrent requests for the same slot -> exactly 1 succeeds (201), rest receive 409
 * - D. Book outside opening hours (and on Sundays) -> 400 Bad Request
 * - E. Submit invalid customer info, invalid dates, past dates -> 400 Bad Request
 * - F. Cancel a booking -> 200 OK, slot becomes available again, re-book succeeds; invalid/missing IDs -> 400/404
 */

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createApp } = require("../backend/server");
const { getLocalTodayString } = require("../backend/database/config");

function getFutureOpenDate(offsetDays = 2) {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  while (dt.getDay() === 0) {
    dt.setDate(dt.getDate() + 1);
  }
  return getLocalTodayString(dt);
}

function getNextSunday() {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  while (dt.getDay() !== 0) {
    dt.setDate(dt.getDate() + 1);
  }
  return getLocalTodayString(dt);
}

function getPastDate(daysAgo = 3) {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return getLocalTodayString(dt);
}

describe("Appointment Booking System API", () => {
  let server;
  let db;
  let baseUrl;
  let tempDir;
  let bookedSlotRef;
  const targetDateA = getFutureOpenDate(2);
  const targetDateRace = getFutureOpenDate(4);

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "slotlock-test-"));
    const dbPath = path.join(tempDir, "test-bookings.db");
    const created = createApp({ dbPath });
    db = created.db;

    await new Promise((resolve) => {
      server = created.app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  async function requestJson(endpoint, options = {}) {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    const body = await res.json();
    return { status: res.status, body };
  }

  it("GET /api/health confirms server and SQLite connectivity", async () => {
    const { status, body } = await requestJson("/api/health");
    assert.equal(status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.database, "connected");
  });

  it("GET /api/availability returns open slots for a valid future weekday", async () => {
    const { status, body } = await requestJson(`/api/availability?date=${targetDateA}`);
    assert.equal(status, 200);
    assert.equal(body.isOpen, true);
    assert.equal(body.summary.total, 7);
    assert.equal(body.summary.available, 7);
    assert.equal(body.summary.booked, 0);
  });

  it("Scenario A: books an available slot and marks it booked", async () => {
    const { status, body } = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Asha Rao",
        email: "asha@example.com",
        phone: "+91 98765 43210",
        appointment_date: targetDateA,
        appointment_time: "10:00",
        description: "Initial architecture walkthrough"
      })
    });

    assert.equal(status, 201);
    assert.ok(body.booking.id > 0);
    assert.match(body.booking.booking_ref, /^APT-\d{4}$/);
    bookedSlotRef = body.booking.booking_ref;

    const avail = await requestJson(`/api/availability?date=${targetDateA}`);
    const slot10 = avail.body.slots.find((s) => s.time === "10:00");
    assert.equal(slot10.status, "booked");
  });

  it("Scenario B: rejects duplicate booking for the exact same date and time", async () => {
    const { status, body } = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Vikram Nair",
        email: "vikram@example.com",
        phone: "+91 91234 56789",
        appointment_date: targetDateA,
        appointment_time: "10:00",
        description: "Duplicate booking attempt"
      })
    });

    assert.equal(status, 409);
    assert.equal(body.code, "SLOT_ALREADY_BOOKED");
  });

  it("Scenario C: concurrent simultaneous requests allow exactly ONE booking", async () => {
    const requests = Array.from({ length: 6 }, (_, i) =>
      requestJson("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          customer_name: `Concurrent User ${i + 1}`,
          email: `user${i + 1}@example.com`,
          phone: `+91 90000 0000${i}`,
          appointment_date: targetDateRace,
          appointment_time: "14:00",
          description: `Race attempt ${i + 1}`
        })
      })
    );

    const results = await Promise.all(requests);
    const created = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    assert.equal(created.length, 1, `Expected 1 created, got ${created.length}`);
    assert.equal(conflicts.length, 5, `Expected 5 conflicts, got ${conflicts.length}`);

    // Verify DB contains strictly 1 row for that slot
    const list = await requestJson(`/api/bookings?date=${targetDateRace}`);
    assert.equal(list.body.count, 1);
  });

  it("Scenario D: rejects bookings outside opening hours and on Sundays", async () => {
    const sunday = getNextSunday();

    const earlyRes = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Meera K",
        email: "meera@example.com",
        phone: "9876543210",
        appointment_date: targetDateA,
        appointment_time: "07:00"
      })
    });
    assert.equal(earlyRes.status, 400);

    const lunchRes = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Meera K",
        email: "meera@example.com",
        phone: "9876543210",
        appointment_date: targetDateA,
        appointment_time: "13:00"
      })
    });
    assert.equal(lunchRes.status, 400);

    const lateRes = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Meera K",
        email: "meera@example.com",
        phone: "9876543210",
        appointment_date: targetDateA,
        appointment_time: "18:00"
      })
    });
    assert.equal(lateRes.status, 400);

    const sundayRes = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Meera K",
        email: "meera@example.com",
        phone: "9876543210",
        appointment_date: sunday,
        appointment_time: "11:00"
      })
    });
    assert.equal(sundayRes.status, 400);
  });

  it("Scenario E: rejects invalid customer fields, impossible dates, and past dates", async () => {
    const badInfo = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "A",
        email: "not-an-email",
        phone: "123",
        appointment_date: targetDateA,
        appointment_time: "11:00"
      })
    });
    assert.equal(badInfo.status, 400);
    assert.equal(badInfo.body.code, "VALIDATION_ERROR");
    assert.ok(badInfo.body.fields.customer_name);
    assert.ok(badInfo.body.fields.email);
    assert.ok(badInfo.body.fields.phone);

    const badCalendarDate = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Test User",
        email: "test@example.com",
        phone: "9876543210",
        appointment_date: "2026-02-30",
        appointment_time: "11:00"
      })
    });
    assert.equal(badCalendarDate.status, 400);

    const pastDateRes = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Test User",
        email: "test@example.com",
        phone: "9876543210",
        appointment_date: getPastDate(3),
        appointment_time: "11:00"
      })
    });
    assert.equal(pastDateRes.status, 400);

    // Malformed JSON
    const malformed = await fetch(`${baseUrl}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(malformed.status, 400);
  });

  it("Scenario F: cancels booking, releases slot immediately, and handles bad IDs", async () => {
    const badId = await requestJson("/api/bookings/not-a-valid-id", {
      method: "DELETE"
    });
    assert.equal(badId.status, 400);

    const missingId = await requestJson("/api/bookings/99999", {
      method: "DELETE"
    });
    assert.equal(missingId.status, 404);

    // Cancel Scenario A booking by formatted reference
    const delRes = await requestJson(`/api/bookings/${bookedSlotRef}`, {
      method: "DELETE"
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.cancelled.booking_ref, bookedSlotRef);

    // Availability shows 10:00 open again
    const availAfter = await requestJson(`/api/availability?date=${targetDateA}`);
    const slot10 = availAfter.body.slots.find((s) => s.time === "10:00");
    assert.equal(slot10.status, "available");

    // Re-booking succeeds cleanly
    const rebook = await requestJson("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        customer_name: "Priya Menon",
        email: "priya@example.com",
        phone: "+91 99887 76655",
        appointment_date: targetDateA,
        appointment_time: "10:00",
        description: "Re-booked after cancellation"
      })
    });
    assert.equal(rebook.status, 201);
  });
});
