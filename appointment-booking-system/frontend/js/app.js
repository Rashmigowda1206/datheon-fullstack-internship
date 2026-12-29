/**
 * SlotLock — Frontend Scheduler Client (Vanilla ES6+ & Fetch API)
 * Connects to:
 * - GET    /api/health
 * - GET    /api/availability?date=YYYY-MM-DD
 * - GET    /api/bookings
 * - POST   /api/bookings
 * - DELETE /api/bookings/:id
 */

const state = {
  serverToday: toDateString(new Date()),
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(),
  selectedDate: null,
  selectedTime: null,
  availability: null,
  bookings: [],
  pendingCancelRef: null,
  lastConfirmedBooking: null
};

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateString(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatHumanDate(dateStr) {
  if (!dateStr) return "—";
  const dt = parseDateString(dateStr);
  return dt.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function formatSlotLabel(time24) {
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${String(display).padStart(2, "0")}:${mStr} ${suffix}`;
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function findNextOpenDate(startStr) {
  const dt = parseDateString(startStr);
  for (let i = 0; i < 14; i += 1) {
    if (dt.getDay() !== 0) {
      return toDateString(dt);
    }
    dt.setDate(dt.getDate() + 1);
  }
  return startStr;
}

/* ---------- Toast Notifications ---------- */
function showToast(message, type = "info") {
  const region = document.getElementById("toast-region");
  if (!region) return;
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.setAttribute("role", "status");
  toast.textContent = message;
  region.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    toast.style.transition = "all 0.2s ease";
    setTimeout(() => toast.remove(), 220);
  }, 4500);
}

/* ---------- API Helper ---------- */
async function apiFetch(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });
  let data = {};
  try {
    data = await response.json();
  } catch {}
  return { ok: response.ok, status: response.status, data };
}

/* ---------- Health Check ---------- */
async function checkHealth() {
  const badge = document.getElementById("api-status-badge");
  const text = document.getElementById("api-status-text");
  const hoursEl = document.getElementById("policy-hours");

  try {
    const { ok, data } = await apiFetch("/api/health");
    if (ok && data.status === "ok") {
      badge.className = "api-badge online";
      text.textContent = "API Online · SQLite";
      if (data.openingHours && hoursEl) {
        hoursEl.textContent = data.openingHours;
      }
      if (data.serverDate) {
        state.serverToday = data.serverDate;
      }
    } else {
      badge.className = "api-badge offline";
      text.textContent = "API Degraded";
    }
  } catch {
    badge.className = "api-badge offline";
    text.textContent = "API Offline";
  }
}

/* ---------- Calendar ---------- */
function renderCalendar() {
  const monthLabel = document.getElementById("cal-month-label");
  const grid = document.getElementById("cal-grid");
  const prevBtn = document.getElementById("cal-prev");

  const todayDate = parseDateString(state.serverToday);
  const currentYear = todayDate.getFullYear();
  const currentMonth = todayDate.getMonth();

  monthLabel.textContent = `${MONTH_NAMES[state.viewMonth]} ${state.viewYear}`;
  prevBtn.disabled =
    state.viewYear < currentYear ||
    (state.viewYear === currentYear && state.viewMonth <= currentMonth);

  const firstOfMonth = new Date(state.viewYear, state.viewMonth, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();

  let html = "";
  for (let i = 0; i < startWeekday; i += 1) {
    html += `<div class="cal-empty" aria-hidden="true"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dt = new Date(state.viewYear, state.viewMonth, day);
    const dateStr = toDateString(dt);
    const isPast = dateStr < state.serverToday;
    const isSunday = dt.getDay() === 0;
    const isToday = dateStr === state.serverToday;
    const isSelected = dateStr === state.selectedDate;
    const disabled = isPast || isSunday;

    const classes = ["cal-day"];
    if (isToday) classes.push("today");
    if (isSelected) classes.push("selected");
    if (isSunday) classes.push("closed");

    const label = `${WEEKDAY_NAMES[dt.getDay()]}, ${day} ${MONTH_NAMES[state.viewMonth]} ${state.viewYear}${
      isSunday ? " (Closed)" : isPast ? " (Past date)" : ""
    }`;

    html += `
      <button
        type="button"
        class="${classes.join(" ")}"
        data-date="${dateStr}"
        aria-label="${escapeHTML(label)}"
        aria-pressed="${isSelected}"
        ${disabled ? "disabled" : ""}
      >${day}</button>
    `;
  }

  grid.innerHTML = html;

  grid.querySelectorAll(".cal-day:not(:disabled)").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dateStr = btn.getAttribute("data-date");
      selectDate(dateStr);
    });
  });
}

