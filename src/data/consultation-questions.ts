import type { CatalogueServiceId } from "@/data/catalogue";

export type QuestionFieldType =
  | "text"
  | "textarea"
  | "select"
  | "checkbox"
  | "number";

export type ConsultationQuestion = {
  id: string;
  label: string;
  description?: string;
  type: QuestionFieldType;
  required?: boolean;
  options?: readonly string[];
  placeholder?: string;
  min?: number;
  showWhen?: { questionId: string; value: string };
};

const commonStart: readonly ConsultationQuestion[] = [
  {
    id: "business-type",
    label: "What type of business or organization is this for?",
    description: "This helps place the work in the right customer and operational context.",
    type: "text",
    required: true,
  },
  {
    id: "project-objective",
    label: "What outcome should this project improve?",
    description: "Use a specific result, process, customer need, or business goal.",
    type: "textarea",
    required: true,
  },
  {
    id: "timing",
    label: "Is there a target launch or delivery date?",
    type: "text",
  },
];

const commonEnd: readonly ConsultationQuestion[] = [
  {
    id: "materials",
    label: "What materials or access can you already provide?",
    description: "For example: brand files, documents, accounts, existing systems, footage, or data.",
    type: "textarea",
  },
  {
    id: "additional-notes",
    label: "Anything else WiZrd Labs should consider?",
    type: "textarea",
  },
];

