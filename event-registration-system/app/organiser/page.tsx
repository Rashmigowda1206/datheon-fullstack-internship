import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/data/auth";
import { listAllRegistrations, listEvents } from "@/lib/data/store";
import { OrganiserDashboardClient } from "@/components/OrganiserDashboardClient";

export const dynamic = "force-dynamic";

export default async function OrganiserPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "organiser") {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center" data-testid="organiser-access-denied">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-rose-100 text-rose-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-rose-600">
          403 &middot; Access Denied
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950">
          Organiser access required
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {user
            ? `You are signed in as "${user.email}" (${user.role}). Only authorised organisers can view participant lists, waiting lists, or modify event capacities.`
            : "You must sign in with an organiser account to access this private dashboard."}
        </p>
        <div className="mt-7 flex justify-center gap-3">
          {!user && (
            <Link href="/login?next=/organiser" className="btn-primary">
              Sign In as Organiser
            </Link>
          )}
          <Link href="/" className="btn-secondary">
            Return to Public Events
          </Link>
        </div>
      </div>
    );
  }

  const [events, registrations] = await Promise.all([
    listEvents(),
    listAllRegistrations()
  ]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-8">
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-violet-600">
          Private Management Console
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
          Organiser Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage event capacities, review confirmed participants, monitor waiting lists, and search attendees.
        </p>
      </div>
      <OrganiserDashboardClient
        initialEvents={events}
        initialRegistrations={registrations}
      />
    </div>
  );
}
