import { Suspense } from "react";
import { ConsultationScreen } from "@/components/consultation-screen";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { createAuthHref } from "@/lib/auth-routes";
import {
  createConsultationHref,
  getLegacyServiceNotice,
  getPackage,
  getService,
} from "@/data/services";
import { getSingleQueryValue, type RouteSearchParams } from "@/lib/route-query";
import { createClient } from "@/lib/supabase/server";
import { readStoredProjectContext } from "@/lib/project-context";
import type { Tables } from "@/lib/supabase/database.types";
import { io } from "next/cache";
import { redirect } from "next/navigation";

type ConsultationPageProps = {
  searchParams: RouteSearchParams;
};

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const consultationProjectColumns =
  "id, service_key, offer_key, business_context, status, updated_at" as const;
type ConsultationProject = Pick<
  Tables<"projects">,
  "id" | "service_key" | "offer_key" | "business_context" | "status" | "updated_at"
>;

export default function ConsultationPage({
  searchParams,
}: ConsultationPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="04 / CONSULTATION">
          <p className="route-loading" role="status">
            Preparing your consultation…
          </p>
        </PortalFrame>
      }
    >
      <ConsultationPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ConsultationPageContent({
  searchParams,
}: ConsultationPageProps) {
  const query = await searchParams;
  const serviceId = getSingleQueryValue(query.service);
  const projectId = getSingleQueryValue(query.project);
  const projectWasRequested = query.project !== undefined;
  const service = getService(serviceId);
  const packageOption = service
    ? getPackage(service, getSingleQueryValue(query.package))
    : undefined;

  if (!service || !packageOption) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="All categories"
        stepLabel="04 / CONSULTATION"
      >
        <RouteNotice
          actionHref={
            service
              ? `/packages?${new URLSearchParams({ service: service.id }).toString()}`
              : "/"
          }
          actionLabel={service ? "Choose a package" : "Browse services"}
          description={
            getLegacyServiceNotice(serviceId)?.description ??
            "The service or package in this link could not be found."
          }
          eyebrow="SELECTION NOT FOUND"
          title={
            getLegacyServiceNotice(serviceId)?.title ??
            "This consultation link is not valid."
          }
        />
      </PortalFrame>
    );
  }

  if (
    projectWasRequested &&
    (!projectId || !projectIdPattern.test(projectId))
  ) {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="04 / CONSULTATION">
        <RouteNotice
          description="Choose a saved consultation from your account to continue."
          eyebrow="PROJECT LINK INVALID"
          title="This consultation link is not valid."
        />
      </PortalFrame>
    );
  }

  await io();
  const supabase = await createClient();
  if (!supabase) {
    return (
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="04 / CONSULTATION">
        <RouteNotice
          description="The customer account service is temporarily unavailable."
          eyebrow="CONSULTATION UNAVAILABLE"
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
      <PortalFrame backHref="/" backLabel="Service hub" stepLabel="04 / CONSULTATION">
        <RouteNotice
          description="Your customer session could not be verified. Please sign in again."
          eyebrow="SESSION CHECK FAILED"
          title="Your consultation could not be opened."
        />
      </PortalFrame>
    );
  }
  if (!user) {
    redirect(
      createAuthHref(
        "/login",
        createConsultationHref(service.id, packageOption.id, projectId ?? undefined),
      ),
    );
  }

  let project: ConsultationProject | null = null;
  if (projectId) {
    const { data, error } = await supabase
      .from("projects")
      .select(consultationProjectColumns)
      .eq("id", projectId.toLowerCase())
      .maybeSingle();
    if (error || !data) {
      return (
        <PortalFrame backHref="/account" backLabel="Your projects" stepLabel="04 / CONSULTATION">
          <RouteNotice
            description="The project may not exist, or may not be accessible to this customer account."
            eyebrow="PROJECT UNAVAILABLE"
            title="This consultation could not be loaded."
          />
        </PortalFrame>
      );
    }
    if (
      data.service_key !== service.id ||
      data.offer_key !== packageOption.id ||
      data.status !== "consultation"
    ) {
      return (
        <PortalFrame backHref="/account" backLabel="Your projects" stepLabel="04 / CONSULTATION">
          <RouteNotice
            description="Open the project using its saved service and offer selection."
            eyebrow="PROJECT SELECTION MISMATCH"
            title="This consultation cannot be resumed from this link."
          />
        </PortalFrame>
      );
    }
    if (!readStoredProjectContext(data.business_context).ok) {
      return (
        <PortalFrame backHref="/account" backLabel="Your projects" stepLabel="04 / CONSULTATION">
          <RouteNotice
            description="The saved consultation data could not be read safely."
            eyebrow="PROJECT DATA UNAVAILABLE"
            title="This consultation needs support."
          />
        </PortalFrame>
      );
    }
    project = data;
  }

  const packageHref = `/packages?${new URLSearchParams({
    service: service.id,
  }).toString()}`;

  return (
    <PortalFrame
      backHref={packageHref}
      backLabel="Packages"
      stepLabel="04 / CONSULTATION"
    >
      <ConsultationScreen
        initialContext={project?.business_context ?? null}
        projectId={project?.id ?? null}
        packageOption={packageOption}
        service={service}
      />
    </PortalFrame>
  );
}
