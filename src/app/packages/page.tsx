import { Suspense } from "react";
import { PackageSelection } from "@/components/package-selection";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import {
  createServiceCategoryHref,
  getService,
} from "@/data/services";
import { getSingleQueryValue, type RouteSearchParams } from "@/lib/route-query";

type PackagesPageProps = {
  searchParams: RouteSearchParams;
};

export default function PackagesPage({ searchParams }: PackagesPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="03 / PACKAGE">
          <p className="route-loading" role="status">
            Loading package options…
          </p>
        </PortalFrame>
      }
    >
      <PackagesPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PackagesPageContent({ searchParams }: PackagesPageProps) {
  const query = await searchParams;
  const service = getService(getSingleQueryValue(query.service));

  if (!service) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="All categories"
        stepLabel="03 / PACKAGE"
      >
        <RouteNotice
          description="Choose a category and service to see the available package options."
          eyebrow="SERVICE NOT FOUND"
          title="This service link is not valid."
        />
      </PortalFrame>
    );
  }

  return (
    <PortalFrame
      backHref={createServiceCategoryHref(service.categoryId)}
      backLabel="Category"
      stepLabel="03 / PACKAGE SELECTION"
    >
      <PackageSelection service={service} />
    </PortalFrame>
  );
}
