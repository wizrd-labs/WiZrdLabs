import type { ReactNode } from "react";
import Link from "next/link";
import { AdminNavigation } from "@/components/admin/admin-navigation";

export function AdminShell({
  children,
  identity,
}: {
  children: ReactNode;
  identity: string;
}) {
  return (
    <div className="admin-shell">
      <AdminNavigation identity={identity} />
      <main className="admin-main">
        <div className="admin-main__content">{children}</div>
      </main>
    </div>
  );
}

export function AdminAccessNotice({
  title,
  message,
  href = "/account",
  linkLabel = "Return to customer account",
}: {
  title: string;
  message: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <main className="admin-access-page">
      <div className="admin-access-card">
        <span className="admin-brand__mark" aria-hidden="true">W</span>
        <p className="admin-eyebrow">WIZRD LABS / RESTRICTED</p>
        <h1>{title}</h1>
        <p>{message}</p>
        <Link className="admin-button" href={href}>{linkLabel}</Link>
      </div>
    </main>
  );
}
