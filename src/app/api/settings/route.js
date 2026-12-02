import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabaseServer";

const ALLOWED_FIELDS = [
  "pg_name",
  "fee_message_template",
  "fee_form_link",
  "attach_fee_link",
  "auto_prefix_name",
  "notice_message_template",
  "notice_link",
  "attach_notice_link",
  "thanks_message_template",
  "whatsapp_mode",
];

/**
 * PATCH /api/settings
 * Saves message templates, form links, PG name, and WhatsApp mode in Supabase.
 */
export async function PATCH(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;

  try {
    const body = await request.json();
    const updates = {
      owner_id: userId,
      updated_at: new Date().toISOString(),
    };

    for (const key of ALLOWED_FIELDS) {
      if (body[key] !== undefined) {
        if (key === "whatsapp_mode") {
          updates[key] = body[key] === "desktop" ? "desktop" : "web";
        } else if (typeof body[key] === "boolean") {
          updates[key] = body[key];
        } else {
          updates[key] = String(body[key]);
        }
      }
    }

    const { data, error } = await supabase
      .from("app_settings")
      .upsert(updates, { onConflict: "owner_id" })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ settings: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to save settings." },
      { status: 500 }
    );
  }
}
