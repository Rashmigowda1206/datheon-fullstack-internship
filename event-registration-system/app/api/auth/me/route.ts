import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/data/auth";
import { getBackendMode } from "@/lib/data/store";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user, mode: getBackendMode() });
}
