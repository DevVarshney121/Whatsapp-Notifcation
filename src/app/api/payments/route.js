import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabaseServer";

/**
 * POST /api/payments
 * Marks a student's fee as "paid" (moves to Submitted list) or "unpaid" (keeps in Unpaid list)
 * for the selected billing month.
 */
export async function POST(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;

  try {
    const body = await request.json();
    const billing_month = String(body?.billing_month || "").trim();

    if (!/^\d{4}-\d{2}$/.test(billing_month)) {
      return NextResponse.json({ error: "Invalid month format (expected YYYY-MM)." }, { status: 400 });
    }

    // Optional action: reset all students in this month back to unpaid
    if (body?.action === "reset_month") {
      const { error } = await supabase
        .from("fee_payments")
        .update({ status: "unpaid", paid_at: null, updated_at: new Date().toISOString() })
        .eq("owner_id", userId)
        .eq("billing_month", billing_month);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    const student_id = Number(body?.student_id);
    const status = body?.status === "paid" ? "paid" : "unpaid";
    const amount_paid = Math.max(0, Number(body?.amount_paid || 0) || 0);
    const notes = String(body?.notes || "").trim();

    if (!student_id) {
      return NextResponse.json({ error: "Missing student_id." }, { status: 400 });
    }

    const payload = {
      owner_id: userId,
      student_id,
      billing_month,
      status,
      amount_paid,
      paid_at: status === "paid" ? new Date().toISOString() : null,
      notes,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("fee_payments")
      .upsert(payload, { onConflict: "student_id,billing_month" })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ payment: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to update payment status." },
      { status: 500 }
    );
  }
}
