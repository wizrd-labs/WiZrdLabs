import type { Metadata } from "next";
import { LegalPlaceholder } from "@/components/legal-placeholder";

export const metadata: Metadata = {
  title: "Privacy Policy | WiZrd Labs",
  description: "The WiZrd Labs privacy policy is being prepared.",
};

export default function PrivacyPage() {
  return (
    <LegalPlaceholder
      title="Privacy policy"
      description="Our privacy policy is being prepared and will be published here."
    />
  );
}
