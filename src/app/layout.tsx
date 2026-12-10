import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WiZrd Labs | Digital Service Portal",
  description:
    "Choose a WiZrd Labs service, explore package options and prepare your project brief.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