async function selectDate(dateStr, preserveTime = false) {
  state.selectedDate = dateStr;
  if (!preserveTime) {
    state.selectedTime = null;
  }
  showBookingFormView();
  renderCalendar();
  updateRecap();
  await loadAvailability(dateStr);
}

/* ---------- Availability / Time Slots ---------- */
async function loadAvailability(dateStr) {
  const dateDisplay = document.getElementById("selected-date-display");
  const summaryEl = document.getElementById("availability-summary");
  const container = document.getElementById("slots-container");

  dateDisplay.textContent = formatHumanDate(dateStr);
  summaryEl.textContent = "Loading…";
  summaryEl.className = "summary-pill";
  container.innerHTML = Array.from({ length: 6 })
    .map(() => `<div class="slot-skeleton" aria-hidden="true"></div>`)
    .join("");

  try {
    const { ok, data } = await apiFetch(
      `/api/availability?date=${encodeURIComponent(dateStr)}`
    );
    if (!ok) {
      summaryEl.textContent = "Error";
      summaryEl.className = "summary-pill closed";
      container.innerHTML = `<div class="slots-empty">${escapeHTML(
        data.error || "Unable to load availability."
      )}</div>`;
      return;
    }

    state.availability = data;

    // Clear selected time if it is no longer available
    if (state.selectedTime) {
      const stillOpen = data.slots.some(
        (s) => s.time === state.selectedTime && s.status === "available"
      );
      if (!stillOpen) {
        state.selectedTime = null;
        updateRecap();
      }
    }

    if (!data.isOpen) {
      summaryEl.textContent = "Closed";
      summaryEl.className = "summary-pill closed";
      container.innerHTML = `<div class="slots-empty">${escapeHTML(
        data.closedReason || "Closed on Sundays."
      )} Please pick Monday–Saturday.</div>`;
      return;
    }

    const { available, booked } = data.summary;
    summaryEl.textContent = `${available} available · ${booked} booked`;
    summaryEl.className = available > 0 ? "summary-pill" : "summary-pill closed";

    container.innerHTML = data.slots
      .map((slot) => {
        const isSelected = slot.time === state.selectedTime;
        const disabled = slot.status !== "available";
        const stateLabel =
          slot.status === "booked"
            ? "Booked"
            : slot.status === "past"
            ? "Past"
            : isSelected
            ? "Selected"
            : "Available";

        return `
          <button
            type="button"
            class="slot-btn ${slot.status}${isSelected ? " selected" : ""}"
            data-time="${slot.time}"
            ${disabled ? "disabled" : ""}
            aria-pressed="${isSelected}"
          >
            <span class="slot-time">${escapeHTML(slot.label)}</span>
            <span class="slot-state">${stateLabel}</span>
          </button>
        `;
      })
      .join("");

    container.querySelectorAll(".slot-btn:not(:disabled)").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedTime = btn.getAttribute("data-time");
        renderSelectedSlotHighlight();
        updateRecap();
        clearFieldError("err-name");
      });
    });

    // If today has zero remaining slots, nudge gently
    if (available === 0 && booked === 0 && dateStr === state.serverToday) {
      const note = document.createElement("div");
      note.className = "slots-empty";
      note.textContent =
        "All remaining slots for today have passed. Select the next open day on the calendar.";
      container.appendChild(note);
    }
  } catch {
    summaryEl.textContent = "Offline";
    summaryEl.className = "summary-pill closed";
    container.innerHTML = `<div class="slots-empty">Could not reach the backend API. Make sure the Express server is running.</div>`;
  }
}

function renderSelectedSlotHighlight() {
  document.querySelectorAll("#slots-container .slot-btn").forEach((btn) => {
    const isSelected =
      btn.getAttribute("data-time") === state.selectedTime && !btn.disabled;
    btn.classList.toggle("selected", isSelected);
    btn.setAttribute("aria-pressed", String(isSelected));
    const stateSpan = btn.querySelector(".slot-state");
    if (stateSpan && !btn.disabled) {
      stateSpan.textContent = isSelected ? "Selected" : "Available";
    }
  });
}

