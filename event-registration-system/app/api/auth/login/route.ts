import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/data/validation";
import { isSupabaseConfigured, createSupabaseServerClient } from "@/lib/supabase/server";
import { AppError, localLoginUser } from "@/lib/data/localDb";
import { LOCAL_SESSION_COOKIE, sessionCookieOptions } from "@/lib/data/auth";

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password
      });
      if (error || !data.user) {
        return NextResponse.json(
          { error: "Invalid email or password.", code: "INVALID_CREDENTIALS" },
          { status: 401 }
        );
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email, role")
        .eq("id", data.user.id)
        .single();

      return NextResponse.json({
        message: "Signed in successfully.",
        user: {
          id: data.user.id,
          fullName: profile?.full_name || data.user.email?.split("@")[0] || "Participant",
          email: (profile?.email || data.user.email || "").toLowerCase(),
          role: profile?.role === "organiser" ? "organiser" : "participant"
        }
      });
    }

    const { user, sessionToken } = localLoginUser(parsed.data);
    const response = NextResponse.json({ message: "Signed in successfully.", user });
    response.cookies.set(LOCAL_SESSION_COOKIE, sessionToken, sessionCookieOptions());
    return response;
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[auth/login]", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
