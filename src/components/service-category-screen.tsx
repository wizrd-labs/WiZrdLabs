import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "@/components/arrow-icon";
import { PortalFrame } from "@/components/portal-frame";
import type { CatalogueServiceId } from "@/data/catalogue";
import type { ServiceCategory } from "@/data/services";
import { getServiceProfile } from "@/data/service-profiles";

const serviceIconPaths = {
  "website-development": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M7 6.5h.01M10 6.5h.01M7 13h4M7 16h10" />
    </>
  ),
  "ecommerce-solutions": (
    <>
      <path d="M3 4h2l2.4 11.3a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 8H6" />
      <circle cx="10" cy="19" r="1" />
      <circle cx="18" cy="19" r="1" />
    </>
  ),
  "mobile-app-development": (
    <>
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <path d="M10 18h4" />
    </>
  ),
  "booking-scheduling": (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18M8 15l2 2 4-4" />
    </>
  ),
  "crm-systems": (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.2a3 3 0 0 1 0 5.6M18 14a5 5 0 0 1 3 4.6v1" />
    </>
  ),
  "client-portal-solutions": (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 21V9M13 13h4M13 17h4" />
    </>
  ),
  "invoicing-solutions": (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  "stock-inventory-management": (
    <>
      <path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z" />
      <path d="M4 7.5V16l8 5 8-5V7.5M12 12v9M8 5.3l8 4.5" />
    </>
  ),
  "pos-systems": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M7 15h4M7 17.5h8" />
    </>
  ),
  "automation-ai": (
    <>
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="15" y="15" width="6" height="6" rx="1" />
      <circle cx="18" cy="6" r="3" />
      <path d="M9 6h3a3 3 0 0 1 3 3v6M15 18h-3a3 3 0 0 1-3-3v-3" />
    </>
  ),
  "logo-design": (
    <>
      <path d="m14 4 6 6M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
      <path d="m13.5 7.5 3 3" />
    </>
  ),
  "brand-identity": (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.8 1.8 0 0 1 1.4-3h.9A4 4 0 0 0 21 10.6 8.5 8.5 0 0 0 12 3Z" />
      <circle cx="7.5" cy="11" r=".8" />
      <circle cx="10" cy="7.5" r=".8" />
      <circle cx="15" cy="8" r=".8" />
    </>
  ),
  "marketing-materials": (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  "packaging-product-design": (
    <>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9M8 5.3l8 4.5" />
    </>
  ),
  "social-media-branding": (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-1a6 6 0 0 1 12 0v1M17 8h4M19 6l2 2-2 2" />
    </>
  ),
  seo: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5M8 12l2-2 2 2 2.5-3" />
    </>
  ),
  "paid-advertising": (
    <>
      <path d="M3 10v4h4l11 5V5L7 10H3Z" />
      <path d="m7 14 2 6h4l-2.2-4.7M21 9a5 5 0 0 1 0 6" />
    </>
  ),
  "content-creation": (
    <>
      <path d="M5 3h10l4 4v7M15 3v5h5M5 3v18h7" />
      <path d="m14 17 5-5 2 2-5 5-3 1 1-3Z" />
      <path d="M8 11h6M8 15h3" />
    </>
  ),
  "video-content": (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10 5-3v10l-5-3M8 10l4 2-4 2v-4Z" />
    </>
  ),
  "email-marketing": (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
} satisfies Record<CatalogueServiceId, ReactNode>;

type ServiceCategoryScreenProps = {
  category: ServiceCategory;
};

export function ServiceCategoryScreen({
  category,
}: ServiceCategoryScreenProps) {
  return (
    <PortalFrame
      backHref="/"
      backLabel="All categories"
      stepLabel="02 / SERVICES"
    >
      <section
        className="category-detail-screen"
        data-category={category.id}
        aria-labelledby="category-title"
      >
        <header className="category-detail__intro">
          <div>
            <p className="screen-eyebrow">
              02 / {String(category.services.length).padStart(2, "0")} SERVICES
            </p>
            <h1 id="category-title">{category.name}</h1>
          </div>
          <p>{category.description}</p>
          <Link
            className="spectrum-link"
            href={`/services/${category.id}/how-it-helps`}
          >
            <span className="spectrum-link__label">
              How it helps your business
            </span>
          </Link>
        </header>

        <ul
          aria-label={`${category.name} services`}
          className={`service-grid service-grid--detail service-grid--${category.id}`}
          id="service-list"
        >
          {category.services.map((service) => {
            const query = new URLSearchParams({ service: service.id });
            const serviceId = service.id as CatalogueServiceId;
            const iconPaths = serviceIconPaths[serviceId];
            const profile = getServiceProfile(
              serviceId,
            );

            return (
              <li key={service.id}>
                <Link
                  className="service-choice"
                  href={`/packages?${query.toString()}`}
                >
                  <span className="service-choice__mark" aria-hidden="true">
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      {iconPaths}
                    </svg>
                  </span>
                  <span className="service-choice__label">
                    <strong>{service.name}</strong>
                    <small>{profile.customerNeed}</small>
                  </span>
                  <span className="service-choice__arrow" aria-hidden="true">
                    <ArrowIcon diagonal />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </PortalFrame>
  );
}
