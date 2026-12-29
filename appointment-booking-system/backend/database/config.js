/**
 * Shared scheduling configuration for the Appointment Booking System.
 * Keeps opening hours, slot definitions, and timezone formatting consistent.
 */

const BOOKABLE_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "14:00",
  "15:00",
  "16:00"
];

// JS Date#getDay(): 0 = Sunday, 1 = Monday ... 6 = Saturday
const OPEN_DAYS = [1, 2, 3, 4, 5, 6];
const SLOT_DURATION_MINUTES = 60;
const OPENING_HOURS_LABEL = "Mon–Sat, 09:00–17:00 (Lunch break 13:00–14:00)";

function formatSlotLabel(time24) {
  const [hourStr, minStr] = time24.split(":");
  const hour = Number(hourStr);
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(displayHour).padStart(2, "0")}:${minStr} ${suffix}`;
}

function getLocalTodayString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLocalTimeString(now = new Date()) {
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function getDayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

function isDateOpen(dateStr) {
  return OPEN_DAYS.includes(getDayOfWeek(dateStr));
}

function isSlotInPast(dateStr, timeStr, now = new Date()) {
  const todayStr = getLocalTodayString(now);
  if (dateStr < todayStr) return true;
  if (dateStr > todayStr) return false;
  return timeStr <= getLocalTimeString(now);
}

function formatBookingRef(id) {
  return `APT-${String(id).padStart(4, "0")}`;
}

function parseBookingId(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toUpperCase();
  const match = trimmed.match(/^(?:APT-)?0*(\d+)$/);
  if (!match) return null;
  const id = Number(match[1]);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return id;
}

module.exports = {
  BOOKABLE_SLOTS,
  OPEN_DAYS,
  SLOT_DURATION_MINUTES,
  OPENING_HOURS_LABEL,
  formatSlotLabel,
  getLocalTodayString,
  getLocalTimeString,
  isValidCalendarDate,
  getDayOfWeek,
  isDateOpen,
  isSlotInPast,
  formatBookingRef,
  parseBookingId
};