function updateRecap() {
  document.getElementById("recap-date").textContent = state.selectedDate
    ? formatHumanDate(state.selectedDate)
    : "—";
  document.getElementById("recap-time").textContent = state.selectedTime
    ? formatSlotLabel(state.selectedTime)
    : "Select a slot";
}

/* ---------- Booking Form ---------- */
function setFieldError(errId, inputId, message) {
  const errEl = document.getElementById(errId);
  const inputEl = document.getElementById(inputId);
  if (errEl) errEl.textContent = message || "";
  if (inputEl) inputEl.setAttribute("aria-invalid", String(Boolean(message)));
}

function clearFieldError(errId) {
  const errEl = document.getElementById(errId);
  if (errEl) errEl.textContent = "";
}

function validateFormClient() {
  const name = document.getElementById("customer-name").value.trim();
  const email = document.getElementById("customer-email").value.trim();
  const phone = document.getElementById("customer-phone").value.trim();
  const desc = document.getElementById("customer-desc").value.trim();
  const digits = phone.replace(/\D/g, "");

  let valid = true;

  if (!state.selectedDate) {
    showToast("Please select a date on the calendar.", "warning");
    valid = false;
  }
  if (!state.selectedTime) {
    showToast("Please pick an available time slot.", "warning");
    valid = false;
  }

  if (name.length < 2 || name.length > 100) {
    setFieldError("err-name", "customer-name", "Enter your full name (2–100 characters).");
    valid = false;
  } else {
    setFieldError("err-name", "customer-name", "");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    setFieldError("err-email", "customer-email", "Enter a valid email address.");
    valid = false;
  } else {
    setFieldError("err-email", "customer-email", "");
  }

  if (!/^[+\d\s\-()]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
    setFieldError("err-phone", "customer-phone", "Enter a valid phone number (7–15 digits).");
    valid = false;
  } else {
    setFieldError("err-phone", "customer-phone", "");
  }

  if (desc.length > 500) {
    setFieldError("err-desc", "customer-desc", "Notes cannot exceed 500 characters.");
    valid = false;
  } else {
    setFieldError("err-desc", "customer-desc", "");
  }

  return valid;
}

function showConfirmationView(booking) {
  state.lastConfirmedBooking = booking;
  document.getElementById("form-panel-title").textContent = "Booking Confirmed";
  document.getElementById("booking-form").hidden = true;
  const view = document.getElementById("confirmation-view");
  view.hidden = false;

  document.getElementById("confirm-ref").textContent = booking.booking_ref;
  document.getElementById("confirm-name").textContent = booking.customer_name;
  document.getElementById("confirm-date").textContent = formatHumanDate(booking.appointment_date);
  document.getElementById("confirm-time").textContent = formatSlotLabel(booking.appointment_time);
  document.getElementById("confirm-email").textContent = booking.email;
  document.getElementById("confirm-phone").textContent = booking.phone;

  const descRow = document.getElementById("confirm-desc-row");
  if (booking.description) {
    descRow.hidden = false;
    document.getElementById("confirm-desc").textContent = booking.description;
  } else {
    descRow.hidden = true;
  }
}

function showBookingFormView() {
  document.getElementById("form-panel-title").textContent = "Your Details";
  document.getElementById("booking-form").hidden = false;
  document.getElementById("confirmation-view").hidden = true;
}

