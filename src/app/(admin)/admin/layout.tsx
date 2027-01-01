import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { AdminAccessError, requireAdmin } from "@/lib/admin/require-admin";
import { AdminAccessNotice, AdminShell } from "@/components/admin/admin-shell";
import AdminLoading from "./loading";
import { createAuthHref } from "@/lib/auth-routes";

export const metadata: Metadata = {
  title: "Command Center | WiZrd Labs",
  description: "Owner-only operations dashboard for WiZrd Labs.",
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}

async function AdminLayoutContent({ children }: { children: ReactNode }) {
  await io();

  let admin: Awaited<ReturnType<typeof requireAdmin>> | null = null;
  let accessError: AdminAccessError | null = null;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (!(error instanceof AdminAccessError)) {
      throw error;
    }
    accessError = error;
  }

  if (accessError) {
    if (accessError.status === 401) {
      redirect(createAuthHref("/login", "/admin"));
    }
    if (accessError.status === 403) {
      return (
        <AdminAccessNotice
          title="Owner access required"
          message="This account does not have an active WiZrd Labs owner membership."
        />
      );
    }
    return (
      <AdminAccessNotice
        title="Command Center unavailable"
        message="Owner access could not be verified. Please try again later."
        href="/"
        linkLabel="Return to WiZrd Labs"
      />
    );
  }

  if (!admin) {
    throw new Error("Admin authorization returned no verified owner.");
  }
  return (
    <AdminShell identity={admin.user.email ?? "Verified owner"}>
      <Suspense fallback={<AdminLoading />}>{children}</Suspense>
    </AdminShell>
  );
}
