"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { EventItem, RegistrationItem, SessionUser } from "@/lib/data/types";

interface Props {
  event: EventItem;
  user: SessionUser | null;
}

export function RegistrationForm({ event: initialEvent, user }: Props) {
  const router = useRouter();
  const [event, setEvent] = useState(initialEvent);
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ message: string; registration: RegistrationItem } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim()
        })
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to complete registration.");
        return;
      }

      setEvent(data.event);
      setResult({ message: data.message, registration: data.registration });
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    const isWaitlisted = result.registration.status === "waitlisted";
    return (
      <div
        className={`rounded-2xl border p-6 ${
          isWaitlisted
            ? "border-violet-200 bg-violet-50/70"
            : "border-emerald-200 bg-emerald-50/70"
        }`}
        data-testid="registration-result"
      >
        <div className="flex items-start gap-3">
          {isWaitlisted ? (
            <Clock className="mt-0.5 h-6 w-6 shrink-0 text-violet-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
          )}
          <div>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                isWaitlisted ? "bg-violet-600 text-white" : "bg-emerald-600 text-white"
              }`}
            >
              {isWaitlisted
                ? `Waitlisted · Position #${result.registration.waitlistPosition}`
                : "Confirmed"}
            </span>
            <h3 className="mt-2 font-display text-lg font-bold text-slate-950">
              {isWaitlisted ? "You're on the waiting list" : "Seat reserved!"}
            </h3>
            <p className="mt-1 text-sm text-slate-700">{result.message}</p>
            <dl className="mt-4 space-y-1 text-xs text-slate-600">
              <div><strong className="text-slate-900">Name:</strong> {result.registration.fullName}</div>
              <div><strong className="text-slate-900">Email:</strong> {result.registration.email}</div>
              <div>
                <strong className="text-slate-900">Seats Filled:</strong> {event.confirmedCount} / {event.capacity}
              </div>
            </dl>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setError("");
              }}
              className="btn-secondary mt-5 !py-2 !text-xs"
            >
              Register Another Attendee
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-950">Live Seat Status</span>
          <span className="font-mono font-semibold text-violet-700" data-testid="live-seat-count">
            {event.confirmedCount} / {event.capacity} filled
          </span>
        </div>
        <p className="mt-1 text-slate-500">
          {event.isFull
            ? `Capacity reached (${event.waitlistCount} waitlisted). New submissions automatically join the waiting list.`
            : `${event.availableSeats} ${event.availableSeats === 1 ? "seat" : "seats"} remaining. Allocation is locked atomically on the server.`}
        </p>
      </div>

      {error && (
        <div
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
          role="alert"
          data-testid="registration-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="reg-fullname" className="mb-1.5 block text-xs font-semibold text-slate-700">
          Full Name
        </label>
        <input
          id="reg-fullname"
          type="text"
          className="input-field"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your full name"
          required
        />
      </div>

      <div>
        <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
          Email Address
        </label>
        <input
          id="reg-email"
          type="email"
          className="input-field"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
      </div>

      <div>
        <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold text-slate-700">
          Phone Number
        </label>
        <input
          id="reg-phone"
          type="tel"
          className="input-field"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98765 43210"
          required
        />
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
        {submitting
          ? "Securing seat…"
          : event.isFull
          ? "Join Waiting List"
          : "Confirm Registration"}
      </button>
    </form>
  );
}
