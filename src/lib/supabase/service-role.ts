import "server-only";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";

export function createServiceRoleClient(): SupabaseClient<Database> {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "Supabase privileged client is not configured: SUPABASE_SECRET_KEY is missing.",
    );
  }
  if (!secretKey.startsWith("sb_secret_")) {
    throw new Error(
      "SUPABASE_SECRET_KEY must contain a Supabase secret API key with the sb_secret_ prefix.",
    );
  }

  const config = getSupabasePublicConfig();
  if (!config) {
    throw new Error(
      "Supabase public configuration is missing; configure the public project URL and publishable key.",
    );
  }

  return createClient<Database>(config.url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
