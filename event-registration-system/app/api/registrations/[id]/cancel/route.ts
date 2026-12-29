import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/data/auth";
import { cancelRegistration } from "@/lib/data/store";
import { AppError } from "@/lib/data/localDb";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please log in to cancel a registration.", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const result = await cancelRegistration(id, user);
    return NextResponse.json({
      message: result.promoted
        ? "Registration cancelled. The next waitlisted participant was automatically promoted to confirmed."
        : "Registration cancelled.",
      ...result
    });
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/registrations/cancel]", err);
    return NextResponse.json({ error: "Cancellation failed." }, { status: 500 });
  }
}
