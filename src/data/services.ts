import {
  catalogueVersion,
  formatPrice,
  serviceCategories,
  type PackageOption,
  type Price,
  type SelectableOffer,
  type ServiceCategory,
  type ServiceCategoryId,
  type ServiceOption,
  type StandaloneOffer,
} from "@/data/catalogue";

export {
  catalogueVersion,
  formatPrice,
  serviceCategories,
  type PackageOption,
  type Price,
  type SelectableOffer,
  type ServiceCategory,
  type ServiceCategoryId,
  type ServiceOption,
  type StandaloneOffer,
};

const flattenedServices: ServiceOption[] = [];
serviceCategories.forEach((category) => {
  category.services.forEach((serviceOption) =>
    flattenedServices.push(serviceOption),
  );
});
export const serviceCatalog: readonly ServiceOption[] = flattenedServices;

export const inactiveServiceIdeas = [
  {
    id: "progressive-web-apps",
    name: "Progressive Web Apps",
    categoryId: "software",
  },
  {
    id: "hosting-maintenance",
    name: "Hosting & Maintenance",
    categoryId: "software",
  },
] as const satisfies readonly {
  id: string;
  name: string;
  categoryId: ServiceCategoryId;
}[];

const splitLegacyServiceId = "crm-client-portals";
const retiredServiceIds = new Set<string>(
  inactiveServiceIdeas.map((service) => service.id),
);

export function getServiceCategory(
  categoryId: string | null,
): ServiceCategory | undefined {
  return serviceCategories.find((category) => category.id === categoryId);
}

export function createServiceCategoryHref(
  categoryId: ServiceCategoryId,
): string {
  return `/services/${categoryId}`;
}

export function getService(serviceId: string | null): ServiceOption | undefined {
  if (!serviceId || serviceId === splitLegacyServiceId || retiredServiceIds.has(serviceId)) {
    return undefined;
  }

  return serviceCatalog.find(
    (serviceOption) =>
      serviceOption.id === serviceId ||
      serviceOption.legacyIds?.includes(serviceId),
  );
}

export function getLegacyServiceNotice(serviceId: string | null): {
  title: string;
  description: string;
} | undefined {
  if (serviceId === splitLegacyServiceId) {
    return {
      title: "Choose the service you meant.",
      description:
        "This older combined link now represents two separate services: CRM Systems and Client Portal Solutions. Choose one from the Software & Digital Systems category to continue.",
    };
  }

  if (serviceId && retiredServiceIds.has(serviceId)) {
    return {
      title: "This service is not in the active catalogue.",
      description:
        "Progressive Web Apps and Hosting & Maintenance are not part of approved catalogue v1. Browse the active software services to choose an available catalogue entry.",
    };
  }

  return undefined;
}

export function getPackage(
  serviceOption: ServiceOption,
  packageId: string | null,
): SelectableOffer | undefined {
  if (!packageId) {
    return undefined;
  }

  return (
    serviceOption.packages.find(
      (packageOption) =>
        packageOption.id === packageId ||
        packageOption.legacyIds?.includes(packageId),
    ) ??
    serviceOption.standaloneOffers.find(
      (standaloneOffer) => standaloneOffer.id === packageId,
    )
  );
}

export function createConsultationHref(
  serviceId: string,
  packageId: string,
  projectId?: string,
): string {
  const query = new URLSearchParams({
    service: serviceId,
    package: packageId,
  });
  if (projectId) {
    query.set("project", projectId);
  }

  return `/consultation?${query.toString()}`;
}

export function createBriefHref(
  serviceId: string,
  packageId: string,
  projectId?: string,
): string {
  const query = new URLSearchParams({
    service: serviceId,
    package: packageId,
  });
  if (projectId) {
    query.set("project", projectId);
  }

  return `/brief?${query.toString()}`;
}

export function createConfirmationHref(
  projectId: string,
  draftCleanupPending = false,
): string {
  const query = new URLSearchParams({ project: projectId });
  if (draftCleanupPending) {
    query.set("draftCleanup", "1");
  }

  return `/confirmation?${query.toString()}`;
}
