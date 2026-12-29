"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calendar, CheckCircle2, Clock, MapPin } from "lucide-react";
import type { RegistrationItem } from "@/lib/data/types";

export function MyRegistrationsClient({ initial }: { initial: RegistrationItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function handleCancel(id: string) {
    setBusyId(id);
    setMessage("");
    try {
      const res = await fetch(`/api/registrations/${id}/cancel`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        setMessage(data.message || "Registration cancelled.");
        router.refresh();
      } else {
        setMessage(data.error || "Unable to cancel registration.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="font-display text-lg font-bold text-slate-900">No active registrations</h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events and reserve your seat in seconds.
          </p>
          <Link href="/" className="btn-primary mt-5">
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {items.map((reg) => {
            const isWaitlisted = reg.status === "waitlisted";
            return (
              <article
                key={reg.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isWaitlisted
                          ? "bg-violet-100 text-violet-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {isWaitlisted ? <Clock className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      {isWaitlisted ? `Waitlisted (#${reg.waitlistPosition})` : "Confirmed"}
                    </span>
                    <span className="font-mono text-xs text-slate-400">{reg.email}</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-950">
                    {reg.eventTitle || reg.eventId}
                  </h2>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    {reg.eventDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-violet-600" />
                        {new Date(reg.eventDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric"
                        })}
                      </span>
                    )}
                    {reg.venue && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-blue-600" />
                        {reg.venue}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Link href={`/events/${reg.eventId}`} className="btn-secondary !py-2 !text-xs">
                    Event Page
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCancel(reg.id)}
                    disabled={busyId === reg.id}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                  >
                    {busyId === reg.id ? "Cancelling…" : "Cancel"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
