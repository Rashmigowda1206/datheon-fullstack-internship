import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, ShieldCheck, Users } from "lucide-react";
import { getEventById } from "@/lib/data/store";
import { getCurrentUser } from "@/lib/data/auth";
import { RegistrationForm } from "@/components/RegistrationForm";

export const dynamic = "force-dynamic";

export default async function EventDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const [event, user] = await Promise.all([getEventById(id), getCurrentUser()]);
  if (!event) notFound();

  const formattedDate = new Date(event.eventDate).toLocaleString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-violet-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.9fr] lg:items-start">
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="hero-editorial p-8 text-white">
            <span className="inline-block rounded-full border border-violet-400/30 bg-violet-500/20 px-3 py-1 font-mono text-xs text-violet-200">
              {event.category}
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              {event.title}
            </h1>
            <div className="mt-5 flex flex-wrap gap-5 text-sm text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-violet-300" />
                {formattedDate}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-300" />
                {event.venue}
              </span>
            </div>
          </div>

          <div className="space-y-6 p-8">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">About this event</h2>
              <p className="mt-2 leading-relaxed text-slate-600">{event.description}</p>
            </div>

            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-3">
              <div>
                <span className="text-xs font-medium text-slate-500">Total Capacity</span>
                <p className="mt-1 font-display text-2xl font-bold text-slate-950">{event.capacity}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500">Confirmed</span>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-700">{event.confirmedCount}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500">Available / Waitlist</span>
                <p className="mt-1 font-display text-2xl font-bold text-violet-700">
                  {event.isFull ? `${event.waitlistCount} waiting` : event.availableSeats}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs text-slate-700">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
              <p>
                <strong>Concurrency-safe registration:</strong> Seat allocation executes atomically in the database (<code className="rounded bg-blue-100 px-1 py-0.5 font-mono text-[11px] text-blue-900">FOR UPDATE</code> row lock in PostgreSQL RPC / <code className="rounded bg-blue-100 px-1 py-0.5 font-mono text-[11px] text-blue-900">BEGIN IMMEDIATE</code> in local SQLite demo). If simultaneous requests race for the final seat, exactly one is confirmed and all others join the waiting list in order.
              </p>
            </div>
          </div>
        </article>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-100 text-violet-700">
              <Users className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">
                {event.isFull ? "Join Waiting List" : "Reserve Your Seat"}
              </h2>
              <p className="text-xs text-slate-500">Duplicate email registrations are blocked automatically.</p>
            </div>
          </div>

          <RegistrationForm event={event} user={user} />
        </aside>
      </div>
    </div>
  );
}
