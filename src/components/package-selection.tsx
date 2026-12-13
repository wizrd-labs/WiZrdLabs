import Link from "next/link";
import {
  createConsultationHref,
  formatPrice,
  type ServiceOption,
  type SelectableOffer,
} from "@/data/services";

type PackageSelectionProps = {
  service: ServiceOption;
};

export function PackageSelection({ service }: PackageSelectionProps) {
  return (
    <section className="package-screen" aria-labelledby="package-title">
      <div className="package-screen__intro">
        <p className="screen-eyebrow">03 / Choose your package</p>
        <h1 id="package-title">{service.name}</h1>
        <p>
          Compare the approved scope, limits and pricing before you continue.
        </p>
      </div>

      <div className="package-catalogue-scroll">
        <div className="package-options">
          {service.packages.map((packageOption, index) => (
            <OfferCard
              index={index}
              key={packageOption.id}
              offer={packageOption}
              service={service}
            />
          ))}
        </div>

        {service.standaloneOffers.length > 0 && (
          <section className="standalone-offers" aria-labelledby="standalone-title">
            <header className="catalogue-section-heading">
              <p className="screen-eyebrow">ADDITIONAL OPTIONS</p>
              <h2 id="standalone-title">Standalone offers</h2>
            </header>
            <div className="standalone-offers__grid">
              {service.standaloneOffers.map((offer, index) => (
                <OfferCard
                  index={index}
                  key={offer.id}
                  offer={offer}
                  service={service}
                  standalone
                />
              ))}
            </div>
          </section>
        )}

        <details className="catalogue-terms">
          <summary>Commercial terms, exclusions &amp; responsibilities</summary>
          <p>{service.commercialTerms.sourceText}</p>
        </details>
      </div>

      <p className="package-screen__disclaimer">
        Starting prices require discovery and a tailored quote. Qualifications,
        eligibility and third-party costs remain subject to the stated terms.
      </p>
    </section>
  );
}

type OfferCardProps = {
  index: number;
  offer: SelectableOffer;
  service: ServiceOption;
  standalone?: boolean;
};

function OfferCard({
  index,
  offer,
  service,
  standalone = false,
}: OfferCardProps) {
  const suitability = standalone
    ? "Suitable for a targeted need that matches this standalone offer."
    : index === 0
      ? "Suitable for a focused starting scope with the listed limits."
      : index === 1
        ? "Suitable for a growing scope that needs more capacity."
        : index === 2
          ? "Suitable for established operations needing broader coverage."
          : "Suitable for complex or custom requirements requiring discovery.";
  const includedScope = offer.scope.filter(
    (statement) => !statement.tags.includes("excluded"),
  );
  const excludedScope = offer.scope.filter((statement) =>
    statement.tags.includes("excluded"),
  );
  const priceNote =
    offer.price.pricingMode === "custom"
      ? "Discovery is required before a tailored quotation can be provided."
      : offer.price.pricingMode === "starting"
        ? "Starting price only. Final scope and price require discovery and a tailored quotation."
        : offer.price.billingPeriod === "monthly"
          ? "Recurring monthly fee; review the service terms for any minimum commitment."
          : offer.price.billingPeriod === "unspecified"
            ? "The approved catalogue does not specify a billing period; confirm it before proceeding."
            : "One-time package fee.";

  return (
    <article
      className={`package-option${standalone ? " package-option--standalone" : ""}`}
    >
      <p className="package-option__eyebrow">
        {standalone
          ? `STANDALONE / ${String(index + 1).padStart(2, "0")}`
          : `CORE PACKAGE / ${String(index + 1).padStart(2, "0")}`}
      </p>
      <h2>{offer.name}</h2>
      <p className="package-option__price">{formatPrice(offer.price)}</p>
      <p className="package-option__note">{priceNote}</p>
      <p className="package-option__suitability">
        <span>SUITABLE FOR</span>
        {suitability}
      </p>

      {offer.scope.length > 0 && (
        <>
          {includedScope.length > 0 && (
            <div className="package-option__scope">
              <h3>{standalone ? "Offer details" : "Included scope & limits"}</h3>
              <ul>
                {includedScope.map((statement, statementIndex) => (
                  <li key={`${offer.id}-included-${statementIndex}`}>
                    {(statement.tags.includes("fixed-limit") ||
                      statement.tags.includes("qualified")) && (
                      <span className="package-option__scope-tags">
                        {statement.tags.includes("fixed-limit") && (
                          <span>LIMIT</span>
                        )}
                        {statement.tags.includes("qualified") && (
                          <span>CONDITION</span>
                        )}
                      </span>
                    )}
                    {statement.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {excludedScope.length > 0 && (
            <div className="package-option__scope package-option__scope--excluded">
              <h3>Exclusions</h3>
              <ul>
                {excludedScope.map((statement, statementIndex) => (
                  <li key={`${offer.id}-excluded-${statementIndex}`}>
                    {statement.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      {offer.scope.length === 0 && (
        <p className="package-option__scope-missing">
          The approved catalogue does not specify this offer&apos;s scope.
        </p>
      )}

      <dl className="package-option__meta">
        <div>
          <dt>Timeline</dt>
          <dd>{offer.timeline ?? "Not specified in the approved catalogue."}</dd>
        </div>
        <div>
          <dt>Revisions</dt>
          <dd>
            {offer.revisionAllowance ??
              "Not specified in the approved catalogue."}
          </dd>
        </div>
        <div>
          <dt>Support</dt>
          <dd>
            {offer.supportPeriod ?? "Not specified in the approved catalogue."}
          </dd>
        </div>
      </dl>

      <Link
        aria-label={`Continue with ${offer.name} for ${service.name}`}
        className="portal-button portal-button--primary"
        href={createConsultationHref(service.id, offer.id)}
      >
        Continue with WiZrd AI
        <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
