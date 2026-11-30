import { NextResponse } from "next/server";
import {
  createSupabaseServer,
  hashSecret,
  signInStatelessAdmin,
  verifySecretHash,
} from "@/lib/supabaseServer";

/**
 * POST /api/auth/login
 * Verifies the 4-digit PIN (checks Supabase custom_pin_hash first, falls back to APP_PIN env)
 * and only sets browser session cookies when the PIN matches.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const submittedPin = String(body?.pin || "").trim();

    if (!/^\d{4}$/.test(submittedPin)) {
      return NextResponse.json({ error: "Please enter a valid 4-digit PIN." }, { status: 400 });
    }

    // Check if the owner updated their PIN via Forgot/Change PIN (stored hashed in Supabase)
    const { supabase: statelessClient, userId } = await signInStatelessAdmin();
    const { data: settings } = await statelessClient
      .from("app_settings")
      .select("custom_pin_hash")
      .eq("owner_id", userId)
      .maybeSingle();

    const fallbackHash = hashSecret(String(process.env.APP_PIN || "1234").trim());
    const activePinHash = settings?.custom_pin_hash || fallbackHash;

    if (!verifySecretHash(submittedPin, activePinHash)) {
      return NextResponse.json(
        { error: "Incorrect PIN. Please enter the correct 4-digit PIN." },
        { status: 401 }
      );
    }

    const email = process.env.SUPABASE_ADMIN_EMAIL;
    const password = process.env.SUPABASE_ADMIN_PASSWORD;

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
