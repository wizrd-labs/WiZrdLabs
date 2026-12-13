import { Suspense } from "react";
import { AccountProfile } from "@/components/account-profile";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { createAuthHref } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="CUSTOMER ACCOUNT / PROFILE">
          <p className="route-loading" role="status">
            Loading your profile…
          </p>
        </PortalFrame>
      }
    >
      <AccountPageContent />
    </Suspense>
  );
}

async function AccountPageContent() {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="PROFILE">
        <RouteNotice
          description="Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the root .env.local file, then restart the app."
          eyebrow="AUTH NOT CONFIGURED"
          title="Your profile is unavailable."
        />
      </PortalFrame>
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="PROFILE">
        <RouteNotice
          actionHref={createAuthHref("/login", "/account")}
          actionLabel="Sign in again"
          description="We could not verify your current session. Sign in again to continue."
          eyebrow="SESSION CHECK FAILED"
          title="Your profile could not be loaded."
        />
      </PortalFrame>
    );
  }

  if (!user) {
    redirect(createAuthHref("/login", "/account"));
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, display_name, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <PortalFrame backHref="/" backLabel="Service hub" stepLabel="PROFILE">
      <AccountProfile
        email={user.email ?? ""}
        errorMessage={
          profileError
            ? "Your profile could not be loaded. Please try again later."
            : null
        }
        profile={profile}
      />
    </PortalFrame>
  );
}
