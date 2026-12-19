import { Suspense } from "react";
import { BriefScreen } from "@/components/brief-screen";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import {
  createConsultationHref,
  getLegacyServiceNotice,
  getPackage,
  getService,
} from "@/data/services";
import { getSingleQueryValue, type RouteSearchParams } from "@/lib/route-query";

type BriefPageProps = {
  searchParams: RouteSearchParams;
};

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

  return (
    <PortalFrame
      backHref={createConsultationHref(service.id, packageOption.id)}
      backLabel="Consultation"
      stepLabel="05 / BRIEF REVIEW"
    >
      <BriefScreen packageOption={packageOption} service={service} />
    </PortalFrame>
  );
}
