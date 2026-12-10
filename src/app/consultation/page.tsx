import { Suspense } from "react";
import { ConsultationScreen } from "@/components/consultation-screen";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { getPackage, getService } from "@/data/services";
import { getSingleQueryValue, type RouteSearchParams } from "@/lib/route-query";

type ConsultationPageProps = {
  searchParams: RouteSearchParams;
};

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
  const service = getService(getSingleQueryValue(query.service));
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
          actionLabel={service ? "Choose a package" : "Return to services"}
          description="The service or package in this link could not be found."
          eyebrow="SELECTION NOT FOUND"
          title="This consultation link is not valid."
        />
      </PortalFrame>
    );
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
      <ConsultationScreen packageOption={packageOption} service={service} />
    </PortalFrame>
  );
}
