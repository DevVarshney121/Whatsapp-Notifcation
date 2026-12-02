import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabaseServer";
import { getCurrentMonthKey } from "@/lib/months";

/**
 * GET /api/dashboard?month=2026-11
 * Loads settings, all students (with their fee status for the chosen month),
 * per-student custom messages, and recent WhatsApp send logs.
 */
export async function GET(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App locked. Please enter PIN." }, { status: 401 });
  }

  const { supabase, userId } = auth;
  const { searchParams } = new URL(request.url);
  const requestedMonth = searchParams.get("month") || "";
  const month = /^\d{4}-\d{2}$/.test(requestedMonth)
    ? requestedMonth
    : getCurrentMonthKey();

  try {
    const [settingsRes, studentsRes, paymentsRes, customFeeRes, customNoticeRes, logsRes] =
      await Promise.all([
        supabase
          .from("app_settings")
          .select("*")
          .eq("owner_id", userId)
          .maybeSingle(),
        supabase
          .from("students")
          .select("*")
          .eq("owner_id", userId)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("fee_payments")
          .select("*")
          .eq("owner_id", userId)
          .eq("billing_month", month),
        supabase
          .from("custom_messages")
          .select("*")
          .eq("owner_id", userId)
          .eq("category", "fee")
          .eq("billing_month", month),
        supabase
          .from("custom_messages")
          .select("*")
          .eq("owner_id", userId)
          .eq("category", "notice")
          .eq("billing_month", "global"),
        supabase
          .from("message_logs")
          .select("*")
          .eq("owner_id", userId)
          .order("sent_at", { ascending: false })
          .limit(120),
      ]);

    const firstError =
      settingsRes.error ||
      studentsRes.error ||
      paymentsRes.error ||
      customFeeRes.error ||
      customNoticeRes.error ||
      logsRes.error;

    if (firstError) {
      return NextResponse.json({ error: firstError.message }, { status: 500 });
    }

    // Create default settings row automatically if missing
    let settings = settingsRes.data;
    if (!settings) {
      const { data: createdSettings, error: createErr } = await supabase
        .from("app_settings")
        .insert({ owner_id: userId })
        .select("*")
        .single();
      if (createErr) {
        return NextResponse.json({ error: createErr.message }, { status: 500 });
      }
      settings = createdSettings;
    }

    // Index payments & custom messages by student_id for O(1) lookup
    const paymentByStudent = new Map();
    for (const p of paymentsRes.data || []) {
      paymentByStudent.set(p.student_id, p);
    }

    const customFeeByStudent = new Map();
    for (const c of customFeeRes.data || []) {
      customFeeByStudent.set(c.student_id, c.custom_text);
    }

    const customNoticeByStudent = new Map();
    for (const c of customNoticeRes.data || []) {
      customNoticeByStudent.set(c.student_id, c.custom_text);
    }

    // Track last sent timestamps per student for fee (this month), thanks (this month), and notice
    const lastFeeSent = new Map();
    const lastThanksSent = new Map();
    const lastNoticeSent = new Map();
    for (const log of logsRes.data || []) {
      if (log.status !== "sent") continue;
      if (log.category === "fee" && log.billing_month === month && !lastFeeSent.has(log.student_id)) {
        lastFeeSent.set(log.student_id, log.sent_at);
      }
      if (log.category === "thanks" && log.billing_month === month && !lastThanksSent.has(log.student_id)) {
        lastThanksSent.set(log.student_id, log.sent_at);
      }
      if (log.category === "notice" && !lastNoticeSent.has(log.student_id)) {
        lastNoticeSent.set(log.student_id, log.sent_at);
      }
    }

    const rawStudents = studentsRes.data || [];
    const studentNameMap = new Map(rawStudents.map((s) => [s.id, s.name]));

    const students = rawStudents.map((student) => {
      const payment = paymentByStudent.get(student.id);
      const feeStatus = payment?.status === "paid" ? "paid" : "unpaid";

      return {
        ...student,
        fee_status: feeStatus,
        amount_paid: payment?.amount_paid ?? student.monthly_fee ?? 0,
        paid_at: payment?.paid_at || null,
        payment_notes: payment?.notes || "",
        custom_fee_msg: customFeeByStudent.get(student.id) || "",
        custom_notice_msg: customNoticeByStudent.get(student.id) || "",
        last_fee_sent_at: lastFeeSent.get(student.id) || null,
        last_thanks_sent_at: lastThanksSent.get(student.id) || null,
        last_notice_sent_at: lastNoticeSent.get(student.id) || null,
      };
    });

    const logs = (logsRes.data || []).map((log) => ({
      ...log,
      student_name: studentNameMap.get(log.student_id) || "Student",
    }));

    // Never send PIN or OTP hashes to the frontend
    const safeSettings = { ...settings };
    delete safeSettings.custom_pin_hash;
    delete safeSettings.otp_hash;
    delete safeSettings.otp_expires_at;
    delete safeSettings.otp_attempts;

    return NextResponse.json({
      month,
      settings: safeSettings,
      students,
      logs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to load dashboard data." },
      { status: 500 }
    );
  }
}
