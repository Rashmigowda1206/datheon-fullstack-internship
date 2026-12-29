import { NextResponse } from "next/server";
import { eventRegistrationSchema } from "@/lib/data/validation";
import { getCurrentUser } from "@/lib/data/auth";
import { listUserRegistrations, registerForEvent } from "@/lib/data/store";
import { AppError } from "@/lib/data/localDb";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }
  const registrations = await listUserRegistrations(user);
  return NextResponse.json({ registrations });
}

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = eventRegistrationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid registration details.",
          code: "VALIDATION_ERROR"
        },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const result = await registerForEvent({
      ...parsed.data,
      userId: user?.id || null
    });

    const isWaitlisted = result.registration.status === "waitlisted";
    return NextResponse.json(
      {
        message: isWaitlisted
          ? `Event is at full capacity. You have been added to the waiting list at position #${result.registration.waitlistPosition}.`
          : "Your seat is confirmed!",
        registration: result.registration,
        event: result.event
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/registrations]", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
