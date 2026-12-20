import { Suspense } from "react";
import { ConsultationScreen } from "@/components/consultation-screen";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import {
  getLegacyServiceNotice,
  getPackage,
  getService,
} from "@/data/services";
import { isConsultationInitiationId } from "@/lib/ai/wizrd-function";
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
  const serviceId = getSingleQueryValue(query.service);
  const service = getService(serviceId);
  const packageOption = service
    ? getPackage(service, getSingleQueryValue(query.package))
    : undefined;
  const initiationId = getSingleQueryValue(query.start);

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
        initiationId={
          isConsultationInitiationId(initiationId) ? initiationId : null
        }
        key={`${service.id}:${packageOption.id}`}
        packageOption={packageOption}
        service={service}
      />
    </PortalFrame>
  );
}
