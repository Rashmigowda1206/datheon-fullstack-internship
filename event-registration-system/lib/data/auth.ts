import { cookies } from "next/headers";
import { isSupabaseConfigured, createSupabaseServerClient } from "../supabase/server";
import { localGetUserBySessionToken } from "./localDb";
import type { SessionUser, UserRole } from "./types";

export const LOCAL_SESSION_COOKIE = "eg_session";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") === true,
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, email, role")
      .eq("id", user.id)
      .single();

    return {
      id: user.id,
      fullName:
        profile?.full_name ||
        (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split("@")[0] ||
        "Participant",
      email: (profile?.email || user.email || "").toLowerCase(),
      role: (profile?.role === "organiser" ? "organiser" : "participant") as UserRole
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  return localGetUserBySessionToken(token);
}
