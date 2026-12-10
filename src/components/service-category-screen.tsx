import Link from "next/link";
import { ArrowIcon } from "@/components/arrow-icon";
import { PortalFrame } from "@/components/portal-frame";
import type { ServiceCategory } from "@/data/services";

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
        </header>

        <ul
          aria-label={`${category.name} services`}
          className={`service-grid service-grid--detail service-grid--${category.id}`}
        >
          {category.services.map((service) => {
            const query = new URLSearchParams({ service: service.id });

            return (
              <li key={service.id}>
                <Link
                  className="service-choice"
                  href={`/packages?${query.toString()}`}
                >
                  <span className="service-choice__mark" aria-hidden="true">
                    <ServiceMark />
                  </span>
                  <span className="service-choice__label">{service.name}</span>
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

function ServiceMark() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path d="M10 2.5 11.9 8.1 17.5 10l-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9L10 2.5Z" />
      <circle cx="10" cy="10" r="1.25" />
    </svg>
  );
}
