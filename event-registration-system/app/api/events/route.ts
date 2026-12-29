import { NextResponse } from "next/server";
import { getBackendMode, listEvents } from "@/lib/data/store";
import { AppError } from "@/lib/data/localDb";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || undefined;
    const events = await listEvents(category);
    return NextResponse.json({ events, mode: getBackendMode() });
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load events." }, { status: 500 });
  }
}
