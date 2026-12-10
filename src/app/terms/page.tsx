import type { Metadata } from "next";
import { LegalPlaceholder } from "@/components/legal-placeholder";

export const metadata: Metadata = {
  title: "Terms of Service | WiZrd Labs",
  description: "The WiZrd Labs terms of service are being prepared.",
};

export default function TermsPage() {
  return (
    <LegalPlaceholder
      title="Terms of service"
      description="Our terms of service are being prepared and will be published here."
    />
  );
}
