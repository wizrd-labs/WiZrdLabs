import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { PortalFrame } from "@/components/portal-frame";
import { RotatingHeadline } from "@/components/rotating-headline";
import { ServiceIcon } from "@/components/service-icon";
import type { CatalogueServiceId } from "@/data/catalogue";
import {
  createServiceCategoryHref,
  serviceCategories,
  type ServiceCategoryId,
} from "@/data/services";

const categoryIconPaths = {
  software: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17v4M8 9l-2 2 2 2m4 0 2-2-2-2" />
    </>
  ),
  brand: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.8 1.8 0 0 1 1.4-3h.9A4 4 0 0 0 21 10.6 8.5 8.5 0 0 0 12 3Z" />
      <circle cx="7.5" cy="11" r=".8" />
      <circle cx="10" cy="7.5" r=".8" />
      <circle cx="15" cy="8" r=".8" />
    </>
  ),
  growth: (
    <>
      <path d="M3 10v4h4l11 5V5L7 10H3Z" />
      <path d="m7 14 2 6h4l-2.2-4.7M21 9a5 5 0 0 1 0 6" />
    </>
  ),
} satisfies Record<ServiceCategoryId, ReactNode>;

export function ServiceHub() {
  return (
    <PortalFrame stepLabel="01 / SERVICE CATEGORIES" showTagline>
      <section className="hub-screen" aria-labelledby="hub-title">
        <div className="hub-intro" id="about">
          <RotatingHeadline />
          <p className="hub-intro__description">
            WiZrd Labs brings software, branding, and marketing together to help
            businesses build a stronger digital presence.
          </p>
          <Link className="spectrum-link" href="/#about">
            <span className="spectrum-link__label">How we work</span>
          </Link>
        </div>

        <Link
          aria-label="Open the Spellcast social dashboard"
          className="spectrum-link spellcast-home-link"
          href="/spellcast"
        >
          <span aria-hidden="true" className="spellcast-home-link__art">
            <Image
              alt=""
              fill
              loading="eager"
              sizes="(max-width: 760px) 200px, 300px"
              src="/images/spellcast-social-card.png"
            />
          </span>
          <span aria-hidden="true" className="spellcast-home-link__tag">
            Social
          </span>
        </Link>

        <div className="category-cards">
          {serviceCategories.map((category, index) => {
            const iconSets =
              category.services.length > 5
                ? [category.services, category.services]
                : [category.services];

            return (
              <Link
                aria-label={`Explore ${category.name} services`}
                className={`category-card category-card--${category.id}`}
                href={createServiceCategoryHref(category.id)}
                key={category.id}
              >
                <span className="category-card__eyebrow">
                  <span className="category-card__index">
                    <span>0{index + 1}</span>
                    <span aria-hidden="true" className="category-card__icon">
                      <svg viewBox="0 0 24 24">{categoryIconPaths[category.id]}</svg>
                    </span>
                  </span>
                  <span>
                    {String(category.services.length).padStart(2, "0")} SERVICES
                  </span>
                </span>
                <span className="category-card__content">
                  <span className="category-card__title">{category.name}</span>
                  <span className="category-card__description">
                    {category.description}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`category-service-icons${category.services.length > 5 ? " category-service-icons--animated" : ""}`}
                  >
                    <span className="category-service-icons__track">
                      {iconSets.map((services, setIndex) => (
                        <span
                          className="category-service-icons__set"
                          key={`${category.id}-service-icons-${setIndex}`}
                        >
                          {services.map((service) => (
                            <span
                              className="category-service-icons__item"
                              key={service.id}
                              title={service.name}
                            >
                              <ServiceIcon
                                serviceId={service.id as CatalogueServiceId}
                              />
                            </span>
                          ))}
                        </span>
                      ))}
                    </span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </PortalFrame>
  );
}
