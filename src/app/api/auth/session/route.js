import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabaseServer";

/**
 * GET /api/auth/session
 * Returns whether the app is currently unlocked.
 */
export async function GET() {
  try {
    const auth = await getAuthenticatedContext();
    return NextResponse.json({ authenticated: Boolean(auth) });
  } catch {
    return NextResponse.json({ authenticated: false });
  }
}