async function handleBookingSubmit(event) {
  event.preventDefault();
  if (!validateFormClient()) return;

  const submitBtn = document.getElementById("submit-booking-btn");
  const spinner = document.getElementById("submit-spinner");
  const btnText = document.getElementById("submit-btn-text");

  submitBtn.disabled = true;
  spinner.hidden = false;
  btnText.textContent = "Booking slot…";

  const payload = {
    customer_name: document.getElementById("customer-name").value.trim(),
    email: document.getElementById("customer-email").value.trim(),
    phone: document.getElementById("customer-phone").value.trim(),
    appointment_date: state.selectedDate,
    appointment_time: state.selectedTime,
    description: document.getElementById("customer-desc").value.trim()
  };

  try {
    const { ok, status, data } = await apiFetch("/api/bookings", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    if (ok && status === 201) {
      showToast(`Confirmed! Reference: ${data.booking.booking_ref}`, "success");
      document.getElementById("booking-form").reset();
      document.getElementById("desc-count").textContent = "0 / 500";
      showConfirmationView(data.booking);
      state.selectedTime = null;
      await Promise.all([loadAvailability(state.selectedDate), loadBookings()]);
    } else if (status === 409) {
      showToast(data.error || "That slot was just booked by someone else.", "warning");
      state.selectedTime = null;
      updateRecap();
      await Promise.all([loadAvailability(state.selectedDate), loadBookings()]);
    } else {
      if (data.fields) {
        if (data.fields.customer_name) setFieldError("err-name", "customer-name", data.fields.customer_name);
        if (data.fields.email) setFieldError("err-email", "customer-email", data.fields.email);
        if (data.fields.phone) setFieldError("err-phone", "customer-phone", data.fields.phone);
        if (data.fields.description) setFieldError("err-desc", "customer-desc", data.fields.description);
      }
      showToast(data.error || "Booking failed. Please check your input.", "error");
    }
  } catch {
    showToast("Network error — could not reach the booking server.", "error");
  } finally {
    submitBtn.disabled = false;
    spinner.hidden = true;
    btnText.textContent = "Confirm Appointment";
  }
}

/* ---------- Bookings List & Cancellation ---------- */
async function loadBookings() {
  const filterDate = document.getElementById("filter-date").value;
  const tbody = document.getElementById("bookings-tbody");
  const table = document.getElementById("bookings-table");
  const empty = document.getElementById("bookings-empty");

  const query = filterDate ? `?date=${encodeURIComponent(filterDate)}` : "";
  try {
    const { ok, data } = await apiFetch(`/api/bookings${query}`);
    if (!ok) {
      showToast(data.error || "Failed to load bookings.", "error");
      return;
    }

    state.bookings = data.bookings || [];
    if (state.bookings.length === 0) {
      table.hidden = true;
      empty.hidden = false;
      tbody.innerHTML = "";
      return;
    }

    table.hidden = false;
    empty.hidden = true;

    tbody.innerHTML = state.bookings
      .map(
        (b) => `
        <tr>
          <td><span class="ref-pill">${escapeHTML(b.booking_ref)}</span></td>
          <td><strong>${escapeHTML(b.customer_name)}</strong></td>
          <td>
            <strong>${escapeHTML(formatHumanDate(b.appointment_date))}</strong>
            <span class="cell-sub">${escapeHTML(formatSlotLabel(b.appointment_time))}</span>
          </td>
          <td>
            ${escapeHTML(b.email)}
            <span class="cell-sub">${escapeHTML(b.phone)}</span>
          </td>
          <td class="cell-notes">${escapeHTML(b.description || "—")}</td>
          <td class="col-action">
            <button type="button" class="btn btn-danger-ghost btn-sm" data-cancel-ref="${escapeHTML(
              b.booking_ref
            )}">Cancel</button>
          </td>
        </tr>
      `
      )
      .join("");

    tbody.querySelectorAll("[data-cancel-ref]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openCancelModal(btn.getAttribute("data-cancel-ref"));
      });
    });
  } catch {
    showToast("Could not fetch bookings from the server.", "error");
  }
}

function openCancelModal(ref) {
  const cleaned = String(ref || "").trim();
  if (!cleaned) {
    showToast("Please enter a booking reference (e.g., APT-0001).", "warning");
    return;
  }
  state.pendingCancelRef = cleaned;
  document.getElementById("cancel-modal-text").textContent =
    `Cancel booking "${cleaned}"? This immediately frees the slot so someone else can reserve it.`;
  document.getElementById("cancel-modal").hidden = false;
  document.getElementById("cancel-modal-confirm").focus();
}

function closeCancelModal() {
  state.pendingCancelRef = null;
  document.getElementById("cancel-modal").hidden = true;
}

async function executeCancellation() {
  const ref = state.pendingCancelRef;
  if (!ref) return;

  const confirmBtn = document.getElementById("cancel-modal-confirm");
  confirmBtn.disabled = true;
  confirmBtn.textContent = "Cancelling…";

  try {
    const { ok, data } = await apiFetch(
      `/api/bookings/${encodeURIComponent(ref)}`,
      { method: "DELETE" }
    );

    if (ok) {
      showToast(data.message || "Booking cancelled.", "success");
      document.getElementById("cancel-ref-input").value = "";

      if (
        state.lastConfirmedBooking &&
        (state.lastConfirmedBooking.booking_ref === data.cancelled.booking_ref ||
          String(state.lastConfirmedBooking.id) === String(data.cancelled.id))
      ) {
        state.lastConfirmedBooking = null;
        showBookingFormView();
      }

      closeCancelModal();
      await Promise.all([
        state.selectedDate ? loadAvailability(state.selectedDate) : Promise.resolve(),
        loadBookings()
      ]);
    } else {
      closeCancelModal();
      showToast(data.error || "Cancellation failed.", "error");
    }
  } catch {
    closeCancelModal();
    showToast("Network error while cancelling booking.", "error");
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.textContent = "Yes, Cancel Booking";
  }
}

