import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { SpellcastAccounts } from "@/components/spellcast-accounts";
import { createAuthHref } from "@/lib/auth-routes";
import { getSingleQueryValue, type RouteSearchParams } from "@/lib/route-query";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { redirect } from "next/navigation";

type SpellcastPageProps = {
  searchParams: RouteSearchParams;
};

function getConnectionFeedback(
  query: Record<string, string | string[] | undefined>,
): { tone: "error" | "success"; message: string } | null {
  const error = getSingleQueryValue(query.error);
  if (error || ["error", "failed"].includes(getSingleQueryValue(query.status) ?? "")) {
    return {
      tone: "error",
      message:
        error === "access_denied"
          ? "Connection was cancelled. No account was added."
          : "Facebook and Instagram could not be connected. Please try again.",
    };
  }

  const status = getSingleQueryValue(query.status)?.toLowerCase();
  const connected = getSingleQueryValue(query.connected)?.toLowerCase();
  const success = getSingleQueryValue(query.success)?.toLowerCase();
  if (
    status === "connected" ||
    status === "success" ||
    connected === "true" ||
    connected === "1" ||
    success === "true" ||
    success === "1"
  ) {
    return {
      tone: "success",
      message: "Your social account connection is complete.",
    };
  }

  return null;
}

export default function SpellcastPage({ searchParams }: SpellcastPageProps) {
  return (
    <Suspense fallback={<SpellcastLoading />}>
      <SpellcastPageContent searchParams={searchParams} />
    </Suspense>
  );
}

function SpellcastLoading() {
  return (
    <PortalFrame className="portal-frame--spellcast" hideWallpaper>
      <div className="spellcast-server-loading" role="status">
        <span aria-hidden="true" className="spellcast-server-loading__mark">
          <Sparkles size={22} />
        </span>
        <p>Preparing your Spellcast workspace…</p>
      </div>
    </PortalFrame>
  );
}

async function SpellcastPageContent({ searchParams }: SpellcastPageProps) {
  await connection();
  const supabase = await createClient();
  if (!supabase) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="Service hub"
        className="portal-frame--spellcast"
        hideWallpaper
      >
        <RouteNotice
          description="Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the root .env.local file, then restart the app."
          eyebrow="AUTH NOT CONFIGURED"
          title="Spellcast is unavailable."
        />
      </PortalFrame>
    );
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  const query = await searchParams;

  if (!user) {
    redirect(createAuthHref("/login", "/spellcast"));
  }

  if (error) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="Service hub"
        className="portal-frame--spellcast"
        hideWallpaper
      >
        <RouteNotice
          actionHref={createAuthHref("/login", "/spellcast")}
          actionLabel="Sign in again"
          description="We could not verify your current session. Sign in again to continue."
          eyebrow="SESSION CHECK FAILED"
          title="Spellcast could not be loaded."
        />
      </PortalFrame>
    );
  }

  return (
    <PortalFrame
      className="portal-frame--spellcast"
      hideWallpaper
    >
      <SpellcastAccounts initialFeedback={getConnectionFeedback(query)} />
    </PortalFrame>
  );
}
