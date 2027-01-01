import { Suspense, type ReactNode } from "react";
import AdminLoading from "./admin/loading";

export default function AdminRouteGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <Suspense fallback={<AdminLoading />}>{children}</Suspense>;
}
