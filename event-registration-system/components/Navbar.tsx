"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import type { BackendMode, SessionUser } from "@/lib/data/types";

interface NavbarProps {
  initialUser: SessionUser | null;
  mode: BackendMode;
}

export function Navbar({ initialUser, mode }: NavbarProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-sm">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block font-display text-base font-extrabold tracking-tight text-slate-950">
              EventGrid
            </span>
            <span className="hidden font-mono text-[10px] text-slate-500 sm:block">
              {mode === "supabase" ? "Supabase PostgreSQL" : "Local SQLite Demo Mode"}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <Link
            href="/"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
          >
            Events
          </Link>
          {initialUser && (
            <Link
              href="/my-registrations"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
            >
              My Registrations
            </Link>
          )}
          <Link
            href="/organiser"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
          >
            <ShieldCheck className="h-4 w-4" />
            Organiser
          </Link>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {initialUser ? (
            <>
              <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                <span className="font-semibold text-slate-950">{initialUser.fullName}</span>
                <span className="ml-1.5 rounded-full bg-violet-100 px-2 py-0.5 font-mono text-[10px] uppercase text-violet-700">
                  {initialUser.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="btn-secondary !px-3.5 !py-2 !text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-secondary !px-4 !py-2">
                Log In
              </Link>
              <Link href="/register" className="btn-primary !px-4 !py-2">
                Create Account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 md:hidden"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-5 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              Events
            </Link>
            {initialUser && (
              <Link
                href="/my-registrations"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                My Registrations
              </Link>
            )}
            <Link
              href="/organiser"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              Organiser Dashboard
            </Link>
            <div className="mt-2 border-t border-slate-100 pt-3">
              {initialUser ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="btn-secondary w-full"
                >
                  Log Out ({initialUser.fullName})
                </button>
              ) : (
                <div className="flex gap-2">
                  <Link href="/login" onClick={() => setMenuOpen(false)} className="btn-secondary flex-1">
                    Log In
                  </Link>
                  <Link href="/register" onClick={() => setMenuOpen(false)} className="btn-primary flex-1">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
