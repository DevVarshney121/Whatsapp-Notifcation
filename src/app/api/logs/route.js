import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabaseServer";

/**
 * POST /api/logs
 * Records when a WhatsApp message was sent or skipped in the queue.
 */
export async function POST(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;

  try {
    const body = await request.json();
    const student_id = Number(body?.student_id);
    const category =
      body?.category === "notice"
        ? "notice"
        : body?.category === "thanks"
        ? "thanks"
        : "fee";
    const billing_month = String(body?.billing_month || "");
    const message_text = String(body?.message_text || "").trim();
    const status = body?.status === "skipped" ? "skipped" : "sent";

    if (!student_id || !message_text) {
      return NextResponse.json({ error: "Missing student_id or message_text." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("message_logs")
      .insert({
        owner_id: userId,
        student_id,
        category,
        billing_month,
        message_text,
        status,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ log: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to save log." },
      { status: 500 }
    );
  }
}
