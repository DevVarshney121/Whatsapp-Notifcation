import { NextResponse } from "next/server";
import {
  getAuthenticatedContext,
  hashSecret,
  verifySecretHash,
} from "@/lib/supabaseServer";

/**
 * POST /api/auth/change-pin
 * Allows the unlocked admin to change the 4-digit PIN directly from History/Settings.
 */
export async function POST(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;

  try {
    const body = await request.json();
    const currentPin = String(body?.current_pin || "").trim();
    const newPin = String(body?.new_pin || "").trim();

    if (!/^\d{4}$/.test(currentPin) || !/^\d{4}$/.test(newPin)) {
      return NextResponse.json(
        { error: "Current aur Naya PIN dono 4 digits ke hone chahiye." },
        { status: 400 }
      );
    }

    const { data: settings } = await supabase
      .from("app_settings")
      .select("custom_pin_hash")
      .eq("owner_id", userId)
      .maybeSingle();

    const fallbackHash = hashSecret(String(process.env.APP_PIN || "1234").trim());
    const activeHash = settings?.custom_pin_hash || fallbackHash;

    if (!verifySecretHash(currentPin, activeHash)) {
      return NextResponse.json({ error: "Purana PIN galat hai." }, { status: 401 });
    }

    const { error } = await supabase
      .from("app_settings")
      .update({
        custom_pin_hash: hashSecret(newPin),
        updated_at: new Date().toISOString(),
      })
      .eq("owner_id", userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, message: "PIN successfully update ho gaya!" });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "PIN update failed." },
      { status: 500 }
    );
  }
}
