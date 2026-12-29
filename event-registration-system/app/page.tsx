import Link from "next/link";
import { ShieldCheck, Sparkles, Users } from "lucide-react";
import { listEvents } from "@/lib/data/store";
import { EventExplorer } from "@/components/EventExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await listEvents();
  const totalCapacity = events.reduce((s, e) => s + e.capacity, 0);
  const totalOpen = events.reduce((s, e) => s + e.availableSeats, 0);

  return (
    <>
      <section className="hero-editorial text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 font-mono text-xs text-violet-200">
              <Sparkles className="h-3.5 w-3.5" />
              Editorial Event Platform &middot; Atomic Seat Allocation
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Curated tech events with guaranteed seat integrity.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Reserve limited seats with database-level locking, join automatic waiting lists when venues fill up, and manage attendance through a protected organiser dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#upcoming" className="btn-primary !px-6 !py-3">
                Explore Events
              </a>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
              >
                Create Account
              </Link>
            </div>
          </div>

          <div className="mt-12 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-violet-300">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <strong className="block font-display text-xl font-bold">{events.length} Events</strong>
                <span className="text-xs text-slate-400">{totalOpen} of {totalCapacity} seats open</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-blue-300">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <strong className="block font-display text-xl font-bold">Zero Overbooking</strong>
                <span className="text-xs text-slate-400">Row-locked Postgres RPC &amp; atomic TX</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-emerald-300">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <strong className="block font-display text-xl font-bold">Auto Waitlist</strong>
                <span className="text-xs text-slate-400">Ordered queue with cancel promotion</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-14">
        <EventExplorer events={events} />
      </div>
    </>
  );
}
