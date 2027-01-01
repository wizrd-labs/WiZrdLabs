"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navigation = [
  { href: "/admin", label: "Overview", glyph: "◈" },
  { href: "/admin/customers", label: "Customers", glyph: "◎" },
  { href: "/admin/consultations", label: "Consultations", glyph: "⌁" },
  { href: "/admin/projects", label: "Projects", glyph: "▦" },
  { href: "/admin/reviews", label: "Reviews", glyph: "✳" },
  { href: "/admin/ai", label: "WiZrd AI", glyph: "✧" },
] as const;

const titles = new Map<string, string>([
  ["/admin", "Command Center"],
  ["/admin/customers", "Customers"],
  ["/admin/consultations", "Consultations"],
  ["/admin/projects", "Projects"],
  ["/admin/reviews", "Customer reviews"],
  ["/admin/ai", "WiZrd AI"],
]);

export function AdminNavigation({ identity }: { identity: string }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const title =
    titles.get(pathname) ??
    (pathname.startsWith("/admin/ai/") ? "Conversation detail" : "Record detail");
  const activeHref =
    navigation.find(
      (item) => item.href !== "/admin" && pathname.startsWith(item.href),
    )?.href ?? "/admin";

  return (
    <>
      <header className="admin-header">
        <button
          aria-controls="admin-navigation"
          aria-expanded={isOpen}
          aria-label={isOpen ? "Close admin navigation" : "Open admin navigation"}
          className="admin-menu-toggle"
          onClick={() => setIsOpen((open) => !open)}
          type="button"
        >
          <span aria-hidden="true">☰</span>
        </button>
        <div className="admin-header__title">
          <p className="admin-eyebrow">WIZRD LABS / COMMAND CENTER</p>
          <h1>{title}</h1>
          <nav aria-label="Breadcrumb" className="admin-breadcrumb">
            <ol>
              <li><Link href="/admin">Command Center</Link></li>
              {pathname !== "/admin" && (
                <>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page">{title}</li>
                </>
              )}
            </ol>
          </nav>
        </div>
        <div className="admin-header__identity">
          <span className="admin-owner-indicator" aria-hidden="true" />
          <span>{identity}</span>
          <span className="admin-role-chip">OWNER</span>
        </div>
      </header>

      {isOpen && (
        <button
          aria-label="Close admin navigation"
          className="admin-drawer-backdrop"
          onClick={() => setIsOpen(false)}
          type="button"
        />
      )}
      <aside
        aria-label="Command Center"
        className={`admin-sidebar${isOpen ? " admin-sidebar--open" : ""}`}
        id="admin-navigation"
      >
        <Link
          className="admin-brand"
          href="/admin"
          onClick={() => setIsOpen(false)}
        >
          <span className="admin-brand__mark" aria-hidden="true">W</span>
          <span>
            <strong>WiZrd Labs</strong>
            <small>Command Center</small>
          </span>
        </Link>
        <p className="admin-sidebar__label">OPERATIONS</p>
        <nav className="admin-nav" aria-label="Admin modules">
          {navigation.map((item) => (
            <Link
              aria-current={activeHref === item.href ? "page" : undefined}
              className={`admin-nav__link${activeHref === item.href ? " admin-nav__link--active" : ""}`}
              href={item.href}
              key={item.href}
              onClick={() => setIsOpen(false)}
            >
              <span aria-hidden="true" className="admin-nav__glyph">{item.glyph}</span>
              <span>{item.label}</span>
              <span aria-hidden="true" className="admin-nav__arrow">↗</span>
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar__footer">
          <span className="admin-status-dot" />
          <span>Owner access verified</span>
        </div>
      </aside>
    </>
  );
}
