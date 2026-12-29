import { NextResponse } from "next/server";
import { registerUserSchema } from "@/lib/data/validation";
import { isSupabaseConfigured, createSupabaseServerClient } from "@/lib/supabase/server";
import { AppError, localRegisterUser } from "@/lib/data/localDb";
import { LOCAL_SESSION_COOKIE, sessionCookieOptions } from "@/lib/data/auth";

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = registerUserSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { data: { full_name: parsed.data.fullName } }
      });
      if (error) {
        const status = /already registered/i.test(error.message) ? 409 : 400;
        return NextResponse.json({ error: error.message, code: "AUTH_ERROR" }, { status });
      }
      return NextResponse.json(
        {
          message: "Account created successfully.",
          user: data.user
            ? {
                id: data.user.id,
                fullName: parsed.data.fullName,
                email: parsed.data.email,
                role: "participant"
              }
            : null,
          requiresEmailConfirmation: !data.session
        },
        { status: 201 }
      );
    }

    const { user, sessionToken } = localRegisterUser(parsed.data);
    const response = NextResponse.json(
      { message: "Account created successfully.", user },
      { status: 201 }
    );
    response.cookies.set(LOCAL_SESSION_COOKIE, sessionToken, sessionCookieOptions());
    return response;
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[auth/register]", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
