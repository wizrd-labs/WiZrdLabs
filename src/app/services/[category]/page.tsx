import { Suspense } from "react";
import { PortalFrame } from "@/components/portal-frame";
import { RouteNotice } from "@/components/route-notice";
import { ServiceCategoryScreen } from "@/components/service-category-screen";
import { getServiceCategory, serviceCategories } from "@/data/services";

type ServiceCategoryPageProps = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return serviceCategories.map((category) => ({ category: category.id }));
}

export default function ServiceCategoryPage({
  params,
}: ServiceCategoryPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="02 / SERVICE CATEGORY">
          <p className="route-loading" role="status">
            Loading services…
          </p>
        </PortalFrame>
      }
    >
      <ServiceCategoryPageContent params={params} />
    </Suspense>
  );
}

async function ServiceCategoryPageContent({
  params,
}: ServiceCategoryPageProps) {
  const { category: categoryId } = await params;
  const category = getServiceCategory(categoryId);

  if (!category) {
    return (
      <PortalFrame
        backHref="/"
        backLabel="All categories"
        stepLabel="02 / SERVICE CATEGORY"
      >
        <RouteNotice
          description="Choose a category from the service hub to explore available services."
          eyebrow="CATEGORY NOT FOUND"
          title="This category link is not valid."
        />
      </PortalFrame>
    );
  }

  return <ServiceCategoryScreen category={category} />;
}
