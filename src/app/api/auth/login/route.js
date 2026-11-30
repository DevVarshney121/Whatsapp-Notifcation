import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabaseServer";

function verifyPinSafely(submittedPin, expectedPin) {
  const hashA = crypto.createHash("sha256").update(String(submittedPin)).digest();
  const hashB = crypto.createHash("sha256").update(String(expectedPin)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * POST /api/auth/login
 * Verifies the 4-digit PIN and creates a secure backend Supabase session.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const submittedPin = String(body?.pin || "").trim();
    const expectedPin = String(process.env.APP_PIN || "1234").trim();

    if (!submittedPin) {
      return NextResponse.json({ error: "Please enter your 4-digit PIN." }, { status: 400 });
    }

    if (!verifyPinSafely(submittedPin, expectedPin)) {
      return NextResponse.json({ error: "Galat PIN hai. Kripya sahi 4-digit PIN daalein." }, { status: 401 });
    }

    const email = process.env.SUPABASE_ADMIN_EMAIL;
    const password = process.env.SUPABASE_ADMIN_PASSWORD;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Server auth credentials missing in .env.local." },
        { status: 500 }
      );
    }

    const supabase = await createSupabaseServer();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data?.session) {
      return NextResponse.json(
        { error: error?.message || "Supabase sign-in failed." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, userId: data.user.id });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Login request failed." },
      { status: 500 }
    );
  }
}
