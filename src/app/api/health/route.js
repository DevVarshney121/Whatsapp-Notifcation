import { NextResponse } from "next/server";
import { signInStatelessAdmin } from "@/lib/supabaseServer";

/**
 * GET /api/health
 * Lightweight database ping endpoint called by Vercel Cron & GitHub Actions
 * so Supabase Free Tier stays active and never pauses after 7 days of inactivity.
 */
export async function GET() {
  try {
    const { supabase, userId } = await signInStatelessAdmin();
    const { data, error } = await supabase
      .from("app_settings")
      .select("id")
      .eq("owner_id", userId)
      .limit(1);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      database: "active",
      rowsChecked: data?.length || 0,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Health check failed" },
      { status: 500 }
    );
  }
}
