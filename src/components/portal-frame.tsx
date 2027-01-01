import Link from "next/link";
import type { ReactNode } from "react";
import { PortalMenu } from "@/components/portal-menu";

type PortalFrameProps = {
  children: ReactNode;
  className?: string;
  backHref?: string;
  backLabel?: string;
  stepLabel?: string;
  showTagline?: boolean;
  readingMode?: boolean;
  hideWallpaper?: boolean;
};

export function PortalFrame({
  children,
  className,
  backHref,
  backLabel = "Back",
  stepLabel,
  showTagline = false,
  readingMode = false,
  hideWallpaper = false,
}: PortalFrameProps) {
  return (
    <div
      className={`portal-frame${readingMode ? " portal-frame--reading" : ""}${hideWallpaper ? " portal-frame--no-wallpaper" : ""}${className ? ` ${className}` : ""}`}
    >
      <header className="portal-header">
        <div className="portal-header__identity">
          {backHref ? (
            <Link
              aria-label={backLabel}
              className="portal-back"
              href={backHref}
            >
              <span aria-hidden="true">←</span>
              <span className="portal-back__label">{backLabel}</span>
            </Link>
          ) : null}
          <Link className="portal-wordmark" href="/" aria-label="WiZrd Labs service hub">
            <span>WiZrd</span>
            <span className="portal-wordmark__labs">Labs</span>
          </Link>
          {showTagline ? (
            <span className="portal-tagline">Build. Brand. Automate. Grow.</span>
          ) : null}
        </div>
        <PortalMenu />
        {stepLabel ? <p className="portal-step">{stepLabel}</p> : null}
      </header>
      <main className="portal-main">{children}</main>
    </div>
  );
}
