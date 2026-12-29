const express = require("express");
const {
  BOOKABLE_SLOTS,
  OPENING_HOURS_LABEL,
  SLOT_DURATION_MINUTES,
  formatSlotLabel,
  getLocalTodayString,
  isValidCalendarDate,
  isDateOpen,
  isSlotInPast,
  parseBookingId
} = require("../database/config");
const { HttpError } = require("../database/db");
const {
  validateDateQuery,
  validateBookingPayload
} = require("../middleware/validation");

function createApiRouter(db) {
  const router = express.Router();

  // GET /api/health
  router.get("/health", (req, res, next) => {
    try {
      const dbOk = db.checkHealth();
      res.status(dbOk ? 200 : 503).json({
        status: dbOk ? "ok" : "degraded",
        database: dbOk ? "connected" : "unavailable",
        openingHours: OPENING_HOURS_LABEL,
        slotDurationMinutes: SLOT_DURATION_MINUTES,
        serverDate: getLocalTodayString(),
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/availability?date=YYYY-MM-DD
  router.get("/availability", validateDateQuery, (req, res, next) => {
    try {
      const dateStr = req.validatedDate;
      const isOpen = isDateOpen(dateStr);
      const bookedSet = new Set(db.getBookedTimesForDate(dateStr));
      const todayStr = getLocalTodayString();
      const isPastDate = dateStr < todayStr;

      const slots = BOOKABLE_SLOTS.map((time) => {
        let status = "available";
        if (!isOpen) {
          status = "closed";
        } else if (bookedSet.has(time)) {
          status = "booked";
        } else if (isSlotInPast(dateStr, time)) {
          status = "past";
        }
        return {
          time,
          label: formatSlotLabel(time),
          status
        };
      });

      const availableCount = slots.filter((s) => s.status === "available").length;
      const bookedCount = slots.filter((s) => s.status === "booked").length;

      res.json({
        date: dateStr,
        isOpen,
        isPastDate,
        closedReason: !isOpen
          ? "Closed on Sundays"
          : isPastDate
          ? "Selected date is in the past"
          : null,
        openingHours: OPENING_HOURS_LABEL,
        slots,
        summary: {
          total: slots.length,
          available: availableCount,
          booked: bookedCount
        }
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/bookings (optional ?date=YYYY-MM-DD)
  router.get("/bookings", (req, res, next) => {
    try {
      const { date } = req.query;
      let filterDate;
      if (date !== undefined) {
        const trimmed = String(date).trim();
        if (!isValidCalendarDate(trimmed)) {
          throw new HttpError(
            400,
            `Invalid date filter '${trimmed}'. Use YYYY-MM-DD.`,
            "INVALID_DATE"
          );
        }
        filterDate = trimmed;
      }

      const bookings = db.listBookings({ date: filterDate });
      res.json({
        count: bookings.length,
        bookings
      });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/bookings
  router.post("/bookings", validateBookingPayload, (req, res, next) => {
    try {
      const booking = db.createBookingAtomic(req.validatedBooking);
      res.status(201).json({
        message: "Appointment booked successfully.",
        booking
      });
    } catch (err) {
      next(err);
    }
  });

  // DELETE /api/bookings/:id (accepts numeric ID like 1 or formatted APT-0001)
  router.delete("/bookings/:id", (req, res, next) => {
    try {
      const id = parseBookingId(req.params.id);
      if (id === null) {
        throw new HttpError(
          400,
          `Invalid booking reference '${req.params.id}'. Use a numeric ID (e.g., 1) or reference (e.g., APT-0001).`,
          "INVALID_BOOKING_ID"
        );
      }

      const cancelled = db.deleteBookingAtomic(id);
      res.json({
        message: `Booking ${cancelled.booking_ref} has been cancelled. The slot is now available again.`,
        cancelled
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createApiRouter };
