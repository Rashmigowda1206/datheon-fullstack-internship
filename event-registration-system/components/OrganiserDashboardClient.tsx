"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Users, Clock, CalendarDays, CheckCircle2 } from "lucide-react";
import type { EventItem, RegistrationItem } from "@/lib/data/types";

interface Props {
  initialEvents: EventItem[];
  initialRegistrations: RegistrationItem[];
}

export function OrganiserDashboardClient({
  initialEvents,
  initialRegistrations
}: Props) {
  const [events, setEvents] = useState(initialEvents);
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "confirmed" | "waitlisted">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [banner, setBanner] = useState("");
  const [error, setError] = useState("");

  // Create event form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("AI & ML");
  const [eventDate, setEventDate] = useState("2027-04-15T10:00");
  const [venue, setVenue] = useState("");
  const [capacity, setCapacity] = useState(20);
  const [saving, setSaving] = useState(false);

  const metrics = useMemo(() => {
    const confirmed = registrations.filter((r) => r.status === "confirmed").length;
    const waitlisted = registrations.filter((r) => r.status === "waitlisted").length;
    const totalCapacity = events.reduce((sum, e) => sum + e.capacity, 0);
    return { confirmed, waitlisted, totalCapacity, eventCount: events.length };
  }, [events, registrations]);

  const filteredRegs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (r.status === "cancelled" && statusFilter !== "all") return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.eventTitle || "").toLowerCase().includes(q)
      );
    });
  }, [registrations, search, statusFilter]);

  async function refreshOverview() {
    const res = await fetch("/api/organiser/overview");
    if (res.ok) {
      const data = await res.json();
      setEvents(data.events);
      setRegistrations(data.registrations);
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/organiser/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          eventDate: new Date(eventDate).toISOString(),
          venue,
          capacity: Number(capacity),
          featured: false
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create event.");
        return;
      }
      setBanner(`Created "${data.event.title}".`);
      setTitle("");
      setDescription("");
      setVenue("");
      setCapacity(20);
      setShowCreate(false);
      await refreshOverview();
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelRegistration(regId: string) {
    setBanner("");
    const res = await fetch(`/api/registrations/${regId}/cancel`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setBanner(data.message || "Cancelled.");
      await refreshOverview();
    } else {
      setError(data.error || "Cancellation failed.");
    }
  }

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Events</span>
            <CalendarDays className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {metrics.eventCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Confirmed Seats</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {metrics.confirmed}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Waiting List</span>
            <Clock className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {metrics.waitlisted}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Capacity</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {metrics.totalCapacity}
          </p>
        </div>
      </div>

      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {banner}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Event Capacity Overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950">Event Capacity Overview</h2>
            <p className="text-xs text-slate-500">Live confirmed seats vs. waiting list per event.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="btn-primary !py-2 !text-xs"
          >
            <Plus className="h-4 w-4" />
            {showCreate ? "Hide Form" : "New Event"}
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreateEvent} className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
            <input
              className="input-field"
              placeholder="Event Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              className="input-field"
              placeholder="Category (e.g., AI & ML)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
            <input
              type="datetime-local"
              className="input-field"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
            />
            <input
              className="input-field"
              placeholder="Venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              required
            />
            <input
              type="number"
              min={1}
              max={5000}
              className="input-field"
              placeholder="Capacity"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              required
            />
            <textarea
              className="input-field md:col-span-2"
              rows={2}
              placeholder="Short event description…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <div className="md:col-span-2 flex justify-end gap-2">
              <button type="button" className="btn-secondary !py-2 !text-xs" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary !py-2 !text-xs">
                {saving ? "Creating…" : "Create Event"}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Event</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">Confirmed</th>
                <th className="py-3 pr-4">Waitlisted</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((evt) => (
                <tr key={evt.id}>
                  <td className="py-3 pr-4">
                    <strong className="font-semibold text-slate-950">{evt.title}</strong>
                    <span className="block text-xs text-slate-500">{evt.venue}</span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600">{evt.category}</td>
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900">
                    {evt.confirmedCount} / {evt.capacity}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-violet-700">{evt.waitlistCount}</td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        evt.isFull
                          ? "bg-violet-100 text-violet-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {evt.isFull ? "Full · Waitlist" : "Open"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Participant Directory */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950">Participants &amp; Waitlist</h2>
            <p className="text-xs text-slate-500">
              Cancelling a confirmed attendee automatically promotes the first waitlisted participant.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, event…"
                className="input-field !w-60 !py-2 !pl-9 !text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "confirmed" | "waitlisted")
              }
              aria-label="Filter by registration status"
              className="input-field !w-auto !py-2 !text-xs"
            >
              <option value="all">All statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="waitlisted">Waitlisted</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Participant</th>
                <th className="py-3 pr-4">Event</th>
                <th className="py-3 pr-4">Phone</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRegs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No matching registrations found.
                  </td>
                </tr>
              ) : (
                filteredRegs.map((reg) => (
                  <tr key={reg.id}>
                    <td className="py-3 pr-4">
                      <strong className="font-semibold text-slate-950">{reg.fullName}</strong>
                      <span className="block text-xs text-slate-500">{reg.email}</span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700">{reg.eventTitle}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{reg.phone}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          reg.status === "confirmed"
                            ? "bg-emerald-100 text-emerald-700"
                            : reg.status === "waitlisted"
                            ? "bg-violet-100 text-violet-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {reg.status === "waitlisted"
                          ? `Waitlist #${reg.waitlistPosition}`
                          : reg.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {reg.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleCancelRegistration(reg.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
