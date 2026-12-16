import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WiZrd Labs",
    short_name: "WiZrd Labs",
    description:
      "Explore WiZrd Labs services, choose package options, and prepare your project brief.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#030817",
    theme_color: "#030817",
    icons: [
      {
        src: "/icons/wizrd-labs-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/wizrd-labs-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
