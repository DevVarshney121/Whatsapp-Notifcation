import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Creates a SHA-256 hex hash for PINs and OTPs.
 */
export function hashSecret(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

/**
 * Constant-time comparison between a plain input and a stored SHA-256 hex hash.
 */
export function verifySecretHash(plainValue, expectedHash) {
  if (!plainValue || !expectedHash) return false;
  const inputBuf = Buffer.from(hashSecret(plainValue), "utf8");
  const expectedBuf = Buffer.from(String(expectedHash), "utf8");
  if (inputBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(inputBuf, expectedBuf);
}

/**
 * Creates a cookie-aware Supabase client on the backend (server-side only).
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
 * Signs in purely in server memory (without writing browser cookies).
 * Used for PIN verification, Forgot-PIN OTP, and Supabase keep-alive pings.
 */
export async function signInStatelessAdmin() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const email = process.env.SUPABASE_ADMIN_EMAIL;
  const password = process.env.SUPABASE_ADMIN_PASSWORD;

  if (!supabaseUrl || !supabaseKey || !email || !password) {
    throw new Error("Missing Supabase backend environment variables.");
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data?.user) {
    throw new Error(error?.message || "Admin auth failed.");
  }

  return { supabase, userId: data.user.id };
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
