import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabaseServer";

/**
 * POST /api/custom-messages
 * Saves or clears a custom message for ONE specific student
 * (so e.g. 10 students get custom messages while the other 40 get the default message).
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
    const category = body?.category === "notice" ? "notice" : "fee";
    const billing_month = category === "notice" ? "global" : String(body?.billing_month || "").trim();
    const custom_text = String(body?.custom_text || "").trim();

    if (!student_id || !billing_month) {
      return NextResponse.json({ error: "Missing student_id or billing_month." }, { status: 400 });
    }

    // Empty text resets this student back to the saved default message
    if (!custom_text) {
      const { error } = await supabase
        .from("custom_messages")
        .delete()
        .eq("owner_id", userId)
        .eq("student_id", student_id)
        .eq("category", category)
        .eq("billing_month", billing_month);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ cleared: true });
    }

    const { data, error } = await supabase
      .from("custom_messages")
      .upsert(
        {
          owner_id: userId,
          student_id,
          category,
          billing_month,
          custom_text,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "student_id,category,billing_month" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ customMessage: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to save custom message." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/custom-messages?category=fee&billing_month=2026-11
 * Clears ALL custom overrides for that category/month so everyone uses the default message again.
 */
export async function DELETE(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") === "notice" ? "notice" : "fee";
  const billing_month =
    category === "notice" ? "global" : String(searchParams.get("billing_month") || "").trim();

  if (!billing_month) {
    return NextResponse.json({ error: "Missing billing_month." }, { status: 400 });
  }

  const { error } = await supabase
    .from("custom_messages")
    .delete()
    .eq("owner_id", userId)
    .eq("category", category)
    .eq("billing_month", billing_month);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
