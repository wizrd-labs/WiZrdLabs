import { Suspense } from "react";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { SubmissionState } from "@/components/submission-state";
import {
  getLegacyServiceNotice,
  getPackage,
  getService,
} from "@/data/services";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";

type ConfirmationPageProps = {
  searchParams: RouteSearchParams;
};

export default function ConfirmationPage({
  searchParams,
}: ConfirmationPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="06 / SUBMISSION STATUS">
          <p className="route-loading" role="status">
            Checking the local review…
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
        stepLabel="06 / STATUS"
      >
        <RouteNotice
          description={
            getLegacyServiceNotice(serviceId)?.description ??
            "Return to the service hub to begin with a valid selection."
          }
          eyebrow="SELECTION NOT FOUND"
          title={
            getLegacyServiceNotice(serviceId)?.title ??
            "This submission link is not valid."
          }
        />
      </PortalFrame>
    );
  }

  return (
    <PortalFrame
      backHref={`/brief?${new URLSearchParams({
        service: service.id,
        package: packageOption.id,
      }).toString()}`}
      backLabel="Brief review"
      stepLabel="06 / SUBMISSION STATUS"
    >
      <SubmissionState packageOption={packageOption} service={service} />
    </PortalFrame>
  );
}