export const consultationQuestions = {
  "website-development": [
    ...commonStart,
    { id: "required-pages", label: "What pages or sections are required?", type: "textarea", required: true },
    { id: "references", label: "Which websites provide useful visual or functional references?", type: "textarea" },
    { id: "integrations", label: "Which integrations are required?", type: "textarea" },
    { id: "domain-brand-assets", label: "Do you have a domain and existing brand assets?", type: "textarea" },
    ...commonEnd,
  ],
  "ecommerce-solutions": [
    ...commonStart,
    { id: "catalogue-size", label: "Approximately how many products will be in the catalogue?", type: "number", min: 0 },
    { id: "product-variations", label: "Which product variations or options are required?", type: "textarea" },
    { id: "markets", label: "Which target markets or currencies should be considered?", type: "text" },
    { id: "payment", label: "What payment methods are required?", type: "textarea" },
    { id: "shipping", label: "How should shipping or fulfilment work?", type: "textarea" },
    ...commonEnd,
  ],
  "mobile-app-development": [
    ...commonStart,
    { id: "platform", label: "Which platforms are required?", type: "select", required: true, options: ["Android", "iOS", "Both", "Still deciding"] },
    { id: "intended-users", label: "Who will use the application?", type: "textarea", required: true },
    { id: "core-journeys", label: "What are the key user journeys?", type: "textarea", required: true },
    { id: "integrations", label: "Which integrations or existing systems are involved?", type: "textarea" },
    { id: "realtime-offline", label: "Are realtime or offline features required?", type: "select", options: ["Realtime", "Offline", "Both", "Neither / not sure"] },
    ...commonEnd,
  ],
  "booking-scheduling": [
    ...commonStart,
    { id: "locations", label: "How many locations will be supported?", type: "number", min: 1 },
    { id: "staff-services", label: "How many staff members and service types are involved?", type: "textarea" },
    { id: "booking-rules", label: "What booking rules or lead times are required?", type: "textarea" },
    { id: "notifications", label: "Which confirmations or reminders are needed?", type: "textarea" },
    { id: "deposits", label: "Are deposits or payment collection required?", type: "select", options: ["No", "Yes", "Still deciding"] },
    ...commonEnd,
  ],
  "crm-systems": [
    ...commonStart,
    { id: "crm-status", label: "Does an existing CRM platform already exist?", type: "select", options: ["Yes", "No", "Not sure"] },
    { id: "crm-name", label: "Which CRM platform is in use?", type: "text", showWhen: { questionId: "crm-status", value: "Yes" } },
    { id: "records", label: "What records and fields will the CRM manage?", type: "textarea", required: true },
    { id: "pipelines", label: "Describe the sales or customer pipeline stages.", type: "textarea" },
    { id: "users", label: "How many users and roles are expected?", type: "text" },
    { id: "integrations", label: "Which integrations or imports are required?", type: "textarea" },
    ...commonEnd,
  ],
  "client-portal-solutions": [
    ...commonStart,
    { id: "portal-users", label: "Who will use the portal and what roles are needed?", type: "textarea", required: true },
    { id: "modules", label: "Which customer-facing modules are required?", type: "textarea", required: true },
    { id: "document-needs", label: "What documents or files need upload and download access?", type: "textarea" },
    { id: "authentication", label: "What authentication or account access requirements exist?", type: "textarea" },
    { id: "integrations", label: "Which internal systems or notifications must connect?", type: "textarea" },
    ...commonEnd,
  ],
  "invoicing-solutions": [
    ...commonStart,
    { id: "entities", label: "How many legal entities or brands need billing?", type: "number", min: 1 },
    { id: "users", label: "How many users and approval roles are expected?", type: "text" },
    { id: "records", label: "What customers, products, services or invoice records are involved?", type: "textarea" },
    { id: "billing-workflow", label: "Describe the quote, invoice, receipt and payment workflow.", type: "textarea", required: true },
    { id: "recurring", label: "Are recurring invoices or subscriptions required?", type: "select", options: ["No", "Yes", "Not sure"] },
    { id: "integrations", label: "Which accounting or CRM integrations are required?", type: "textarea" },
    ...commonEnd,
  ],
  "stock-inventory-management": [
    ...commonStart,
    { id: "locations", label: "How many locations, warehouses or entities are involved?", type: "number", min: 1 },
    { id: "skus", label: "Approximately how many SKUs or product records are needed?", type: "number", min: 0 },
    { id: "operations", label: "Which stock movements or operations must be recorded?", type: "textarea", required: true },
    { id: "devices", label: "Are barcode scanners or other hardware required?", type: "textarea" },
    { id: "offline", label: "Does the system need offline operation?", type: "select", options: ["No", "Yes", "Not sure"] },
    { id: "integrations", label: "Which supplier, ERP or e-commerce integrations are involved?", type: "textarea" },
    ...commonEnd,
  ],
  "pos-systems": [
    ...commonStart,
    { id: "locations", label: "How many locations or checkout stations are needed?", type: "number", min: 1 },
    { id: "business-model", label: "What operating model applies?", type: "select", required: true, options: ["Retail", "Restaurant", "Pharmacy", "Other"] },
    { id: "users-skus", label: "How many users and SKUs are expected?", type: "text" },
    { id: "checkout-workflow", label: "Describe the main checkout and payment workflow.", type: "textarea", required: true },
    { id: "devices", label: "Which terminals, printers or barcode devices are required?", type: "textarea" },
    { id: "offline-fiscal", label: "Are offline or fiscal compliance requirements relevant?", type: "textarea" },
    ...commonEnd,
  ],
  "automation-ai": [
    ...commonStart,
    { id: "workflows", label: "Which processes or workflows should be automated?", type: "textarea", required: true },
    { id: "applications", label: "Which applications or systems are involved?", type: "textarea", required: true },
    { id: "triggers-actions", label: "What starts each workflow and what should happen next?", type: "textarea", required: true },
    { id: "human-approval", label: "Where should a person review or approve an automated step?", type: "textarea" },
    { id: "failure-handling", label: "How should failures, retries or unexpected results be handled?", type: "textarea" },
    { id: "ai-use", label: "Do any workflows require generative AI or a chatbot?", type: "select", options: ["No", "Yes", "Not sure"] },
    ...commonEnd,
  ],
  "logo-design": [
    ...commonStart,
    { id: "brand-context", label: "What does the business do and who is it for?", type: "textarea", required: true },
    { id: "logo-direction", label: "Which visual styles or references describe the desired direction?", type: "textarea" },
    { id: "existing-assets", label: "Are there existing names, marks or brand assets to keep?", type: "textarea" },
    { id: "formats", label: "Where will the logo primarily be used?", type: "textarea", required: true },
    { id: "deliverable-format", label: "Do you need specific file formats or print variations?", type: "textarea" },
    ...commonEnd,
  ],
  "brand-identity": [
    ...commonStart,
    { id: "audience", label: "Who is the primary audience?", type: "textarea", required: true },
    { id: "brand-position", label: "How should the brand be perceived?", type: "textarea", required: true },
    { id: "existing-assets", label: "Which existing brand assets are usable?", type: "textarea" },
    { id: "touchpoints", label: "Which channels or formats need consistent identity?", type: "textarea", required: true },
    { id: "usage-needs", label: "Are there physical, digital or campaign usage needs?", type: "textarea" },
    ...commonEnd,
  ],
  "marketing-materials": [
    ...commonStart,
    { id: "material-types", label: "Which marketing materials are needed?", type: "textarea", required: true },
    { id: "audience-purpose", label: "Who is the material for and what action should it support?", type: "textarea", required: true },
    { id: "dimensions", label: "What sizes, quantities or formats are required?", type: "textarea" },
    { id: "print-needs", label: "Do you have printer specifications or production requirements?", type: "textarea" },
    { id: "copy-assets", label: "Who will provide copy, photography and other assets?", type: "textarea" },
    ...commonEnd,
  ],
  "packaging-product-design": [
    ...commonStart,
    { id: "product", label: "Describe the product and its variants.", type: "textarea", required: true },
    { id: "skus-formats", label: "How many SKUs or formats need design?", type: "text", required: true },
    { id: "retail-context", label: "Where and how will the product be sold or displayed?", type: "textarea" },
    { id: "printer-specs", label: "What printer specifications or dielines are available?", type: "textarea" },
    { id: "production-materials", label: "Are there required materials, finishes or sustainability goals?", type: "textarea" },
    ...commonEnd,
  ],
  "social-media-branding": [
    ...commonStart,
    { id: "platforms", label: "Which social platforms are required?", type: "textarea", required: true },
    { id: "brand-assets", label: "Which brand assets or existing identity materials are available?", type: "textarea" },
    { id: "profiles", label: "Describe the profile and cover/header needs.", type: "textarea" },
    { id: "template-needs", label: "What recurring post or story formats are needed?", type: "textarea", required: true },
    { id: "campaign-context", label: "Are there campaign or announcement formats to include?", type: "textarea" },
    ...commonEnd,
  ],
  seo: [
    ...commonStart,
    { id: "website-readiness", label: "Is the website already live and technically ready for changes?", type: "select", options: ["Yes", "No", "Not sure"] },
    { id: "markets", label: "Which markets, locations or languages need to be considered?", type: "textarea" },
    { id: "search-goals", label: "What search visibility or traffic outcomes are intended?", type: "textarea", required: true },
    { id: "website-pages", label: "How many priority pages or content areas exist?", type: "number", min: 0 },
    { id: "access", label: "Can you provide analytics, search-console and website access?", type: "textarea" },
    ...commonEnd,
  ],
  "paid-advertising": [
    ...commonStart,
    { id: "advertising-platform", label: "Which advertising platform is preferred?", type: "select", options: ["Meta Ads", "Google Ads", "TikTok Ads", "Multiple", "Still deciding"] },
    { id: "campaign-objective", label: "What should the campaigns achieve?", type: "textarea", required: true },
    { id: "markets", label: "Which audiences, countries or locations are targeted?", type: "textarea" },
    { id: "ad-account", label: "Do you already have advertising accounts and tracking access?", type: "textarea" },
    { id: "media-budget", label: "What is the planned advertising-media budget?", type: "text" },
    { id: "tracking", label: "Which conversions or analytics events need tracking?", type: "textarea" },
    ...commonEnd,
  ],
  "content-creation": [
    ...commonStart,
    { id: "content-goal", label: "What should the content help the business achieve?", type: "textarea", required: true },
    { id: "platforms", label: "Which publishing platforms are included?", type: "textarea", required: true },
    { id: "formats", label: "Which static, carousel or written formats are needed?", type: "textarea" },
    { id: "brand-assets", label: "What brand assets or existing materials are available?", type: "textarea" },
    { id: "approval-workflow", label: "How should content approvals and consolidated feedback work?", type: "textarea" },
    ...commonEnd,
  ],
  "video-content": [
    ...commonStart,
    { id: "video-goal", label: "What should the video communicate or achieve?", type: "textarea", required: true },
    { id: "platforms", label: "Which platforms or formats will publish the video?", type: "textarea", required: true },
    { id: "footage", label: "Is footage already available, or is new filming needed?", type: "select", options: ["Existing footage", "New filming", "A mix", "Not sure"] },
    { id: "script-direction", label: "What script, concept or creative direction is known?", type: "textarea" },
    { id: "assets", label: "What logos, audio, brand assets or source files are available?", type: "textarea" },
    ...commonEnd,
  ],
  "email-marketing": [
    ...commonStart,
    { id: "email-platform", label: "Which email platform is used or preferred?", type: "text" },
    { id: "subscriber-count", label: "Approximately how many subscribed contacts are in the list?", type: "number", min: 0 },
    { id: "consent", label: "Can the list be described as permission-based and consented?", type: "select", options: ["Yes", "Not sure", "No"] },
    { id: "segments", label: "Which audience segments or customer journeys are needed?", type: "textarea", required: true },
    { id: "automations", label: "Which campaigns or automations are required?", type: "textarea", required: true },
    { id: "compliance", label: "Are unsubscribe, SPF/DKIM/DMARC or other setup requirements known?", type: "textarea" },
    ...commonEnd,
  ],
} satisfies Record<CatalogueServiceId, readonly ConsultationQuestion[]>;

export function getConsultationQuestions(
  serviceId: CatalogueServiceId,
): readonly ConsultationQuestion[] {
  return consultationQuestions[serviceId];
}
