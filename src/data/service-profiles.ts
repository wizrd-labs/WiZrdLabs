import type { CatalogueServiceId } from "@/data/catalogue";

export type ServiceProfile = {
  overview: string;
  customerNeed: string;
};

export const serviceProfiles = {
  "website-development": {
    overview:
      "Plan and build responsive websites with the pages, lead routes, content tools, or integrations defined by the selected package.",
    customerNeed:
      "Useful when your business needs a clear web presence and a practical way for visitors to learn about your services or contact you.",
  },
  "ecommerce-solutions": {
    overview:
      "Set up or extend an online store around your product catalogue, checkout, payment, and fulfilment requirements.",
    customerNeed:
      "Useful when customers need to browse products and place orders online through a configured or custom commerce experience.",
  },
  "mobile-app-development": {
    overview:
      "Design and build mobile applications for the selected platform, user roles, core journeys, and integrations.",
    customerNeed:
      "Useful when a product or service needs mobile-specific journeys beyond what a standard website provides.",
  },
  "booking-scheduling": {
    overview:
      "Configure or build booking workflows around your locations, staff, services, availability, and appointment rules.",
    customerNeed:
      "Useful when appointments need clearer scheduling, customer booking, and staff coordination.",
  },
  "crm-systems": {
    overview:
      "Configure an existing CRM or scope a custom system for contacts, pipelines, tasks, follow-up, and reporting.",
    customerNeed:
      "Useful when leads, customer records, and follow-up work need a more organized place to be managed.",
  },
  "client-portal-solutions": {
    overview:
      "Configure a customer-facing portal for authenticated access to agreed documents, project information, and service modules.",
    customerNeed:
      "Useful when customers need a dedicated place to access shared information or follow the status of work.",
  },
  "invoicing-solutions": {
    overview:
      "Configure invoicing workflows for customer records, products or services, quotes, invoices, receipts, and payment tracking.",
    customerNeed:
      "Useful when quotes and billing records need a consistent workflow rather than scattered manual tracking.",
  },
  "stock-inventory-management": {
    overview:
      "Configure inventory workflows for products, suppliers, stock movements, counts, and low-stock monitoring.",
    customerNeed:
      "Useful when stock levels, incoming goods, or product movements are difficult to track reliably.",
  },
  "pos-systems": {
    overview:
      "Configure or scope point-of-sale workflows for checkout, products, users, devices, and agreed retail operations.",
    customerNeed:
      "Useful when a business needs a more consistent way to record sales and operate its checkout process.",
  },
  "automation-ai": {
    overview:
      "Assess and connect agreed workflows across business applications, with automation or AI features only where included in scope.",
    customerNeed:
      "Useful when repetitive handoffs or steps across existing applications need to be mapped and reduced.",
  },
  "logo-design": {
    overview:
      "Develop a logo direction and the selected logo files or variations defined by the chosen offer.",
    customerNeed:
      "Useful when a business needs a new mark or a more usable set of logo files for its intended applications.",
  },
  "brand-identity": {
    overview:
      "Develop a visual identity system from the included logo suite, colours, typography, graphics, and selected brand assets.",
    customerNeed:
      "Useful when a business needs its visual materials to feel more consistent across agreed touchpoints.",
  },
  "marketing-materials": {
    overview:
      "Design print-ready or digital collateral such as cards, flyers, presentations, and campaign materials within the selected scope.",
    customerNeed:
      "Useful when a business needs clear, consistent materials to explain an offer or support a specific campaign.",
  },
  "packaging-product-design": {
    overview:
      "Design labels or packaging assets using the product information and printer specifications supplied for the project.",
    customerNeed:
      "Useful when a product needs a considered label or packaging presentation for its intended formats.",
  },
  "social-media-branding": {
    overview:
      "Create social profile assets and reusable visual templates for the platforms and formats listed in the selected package.",
    customerNeed:
      "Useful when social profiles or recurring post designs need a more consistent visual system.",
  },
  seo: {
    overview:
      "Review and improve agreed technical and on-page search elements, keyword structure, and reporting.",
    customerNeed:
      "Useful when a website needs clearer search structure and prioritized optimization work; rankings or traffic are not guaranteed.",
  },
  "paid-advertising": {
    overview:
      "Plan and manage campaigns on the selected advertising platforms, with media spend handled separately as stated in the terms.",
    customerNeed:
      "Useful when paid customer acquisition needs a defined campaign structure, target market, and tracking context.",
  },
  "content-creation": {
    overview:
      "Plan and produce the agreed written or visual content assets, captions, and calendars described by the selected package.",
    customerNeed:
      "Useful when a business needs a consistent supply of platform-ready content within a defined monthly scope.",
  },
  "video-content": {
    overview:
      "Edit supplied footage or coordinate a separately scoped video production, with formats and deliverables set by the selected offer.",
    customerNeed:
      "Useful when a business needs video assets prepared for agreed platforms or campaigns.",
  },
  "email-marketing": {
    overview:
      "Prepare branded email campaigns, audience segments, and lifecycle automations within the selected offer and platform limits.",
    customerNeed:
      "Useful when an opted-in audience needs clearer email campaigns or customer journeys.",
  },
} satisfies Record<CatalogueServiceId, ServiceProfile>;

export function getServiceProfile(
  serviceId: CatalogueServiceId,
): ServiceProfile {
  return serviceProfiles[serviceId];
}
