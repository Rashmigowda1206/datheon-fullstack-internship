import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/data/auth";
import { listAllRegistrations, listEvents } from "@/lib/data/store";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }
  if (user.role !== "organiser") {
    return NextResponse.json(
      { error: "Organiser privileges required.", code: "FORBIDDEN" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("q") || undefined;

  const [events, registrations] = await Promise.all([
    listEvents(),
    listAllRegistrations(search)
  ]);

  return NextResponse.json({ events, registrations });
}
