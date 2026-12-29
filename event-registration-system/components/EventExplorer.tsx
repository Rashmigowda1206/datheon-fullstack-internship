"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react";
import type { EventItem } from "@/lib/data/types";

function formatEventDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function EventCard({ event }: { event: EventItem }) {
  const fillPct = Math.min(100, Math.round((event.confirmedCount / event.capacity) * 100));
  const statusTone = event.isFull
    ? "bg-violet-50 text-violet-700 border-violet-200"
    : event.availableSeats <= 3
    ? "bg-amber-50 text-amber-700 border-amber-200"
    : "bg-emerald-50 text-emerald-700 border-emerald-200";

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-md"
      data-testid={`event-card-${event.id}`}
    >
      <div className="h-1.5 w-full bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-600" />
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700">
            {event.category}
          </span>
          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusTone}`}>
            {event.isFull
              ? `Waitlist (${event.waitlistCount} waiting)`
              : `${event.availableSeats} ${event.availableSeats === 1 ? "seat" : "seats"} left`}
          </span>
        </div>

        <h3 className="font-display text-lg font-bold leading-snug text-slate-950 transition group-hover:text-violet-700">
          {event.title}
        </h3>
        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {event.description}
        </p>

        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-violet-600" />
            <span>{formatEventDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {event.confirmedCount} / {event.capacity} confirmed
            </span>
            <span className="font-mono">{fillPct}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                event.isFull ? "bg-violet-600" : "bg-gradient-to-r from-blue-600 to-violet-600"
              }`}
              style={{ width: `${fillPct}%` }}
            />
          </div>
        </div>

        <Link
          href={`/events/${event.id}`}
          className="btn-primary mt-5 w-full"
        >
          {event.isFull ? "Join Waiting List" : "View Details & Register"}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

export function EventExplorer({ events }: { events: EventItem[] }) {
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(events.map((e) => e.category)))],
    [events]
  );
  const [selected, setSelected] = useState("All");

  const featured = useMemo(() => events.filter((e) => e.featured), [events]);
  const filtered = useMemo(
    () => (selected === "All" ? events : events.filter((e) => e.category === selected)),
    [events, selected]
  );

  return (
    <div className="space-y-16">
      {featured.length > 0 && (
        <section id="featured">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-violet-600">
                Curated Highlights
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Featured Events
              </h2>
            </div>
            <p className="text-sm text-slate-500">Limited seating with instant waitlist protection.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      <section id="upcoming">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600">
              Full Schedule
            </span>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Upcoming Events
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter events by category">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selected === cat}
                onClick={() => setSelected(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selected === cat
                    ? "bg-slate-950 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-violet-400 hover:text-violet-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </section>
    </div>
  );
}
