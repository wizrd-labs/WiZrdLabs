import { Suspense } from "react";
import { RouteNotice } from "@/components/route-notice";
import { SubmissionState } from "@/components/submission-state";
import { PortalFrame } from "@/components/portal-frame";
import {
  createBriefHref,
  createConfirmationHref,
  getPackage,
  getService,
} from "@/data/services";
import { createAuthHref } from "@/lib/auth-routes";
import {
  getLegacyProjectDraftKeys,
  getProjectDraftKey,
} from "@/lib/project-draft";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

type ConfirmationPageProps = {
  searchParams: RouteSearchParams;
};

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const confirmationProjectColumns =
  "id, service_key, offer_key, offer_type, service_name_snapshot, offer_name_snapshot, business_context, updated_at, status" as const;

type ConfirmationProject = Pick<
  Tables<"projects">,
  | "id"
  | "service_key"
  | "offer_key"
  | "offer_type"
  | "service_name_snapshot"
  | "offer_name_snapshot"
  | "business_context"
  | "updated_at"
  | "status"
>;

type ConfirmationLookup =
  | { status: "unavailable" }
  | { status: "unauthenticated" }
  | { status: "missing" }
  | { status: "found"; project: ConfirmationProject };

async function loadConfirmationProject(
  projectId: string,
): Promise<ConfirmationLookup> {
  try {
    const client = await createClient();
    if (!client) {
      return { status: "unavailable" };
    }

    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser();
    if (authError || !user) {
      return { status: "unauthenticated" };
    }

    const { data: project, error: projectError } = await client
      .from("projects")
      .select(confirmationProjectColumns)
      .eq("id", projectId)
      .maybeSingle();

    if (projectError || !project) {
      return { status: "missing" };
    }
    return { status: "found", project };
  } catch {
    return { status: "unavailable" };
  }
}

export default function ConfirmationPage({
  searchParams,
}: ConfirmationPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="06 / PROJECT STATUS">
          <p className="route-loading" role="status">
            Loading your project…
          </p>
        </PortalFrame>
      }
    >
      <ConfirmationPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ConfirmationPageContent({
  searchParams,
}: ConfirmationPageProps) {
  const query = await searchParams;
  const projectId = getSingleQueryValue(query.project);
  const cleanupWarning = getSingleQueryValue(query.draftCleanup) === "1";

  if (!projectId || !projectIdPattern.test(projectId)) {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="06 / STATUS">
        <RouteNotice
          description="Open the confirmation link returned after creating a project."
          eyebrow="PROJECT NOT FOUND"
          title="This project link is not valid."
        />
      </PortalFrame>
    );
  }

  const confirmationHref = createConfirmationHref(
    projectId.toLowerCase(),
    cleanupWarning,
  );
  const lookup = await loadConfirmationProject(projectId);

  if (lookup.status === "unavailable") {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="06 / STATUS">
        <RouteNotice
          description="Project details are temporarily unavailable. Please try again later."
          eyebrow="PROJECT UNAVAILABLE"
          title="We could not load this project."
        />
      </PortalFrame>
    );
  }

  if (lookup.status === "unauthenticated") {
    return (
      <PortalFrame
        backHref="/"
        backLabel="Service hub"
        stepLabel="06 / PROJECT STATUS"
      >
        <RouteNotice
          actionHref={createAuthHref("/login", confirmationHref)}
          actionLabel="Sign in to view your project"
          description="Sign in with the customer account that created this project."
          eyebrow="CUSTOMER SIGN IN REQUIRED"
          title="Your project details are private."
        />
      </PortalFrame>
    );
  }

  if (lookup.status === "missing") {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="06 / STATUS">
        <RouteNotice
          description="The project may not exist, or it may not be accessible to this customer account."
          eyebrow="PROJECT UNAVAILABLE"
          title="We could not find this project."
        />
      </PortalFrame>
    );
  }

  const service = getService(lookup.project.service_key);
  const offer = service
    ? getPackage(service, lookup.project.offer_key)
    : undefined;
  const legacyStorageKeys =
    service && offer
      ? getLegacyProjectDraftKeys(
          service.legacyIds,
          "legacyIds" in offer ? offer.legacyIds : undefined,
        )
      : [];

  return (
    <PortalFrame
      backHref={
        cleanupWarning
          ? "/"
            : createBriefHref(
              lookup.project.service_key,
              lookup.project.offer_key,
                lookup.project.id,
            )
      }
      backLabel={cleanupWarning ? "Service hub" : "Brief review"}
      stepLabel="06 / PROJECT STATUS"
    >
      <SubmissionState
        cleanupWarning={cleanupWarning}
        context={lookup.project.business_context}
        draftKey={getProjectDraftKey(
          lookup.project.service_key,
          lookup.project.offer_key,
        )}
        legacyDraftKeys={legacyStorageKeys}
        project={lookup.project}
        updatedAt={lookup.project.updated_at}
      />
    </PortalFrame>
  );
}
