import Link from "next/link";
import { ArrowIcon } from "@/components/arrow-icon";
import { PortalFrame } from "@/components/portal-frame";
import { RotatingHeadline } from "@/components/rotating-headline";
import {
  createServiceCategoryHref,
  serviceCategories,
} from "@/data/services";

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
        </div>

        <div className="category-cards">
          {serviceCategories.map((category, index) => (
            <Link
              className={`category-card category-card--${category.id}`}
              href={createServiceCategoryHref(category.id)}
              key={category.id}
            >
              <span className="category-card__eyebrow">
                <span>0{index + 1}</span>
                <span>{String(category.services.length).padStart(2, "0")} SERVICES</span>
              </span>
              <span className="category-card__content">
                <span className="category-card__title">{category.name}</span>
                <span className="category-card__description">
                  {category.description}
                </span>
              </span>
              <span className="category-card__footer">
                <span>Explore category</span>
                <ArrowIcon diagonal />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </PortalFrame>
  );
}
