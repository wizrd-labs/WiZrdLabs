import Link from "next/link";
import { PortalFrame } from "@/components/portal-frame";

type LegalPlaceholderProps = {
  title: string;
  description: string;
};

export function LegalPlaceholder({
  title,
  description,
}: LegalPlaceholderProps) {
  return (
    <PortalFrame backHref="/" backLabel="Service hub" stepLabel="INFORMATION">
      <section className="legal-screen" aria-labelledby="legal-title">
        <p className="eyebrow">WiZrd Labs · Information</p>
        <h1 id="legal-title">{title}</h1>
        <p>{description}</p>
        <p className="legal-page__notice">
          This page is a placeholder and is not legal advice or a published
          policy.
        </p>
        <Link className="portal-button portal-button--primary" href="/">
          Return to services <span aria-hidden="true">→</span>
        </Link>
      </section>
    </PortalFrame>
  );
}
