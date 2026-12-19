import type { Metadata } from "next";
import { PortalFrame } from "@/components/portal-frame";
import { ReviewsFeed } from "@/components/reviews-feed";

export const metadata: Metadata = {
  title: "Reviews | WiZrd Labs",
  description: "Read reviews and stories shared by WiZrd Labs customers.",
};

export default function ReviewsPage() {
  return (
    <PortalFrame
      backHref="/"
      backLabel="Service hub"
      hideWallpaper
      stepLabel="CUSTOMER REVIEWS"
    >
      <ReviewsFeed />
    </PortalFrame>
  );
}
