import type { BackendMode } from "@/lib/data/types";

export function Footer({ mode }: { mode: BackendMode }) {
  return (
    <footer className="border-t border-slate-200 bg-midnight-950 text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-5 py-8 text-sm md:flex-row md:items-center">
        <div>
          <strong className="font-display text-white">EventGrid</strong>
          <p className="mt-1 text-xs text-slate-400">
            DATHEON Full-Stack Internship — Week 4 (Task 8). Built with Next.js, TypeScript, Tailwind CSS, Supabase PostgreSQL &amp; Playwright.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-slate-300">
            Atomic Seat Locking
          </span>
          <span className="rounded-full border border-violet-500/40 bg-violet-500/10 px-3 py-1 font-mono text-violet-300">
            {mode === "supabase" ? "Backend: Supabase Auth + Postgres" : "Backend: Local SQLite Demo"}
          </span>
        </div>
      </div>
    </footer>
  );
}
