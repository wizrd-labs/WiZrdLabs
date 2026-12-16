import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WiZrd Labs | Digital Service Portal",
  description:
    "Choose a WiZrd Labs service, explore package options and prepare your project brief.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      {
        url: "/icons/wizrd-labs-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icons/wizrd-labs-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/icons/wizrd-labs-apple-180.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    title: "WiZrd Labs",
    statusBarStyle: "black-translucent",
    startupImage: [
      {
        url: "/images/splash/wizrd-splash-1170x2532.png",
        media:
          "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/images/splash/wizrd-splash-1179x2556.png",
        media:
          "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)",
      },
      {
        url: "/images/splash/wizrd-splash-750x1334.png",
        media:
          "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)",
      },
      {
        url: "/images/splash/wizrd-splash-2048x2732.png",
        media:
          "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)",
      },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
