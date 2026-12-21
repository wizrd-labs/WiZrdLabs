import Link from "next/link";
import { ArrowIcon } from "@/components/arrow-icon";
import { PortalFrame } from "@/components/portal-frame";
import { ServiceIcon } from "@/components/service-icon";
import type { CatalogueServiceId } from "@/data/catalogue";
import type { ServiceCategory } from "@/data/services";
import { getServiceProfile } from "@/data/service-profiles";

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
                    <ServiceIcon serviceId={serviceId} />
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
