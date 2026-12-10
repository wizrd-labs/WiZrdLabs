export type ServiceCategoryId = "software" | "brand" | "growth";

export type PackageOption = {
  id: string;
  name: string;
  price: string;
  priceType: "fixed" | "quote";
};

export type ServiceOption = {
  id: string;
  name: string;
  categoryId: ServiceCategoryId;
  packages: readonly PackageOption[];
};

export type ServiceCategory = {
  id: ServiceCategoryId;
  shortName: string;
  name: string;
  description: string;
  services: readonly ServiceOption[];
};

const websitePackages = [
  { id: "starter", name: "Starter", price: "$225", priceType: "fixed" },
  { id: "standard", name: "Standard", price: "$450", priceType: "fixed" },
  {
    id: "professional",
    name: "Professional",
    price: "$1,200",
    priceType: "fixed",
  },
] as const satisfies readonly PackageOption[];

const customQuote = [
  {
    id: "custom-quote",
    name: "Custom Quote",
    price: "Custom Quote",
    priceType: "quote",
  },
] as const satisfies readonly PackageOption[];

function service(
  id: string,
  name: string,
  categoryId: ServiceCategoryId,
): ServiceOption {
  return {
    id,
    name,
    categoryId,
    packages: id === "website-development" ? websitePackages : customQuote,
  };
}

export const serviceCategories = [
  {
    id: "software",
    shortName: "Software",
    name: "Software, Web & App Solutions",
    description: "Web, apps, online stores, business systems and automation.",
    services: [
      service("website-development", "Website Development", "software"),
      service("e-commerce", "E-Commerce", "software"),
      service("mobile-applications", "Mobile Applications", "software"),
      service("progressive-web-apps", "Progressive Web Apps", "software"),
      service("booking-scheduling", "Booking & Scheduling", "software"),
      service("crm-client-portals", "CRM & Client Portals", "software"),
      service("invoicing-tools", "Invoicing Tools", "software"),
      service("stock-inventory-tracker", "Stock & Inventory Tracker", "software"),
      service("pos-systems", "POS Systems", "software"),
      service("automation-ai", "Automation & AI", "software"),
      service("hosting-maintenance", "Hosting & Maintenance", "software"),
    ],
  },
  {
    id: "brand",
    shortName: "Brand & Design",
    name: "Branding, Design & Print Assets",
    description: "Visual identities, print, packaging and social media design.",
    services: [
      service("logo-design", "Logo Design", "brand"),
      service("brand-identity", "Brand Identity", "brand"),
      service("business-cards-print", "Business Cards & Print", "brand"),
      service("packaging-design", "Packaging Design", "brand"),
      service("social-media-branding", "Social Media Branding", "brand"),
    ],
  },
  {
    id: "growth",
    shortName: "Marketing",
    name: "Marketing, Content & Growth",
    description: "SEO, advertising, content, video and email marketing.",
    services: [
      service("seo-services", "SEO Services", "growth"),
      service("paid-advertising", "Paid Advertising", "growth"),
      service("content-creation", "Content Creation", "growth"),
      service("video-content", "Video Content", "growth"),
      service("email-marketing", "Email Marketing", "growth"),
    ],
  },
] as const satisfies readonly ServiceCategory[];

export const serviceCatalog: readonly ServiceOption[] =
  serviceCategories.flatMap((category) => category.services);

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
  return serviceCatalog.find((serviceOption) => serviceOption.id === serviceId);
}

export function getPackage(
  serviceOption: ServiceOption,
  packageId: string | null,
): PackageOption | undefined {
  return serviceOption.packages.find((packageOption) => packageOption.id === packageId);
}

export function createConsultationHref(
  serviceId: string,
  packageId: string,
): string {
  const query = new URLSearchParams({
    service: serviceId,
    package: packageId,
  });

  return `/consultation?${query.toString()}`;
}

export function createBriefHref(serviceId: string, packageId: string): string {
  const query = new URLSearchParams({
    service: serviceId,
    package: packageId,
  });

  return `/brief?${query.toString()}`;
}

export function createConfirmationHref(
  serviceId: string,
  packageId: string,
): string {
  const query = new URLSearchParams({
    service: serviceId,
    package: packageId,
  });

  return `/confirmation?${query.toString()}`;
}
