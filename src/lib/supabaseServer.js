import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Creates a Supabase client on the backend (server-side only).
 * All database queries run from the Next.js server so API keys never leak to the browser.
 */
export async function createSupabaseServer() {
  const cookieStore = await cookies();
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY in .env.local");
  }

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where cookies are read-only; proxy refreshes them.
        }
      },
    },
  });
}

/**
 * Checks if the admin is currently unlocked via Supabase Auth session.
 * Returns { supabase, userId } if unlocked, or null if locked.
 */
export async function getAuthenticatedContext() {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return null;
  }

  return {
    supabase,
    userId: data.claims.sub,
  };
}
