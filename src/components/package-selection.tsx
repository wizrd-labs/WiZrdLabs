import Link from "next/link";
import {
  createConsultationHref,
  type ServiceOption,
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
          Select an option to continue to your WiZrd AI consultation.
        </p>
      </div>

      <div
        className={`package-options ${
          service.packages.length === 1 ? "package-options--single" : ""
        }`}
      >
        {service.packages.map((packageOption, index) => (
          <article className="package-option" key={packageOption.id}>
            <p className="package-option__eyebrow">
              OPTION / {String(index + 1).padStart(2, "0")}
            </p>
            <h2>{packageOption.name}</h2>
            <p className="package-option__price">{packageOption.price}</p>
            <p className="package-option__note">
              {packageOption.priceType === "quote"
                ? "Scope and pricing will be discussed with WiZrd Labs."
                : "Package deliverables have not been defined in this preview."}
            </p>
            <Link
              aria-label={`Continue with ${packageOption.name} for ${service.name}`}
              className="portal-button portal-button--primary"
              href={createConsultationHref(service.id, packageOption.id)}
            >
              Continue with WiZrd AI
              <span aria-hidden="true">→</span>
            </Link>
          </article>
        ))}
      </div>

      <p className="package-screen__disclaimer">
        Your selection starts the conversation. Final scope, deliverables and
        terms must be confirmed by WiZrd Labs.
      </p>
    </section>
  );
}
