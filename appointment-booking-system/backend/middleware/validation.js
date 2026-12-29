const {
  BOOKABLE_SLOTS,
  OPENING_HOURS_LABEL,
  isValidCalendarDate,
  isDateOpen,
  isSlotInPast
} = require("../database/config");
const { HttpError } = require("../database/db");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^[+\d\s\-()]+$/;

function validateDateQuery(req, res, next) {
  const { date } = req.query;
  if (!date || typeof date !== "string") {
    return next(
      new HttpError(
        400,
        "Query parameter 'date' is required in YYYY-MM-DD format.",
        "INVALID_DATE"
      )
    );
  }
  const trimmed = date.trim();
  if (!isValidCalendarDate(trimmed)) {
    return next(
      new HttpError(
        400,
        `Invalid calendar date '${trimmed}'. Use a valid YYYY-MM-DD date.`,
        "INVALID_DATE"
      )
    );
  }
  req.validatedDate = trimmed;
  return next();
}

function validateBookingPayload(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return next(
      new HttpError(400, "Request body must be a valid JSON object.", "INVALID_BODY")
    );
  }

  const fieldErrors = {};

  const customer_name =
    typeof body.customer_name === "string" ? body.customer_name.trim() : "";
  if (customer_name.length < 2 || customer_name.length > 100) {
    fieldErrors.customer_name = "Full name must be between 2 and 100 characters.";
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Please provide a valid email address.";
  }

  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const digitsOnly = phone.replace(/\D/g, "");
  if (
    !phone ||
    !PHONE_CHARS_REGEX.test(phone) ||
    digitsOnly.length < 7 ||
    digitsOnly.length > 15
  ) {
    fieldErrors.phone = "Please provide a valid phone number (7–15 digits).";
  }

  const appointment_date =
    typeof body.appointment_date === "string" ? body.appointment_date.trim() : "";
  if (!isValidCalendarDate(appointment_date)) {
    fieldErrors.appointment_date =
      "Appointment date must be a valid calendar date (YYYY-MM-DD).";
  } else if (!isDateOpen(appointment_date)) {
    fieldErrors.appointment_date = `Appointments are closed on Sundays. Opening hours: ${OPENING_HOURS_LABEL}.`;
  }

  const appointment_time =
    typeof body.appointment_time === "string" ? body.appointment_time.trim() : "";
  if (!/^\d{2}:\d{2}$/.test(appointment_time)) {
    fieldErrors.appointment_time = "Appointment time must use 24-hour HH:MM format.";
  } else if (!BOOKABLE_SLOTS.includes(appointment_time)) {
    fieldErrors.appointment_time = `Requested time '${appointment_time}' is outside opening hours (${OPENING_HOURS_LABEL}). Valid slots: ${BOOKABLE_SLOTS.join(", ")}.`;
  }

  if (
    !fieldErrors.appointment_date &&
    !fieldErrors.appointment_time &&
    isSlotInPast(appointment_date, appointment_time)
  ) {
    fieldErrors.appointment_date =
      "Appointments cannot be booked in the past. Please choose a future date and time.";
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (description.length > 500) {
    fieldErrors.description = "Description cannot exceed 500 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMsg = Object.values(fieldErrors)[0];
    return next(
      new HttpError(400, firstMsg, "VALIDATION_ERROR", fieldErrors)
    );
  }

  req.validatedBooking = {
    customer_name,
    email,
    phone,
    appointment_date,
    appointment_time,
    description
  };

  return next();
}

module.exports = {
  validateDateQuery,
  validateBookingPayload
};
