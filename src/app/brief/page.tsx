import { Suspense } from "react";
import { BriefScreen } from "@/components/brief-screen";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import {
  createBriefHref,
  createConsultationHref,
  getLegacyServiceNotice,
  getPackage,
  getService,
} from "@/data/services";
import { createAuthHref } from "@/lib/auth-routes";
import { getSingleQueryValue, type RouteSearchParams } from "@/lib/route-query";
import { createClient } from "@/lib/supabase/server";
import { readStoredProjectContext } from "@/lib/project-context";
import { redirect } from "next/navigation";

type BriefPageProps = {
  searchParams: RouteSearchParams;
};

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const briefProjectColumns =
  "id, service_key, offer_key, business_context, status" as const;

export default function BriefPage({ searchParams }: BriefPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="05 / BRIEF REVIEW">
          <p className="route-loading" role="status">
            Preparing your draft…
          </p>
        </PortalFrame>
      }
    >
      <BriefPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BriefPageContent({ searchParams }: BriefPageProps) {
  const query = await searchParams;
  const serviceId = getSingleQueryValue(query.service);
  const projectId = getSingleQueryValue(query.project);
  const service = getService(serviceId);
  const packageOption = service
    ? getPackage(service, getSingleQueryValue(query.package))
    : undefined;

  if (!service || !packageOption) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="All categories"
        stepLabel="05 / BRIEF REVIEW"
      >
        <RouteNotice
          description={
            getLegacyServiceNotice(serviceId)?.description ??
            "Return to the service hub and choose a valid service and package first."
          }
          eyebrow="SELECTION NOT FOUND"
          title={
            getLegacyServiceNotice(serviceId)?.title ??
            "This project brief link is not valid."
          }
        />
      </PortalFrame>
    );
  }

  if (!projectId || !projectIdPattern.test(projectId)) {
    return (
      <PortalFrame
        backHref={createConsultationHref(service.id, packageOption.id)}
        backLabel="Consultation"
        stepLabel="05 / BRIEF REVIEW"
      >
        <RouteNotice
          actionHref={createConsultationHref(service.id, packageOption.id)}
          actionLabel="Open saved consultation"
          description="A brief can only be reviewed after its consultation project has been created."
          eyebrow="SAVED PROJECT REQUIRED"
          title="Start or resume your consultation first."
        />
      </PortalFrame>
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="05 / BRIEF REVIEW">
        <RouteNotice
          description="The customer account service is temporarily unavailable."
          eyebrow="BRIEF UNAVAILABLE"
          title="We could not verify your account."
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
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="05 / BRIEF REVIEW">
        <RouteNotice
          description="Your customer session could not be verified. Please sign in again."
          eyebrow="SESSION CHECK FAILED"
          title="Your project brief could not be loaded."
        />
      </PortalFrame>
    );
  }
  if (!user) {
    redirect(
      createAuthHref(
        "/login",
        createBriefHref(service.id, packageOption.id, projectId.toLowerCase()),
      ),
    );
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select(briefProjectColumns)
    .eq("id", projectId.toLowerCase())
    .maybeSingle();
  if (
    projectError ||
    !project ||
    project.service_key !== service.id ||
    project.offer_key !== packageOption.id ||
    project.status !== "consultation"
  ) {
    return (
      <PortalFrame backHref="/account" backLabel="Your projects" stepLabel="05 / BRIEF REVIEW">
        <RouteNotice
          description="The project may not exist, may not belong to this customer account, or may no longer be an editable consultation."
          eyebrow="PROJECT UNAVAILABLE"
          title="This brief could not be loaded."
        />
      </PortalFrame>
    );
  }
  if (!readStoredProjectContext(project.business_context).ok) {
    return (
      <PortalFrame backHref="/account" backLabel="Your projects" stepLabel="05 / BRIEF REVIEW">
        <RouteNotice
          description="The saved consultation data could not be read safely."
          eyebrow="PROJECT DATA UNAVAILABLE"
          title="This brief needs support."
        />
      </PortalFrame>
    );
  }

  return (
    <PortalFrame
      backHref={createConsultationHref(
        service.id,
        packageOption.id,
        project.id,
      )}
      backLabel="Consultation"
      stepLabel="05 / BRIEF REVIEW"
    >
      <BriefScreen
        initialContext={project.business_context}
        packageOption={packageOption}
        projectId={project.id}
        service={service}
      />
    </PortalFrame>
  );
}
