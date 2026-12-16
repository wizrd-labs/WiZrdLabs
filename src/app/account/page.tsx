import { io } from "next/cache";
import { Suspense } from "react";
import { AccountProfile } from "@/components/account-profile";
import { ProjectHistory } from "@/components/project-history";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { createAuthHref } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { redirect } from "next/navigation";

const projectHistoryColumns =
  "id, service_name_snapshot, offer_name_snapshot, status, created_at, updated_at" as const;

type ProjectHistoryItem = Pick<
  Tables<"projects">,
  | "id"
  | "service_name_snapshot"
  | "offer_name_snapshot"
  | "status"
  | "created_at"
  | "updated_at"
>;

type ProfileIdentity = Pick<
  Tables<"profiles">,
  "id" | "display_name" | "created_at"
>;
type AccountProfileRecord = ProfileIdentity &
  Pick<Tables<"profiles">, "avatar_path">;

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <PortalFrame hideWallpaper stepLabel="CUSTOMER ACCOUNT / PROFILE">
          <p className="route-loading" role="status">
            Loading your account…
          </p>
        </PortalFrame>
      }
    >
      <AccountPageContent />
    </Suspense>
  );
}

async function AccountPageContent() {
  await io();
  const supabase = await createClient();
  if (!supabase) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="Service hub"
        hideWallpaper
        stepLabel="PROFILE"
      >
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
      <PortalFrame
        backHref="/"
        backLabel="Service hub"
        hideWallpaper
        stepLabel="PROFILE"
      >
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

  const [profileResult, projectsResult] = await Promise.allSettled([
    supabase
      .from("profiles")
      .select("id, display_name, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("projects")
      .select(projectHistoryColumns)
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false }),
  ]);
  const profileIdentity: ProfileIdentity | null =
    profileResult.status === "fulfilled" ? profileResult.value.data : null;
  const profileError =
    profileResult.status === "rejected" ||
    (profileResult.status === "fulfilled" &&
      Boolean(profileResult.value.error));
  let profile: AccountProfileRecord | null = profileIdentity
    ? { ...profileIdentity, avatar_path: null }
    : null;
  const projects: ProjectHistoryItem[] =
    projectsResult.status === "fulfilled"
      ? (projectsResult.value.data ?? [])
      : [];
  const projectsError =
    projectsResult.status === "rejected" ||
    (projectsResult.status === "fulfilled" &&
      Boolean(projectsResult.value.error));
  let avatarUrl: string | null = null;
  let avatarErrorMessage: string | null = null;
  let avatarAvailable = false;
  if (profile) {
    const avatarPathResult = await supabase
      .from("profiles")
      .select("avatar_path")
      .eq("id", user.id)
      .maybeSingle();

    if (avatarPathResult.error) {
      avatarErrorMessage =
        "Profile-picture settings are unavailable. Please try again later.";
    } else {
      profile = {
        ...profile,
        avatar_path: avatarPathResult.data?.avatar_path ?? null,
      };
      avatarAvailable = true;
    }
  }
  if (profile?.avatar_path) {
    const avatarResult = await supabase.storage
      .from("profile-avatars")
      .createSignedUrl(profile.avatar_path, 60 * 60);
    if (avatarResult.error) {
      avatarErrorMessage =
        "Your profile picture could not be loaded. Please try again later.";
    } else {
      avatarUrl = avatarResult.data.signedUrl;
    }
  }
  const metadataDisplayName =
    typeof user.user_metadata.display_name === "string"
      ? user.user_metadata.display_name
      : null;
  if (profile && !profile.display_name && metadataDisplayName) {
    profile = { ...profile, display_name: metadataDisplayName };
  }

  return (
    <PortalFrame
      backHref="/"
      backLabel="Service hub"
      hideWallpaper
      stepLabel="PROFILE"
    >
      <AccountProfile
        avatarAvailable={avatarAvailable}
        avatarErrorMessage={avatarErrorMessage}
        avatarUrl={avatarUrl}
        email={user.email ?? ""}
        errorMessage={
          profileError
            ? "Your profile could not be loaded. Please try again later."
            : null
        }
        profile={profile}
        projectHistory={
          <ProjectHistory
            authorName={profile?.display_name || user.email || "Your profile"}
            avatarUrl={avatarUrl}
            error={projectsError}
            projects={projects}
          />
        }
      />
    </PortalFrame>
  );
}
