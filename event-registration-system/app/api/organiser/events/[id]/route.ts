import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/data/auth";
import { updateEvent } from "@/lib/data/store";
import { eventUpsertSchema } from "@/lib/data/validation";
import { AppError } from "@/lib/data/localDb";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (user.role !== "organiser") {
    return NextResponse.json({ error: "Organiser privileges required." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const raw = await request.json().catch(() => null);
    const parsed = eventUpsertSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid event update." },
        { status: 400 }
      );
    }
    const event = await updateEvent(id, parsed.data);
    return NextResponse.json({ event });
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to update event." }, { status: 500 });
  }
}
