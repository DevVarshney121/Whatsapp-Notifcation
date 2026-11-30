import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  hashSecret,
  signInStatelessAdmin,
  verifySecretHash,
} from "@/lib/supabaseServer";
import { cleanPhoneNumber } from "@/lib/whatsapp";

/**
 * Sends a 6-digit OTP to the owner's mobile number (8006234586) using whichever
 * SMS / WhatsApp provider is configured in environment variables:
 * 1) FAST2SMS_API_KEY (India SMS)
 * 2) TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM_NUMBER
 * 3) WHATSAPP_CLOUD_TOKEN + WHATSAPP_PHONE_NUMBER_ID (Meta WhatsApp OTP template)
 */
async function sendOtpToOwnerPhone(ownerPhone, otp) {
  const tenDigit = ownerPhone.slice(-10);

  // 1. Fast2SMS (Popular in India)
  if (process.env.FAST2SMS_API_KEY) {
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: process.env.FAST2SMS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: "q",
        message: `The Elite Stay PG PIN Reset OTP: ${otp}. Valid for 5 minutes.`,
        language: "english",
        flash: 0,
        numbers: tenDigit,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.return === false) {
      throw new Error(data?.message?.[0] || data?.message || "Fast2SMS send failed.");
    }
    return "SMS (Fast2SMS)";
  }

  // 2. Twilio SMS
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM_NUMBER
  ) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
    const body = new URLSearchParams({
      To: `+${ownerPhone}`,
      From: process.env.TWILIO_FROM_NUMBER,
      Body: `The Elite Stay PG PIN Reset OTP: ${otp}. Valid for 5 minutes.`,
    });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.message || "Twilio SMS send failed.");
    }
    return "SMS (Twilio)";
  }

  // 3. Official Meta WhatsApp Cloud API (if configured)
  if (process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
    const templateName = process.env.WHATSAPP_OTP_TEMPLATE || "pin_reset_otp";
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: ownerPhone,
          type: "template",
          template: {
            name: templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: otp }],
              },
            ],
          },
        }),
      }
    );
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || "WhatsApp Cloud API send failed.");
    }
    return "WhatsApp Cloud API";
  }

  return null;
}

/**
 * POST /api/auth/forgot-pin
 * Supports:
 * - action: "send_otp"      -> verifies owner number (8006234586) & sends 6-digit OTP
 * - action: "verify_otp"    -> verifies 6-digit OTP and updates 4-digit PIN
 * - action: "recovery_code" -> verifies optional RECOVERY_CODE env var and updates 4-digit PIN
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const action = String(body?.action || "");
    const { supabase, userId } = await signInStatelessAdmin();

    const { data: settings, error: settingsErr } = await supabase
      .from("app_settings")
      .select("owner_phone, otp_hash, otp_expires_at, otp_attempts")
      .eq("owner_id", userId)
      .maybeSingle();

    if (settingsErr) {
      return NextResponse.json({ error: settingsErr.message }, { status: 500 });
    }

    const configuredOwnerPhone = cleanPhoneNumber(
      process.env.OWNER_PHONE || settings?.owner_phone || "918006234586"
    );

    if (action === "send_otp") {
      const inputPhone = cleanPhoneNumber(body?.phone);
      if (!inputPhone || inputPhone.slice(-10) !== configuredOwnerPhone.slice(-10)) {
        return NextResponse.json(
          { error: "Sirf registered owner number (8006234586) par hi OTP bheja ja sakta hai." },
          { status: 403 }
        );
      }

      const otp = String(crypto.randomInt(100000, 1000000));
      const channel = await sendOtpToOwnerPhone(configuredOwnerPhone, otp);

      if (!channel) {
        return NextResponse.json(
          {
            providerMissing: true,
            error:
              "SMS OTP provider configured nahi hai. Vercel Environment Variables me FAST2SMS_API_KEY (ya Twilio / WHATSAPP_CLOUD_TOKEN) add karein, ya Recovery Code use karein.",
          },
          { status: 503 }
        );
      }

      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const { error: updateErr } = await supabase
        .from("app_settings")
        .update({
          otp_hash: hashSecret(otp),
          otp_expires_at: expiresAt,
          otp_attempts: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("owner_id", userId);

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        message: `OTP +91 ${configuredOwnerPhone.slice(-10)} par ${channel} se bhej diya gaya hai (5 min valid).`,
      });
    }

    if (action === "verify_otp") {
      const otp = String(body?.otp || "").trim();
      const newPin = String(body?.new_pin || "").trim();

      if (!/^\d{6}$/.test(otp)) {
        return NextResponse.json({ error: "6-digit OTP daalein." }, { status: 400 });
      }
      if (!/^\d{4}$/.test(newPin)) {
        return NextResponse.json({ error: "Naya PIN exactly 4 digits ka hona chahiye." }, { status: 400 });
      }

      if (!settings?.otp_hash || !settings?.otp_expires_at) {
        return NextResponse.json({ error: "Pehle Send OTP dabayein." }, { status: 400 });
      }
      if ((settings.otp_attempts || 0) >= 5) {
        return NextResponse.json(
          { error: "Zyada galat attempts ho gaye. Naya OTP bhejein." },
          { status: 429 }
        );
      }
      if (new Date(settings.otp_expires_at).getTime() < Date.now()) {
        return NextResponse.json(
          { error: "OTP expire ho gaya hai. Naya OTP bhejein." },
          { status: 400 }
        );
      }

      if (!verifySecretHash(otp, settings.otp_hash)) {
        await supabase
          .from("app_settings")
          .update({ otp_attempts: (settings.otp_attempts || 0) + 1 })
          .eq("owner_id", userId);
        return NextResponse.json({ error: "Galat OTP hai." }, { status: 401 });
      }

      const { error: saveErr } = await supabase
        .from("app_settings")
        .update({
          custom_pin_hash: hashSecret(newPin),
          otp_hash: null,
          otp_expires_at: null,
          otp_attempts: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("owner_id", userId);

      if (saveErr) {
        return NextResponse.json({ error: saveErr.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        message: "Naya 4-digit PIN set ho gaya! Ab naye PIN se unlock karein.",
      });
    }

    if (action === "recovery_code") {
      const code = String(body?.recovery_code || "").trim();
      const newPin = String(body?.new_pin || "").trim();
      const expectedCode = String(process.env.RECOVERY_CODE || "").trim();

      if (!expectedCode) {
        return NextResponse.json(
          {
            error:
              "RECOVERY_CODE Vercel/.env.local me set nahi hai. Setting me jakar RECOVERY_CODE add karein ya SMS OTP use karein.",
          },
          { status: 503 }
        );
      }
      if (!/^\d{4}$/.test(newPin)) {
        return NextResponse.json({ error: "Naya PIN 4 digits ka hona chahiye." }, { status: 400 });
      }
      if (!verifySecretHash(code, hashSecret(expectedCode))) {
        return NextResponse.json({ error: "Galat Recovery Code hai." }, { status: 401 });
      }

      const { error: saveErr } = await supabase
        .from("app_settings")
        .update({
          custom_pin_hash: hashSecret(newPin),
          otp_hash: null,
          otp_expires_at: null,
          otp_attempts: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("owner_id", userId);

      if (saveErr) {
        return NextResponse.json({ error: saveErr.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        message: "Naya 4-digit PIN set ho gaya! Ab naye PIN se unlock karein.",
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "PIN reset failed." },
      { status: 500 }
    );
  }
}