/* ---------- Events & Init ---------- */
function bindEvents() {
  // Mobile menu
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!open));
    mobileNav.hidden = open;
  });
  mobileNav.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      mobileNav.hidden = true;
    });
  });

  // Calendar navigation
  document.getElementById("cal-prev").addEventListener("click", () => {
    state.viewMonth -= 1;
    if (state.viewMonth < 0) {
      state.viewMonth = 11;
      state.viewYear -= 1;
    }
    renderCalendar();
  });

  document.getElementById("cal-next").addEventListener("click", () => {
    state.viewMonth += 1;
    if (state.viewMonth > 11) {
      state.viewMonth = 0;
      state.viewYear += 1;
    }
    renderCalendar();
  });

  // Booking form
  document.getElementById("booking-form").addEventListener("submit", handleBookingSubmit);
  document.getElementById("customer-desc").addEventListener("input", (e) => {
    document.getElementById("desc-count").textContent = `${e.target.value.length} / 500`;
  });

  // Confirmation actions
  document.getElementById("copy-ref-btn").addEventListener("click", async () => {
    const ref = document.getElementById("confirm-ref").textContent;
    try {
      await navigator.clipboard.writeText(ref);
      showToast(`Copied ${ref} to clipboard.`, "success");
    } catch {
      showToast("Copy failed — please select the reference manually.", "warning");
    }
  });

  document.getElementById("book-another-btn").addEventListener("click", () => {
    showBookingFormView();
    updateRecap();
  });

  document.getElementById("cancel-confirmed-btn").addEventListener("click", () => {
    if (state.lastConfirmedBooking) {
      openCancelModal(state.lastConfirmedBooking.booking_ref);
    }
  });

  // Cancel by reference form
  document.getElementById("cancel-ref-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = document.getElementById("cancel-ref-input").value.trim();
    openCancelModal(val);
  });

  // Bookings filter & refresh
  const filterDateEl = document.getElementById("filter-date");
  const clearFilterBtn = document.getElementById("clear-filter-btn");
  filterDateEl.addEventListener("change", () => {
    clearFilterBtn.hidden = !filterDateEl.value;
    loadBookings();
  });
  clearFilterBtn.addEventListener("click", () => {
    filterDateEl.value = "";
    clearFilterBtn.hidden = true;
    loadBookings();
  });
  document.getElementById("refresh-bookings-btn").addEventListener("click", () => {
    loadBookings();
    if (state.selectedDate) loadAvailability(state.selectedDate);
  });

  // Modal controls
  document.getElementById("cancel-modal-dismiss").addEventListener("click", closeCancelModal);
  document.getElementById("cancel-modal-confirm").addEventListener("click", executeCancellation);
  document.getElementById("cancel-modal").addEventListener("click", (e) => {
    if (e.target.id === "cancel-modal") closeCancelModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.getElementById("cancel-modal").hidden) {
      closeCancelModal();
    }
  });
}

async function init() {
  bindEvents();
  await checkHealth();

  let initialDate = findNextOpenDate(state.serverToday);
  const dt = parseDateString(initialDate);
  state.viewYear = dt.getFullYear();
  state.viewMonth = dt.getMonth();

  await Promise.all([selectDate(initialDate), loadBookings()]);

  // If today is open but all slots have already passed (e.g., evening),
  // automatically advance to the next open day so visitors see bookable slots right away.
  if (
    initialDate === state.serverToday &&
    state.availability &&
    state.availability.slots.every((s) => s.status === "past")
  ) {
    const tomorrow = parseDateString(initialDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextOpen = findNextOpenDate(toDateString(tomorrow));
    const nextDt = parseDateString(nextOpen);
    state.viewYear = nextDt.getFullYear();
    state.viewMonth = nextDt.getMonth();
    await selectDate(nextOpen);
  }
}

document.addEventListener("DOMContentLoaded", init);
