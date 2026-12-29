import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isSupabaseConfigured, createSupabaseServerClient } from "@/lib/supabase/server";
import { localDeleteSession } from "@/lib/data/localDb";
import { LOCAL_SESSION_COOKIE } from "@/lib/data/auth";

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return NextResponse.json({ message: "Signed out." });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  localDeleteSession(token);

  const response = NextResponse.json({ message: "Signed out." });
  response.cookies.set(LOCAL_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0
  });
  return response;
}
