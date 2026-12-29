import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data/auth";
import { listUserRegistrations } from "@/lib/data/store";
import { MyRegistrationsClient } from "@/components/MyRegistrationsClient";

export const dynamic = "force-dynamic";

export default async function MyRegistrationsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/my-registrations");
  }

  const registrations = await listUserRegistrations(user);

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <div className="mb-8">
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-violet-600">
          Participant Portal
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
          My Registrations
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Signed in as <strong>{user.email}</strong>. Cancelling a confirmed seat automatically promotes the first person on the waiting list.
        </p>
      </div>
      <MyRegistrationsClient initial={registrations} />
    </div>
  );
}
