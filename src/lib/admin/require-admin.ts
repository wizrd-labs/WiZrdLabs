import "server-only";

import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export type AdminRole = "owner";

export class AdminAccessError extends Error {
  constructor(
    readonly status: 401 | 403 | 503,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "AdminAccessError";
  }
}

export async function requireAdmin(): Promise<{
  user: User;
  role: AdminRole;
}> {
  const supabase = await createClient();
  if (!supabase) {
    throw new AdminAccessError(503, "Admin access is not configured.");
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || data.user.is_anonymous) {
    throw new AdminAccessError(401, "Sign in to access the Command Center.");
  }

  const serviceClient = createServiceRoleClient();
  const { data: membership, error: membershipError } = await serviceClient
    .from("admin_memberships")
    .select("user_id, role, active")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (membershipError) {
    throw new AdminAccessError(
      503,
      "Admin access could not be verified.",
      { cause: membershipError },
    );
  }
  if (!membership || !membership.active || membership.role !== "owner") {
    throw new AdminAccessError(403, "This account is not an active owner.");
  }

  return { user: data.user, role: "owner" };
}

export function adminAccessResponse(error: unknown): Response | null {
  if (!(error instanceof AdminAccessError)) {
    return null;
  }

  return Response.json(
    { error: error.message },
    {
      status: error.status,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
