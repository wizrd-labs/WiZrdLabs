import { Suspense } from "react";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { ServiceBenefitsScreen } from "@/components/service-benefits-screen";
import { getServiceCategory, serviceCategories } from "@/data/services";

type ServiceBenefitsPageProps = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return serviceCategories.map((category) => ({ category: category.id }));
}

export default function ServiceBenefitsPage({
  params,
}: ServiceBenefitsPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="HOW IT HELPS">
          <p className="route-loading" role="status">
            Loading guidance…
          </p>
        </PortalFrame>
      }
    >
      <ServiceBenefitsPageContent params={params} />
    </Suspense>
  );
}

async function ServiceBenefitsPageContent({
  params,
}: ServiceBenefitsPageProps) {
  const { category: categoryId } = await params;
  const category = getServiceCategory(categoryId);

  if (!category) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="All categories"
        stepLabel="HOW IT HELPS"
      >
        <RouteNotice
          description="Choose a service category to learn how its services can help your business."
          eyebrow="CATEGORY NOT FOUND"
          title="This category link is not valid."
        />
      </PortalFrame>
    );
  }

  return (
    <PortalFrame
      backHref={`/services/${category.id}`}
      backLabel="Back to services"
      readingMode
      stepLabel="HOW IT HELPS"
    >
      <ServiceBenefitsScreen category={category} />
    </PortalFrame>
  );
}
