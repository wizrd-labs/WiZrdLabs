import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { PortalFrame } from "@/components/portal-frame";
import {
  getSafeReturnTo,
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";

type LoginPageProps = {
  searchParams: RouteSearchParams;
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="CUSTOMER ACCOUNT / SIGN IN">
          <p className="route-loading" role="status">
            Preparing sign in…
          </p>
        </PortalFrame>
      }
    >
      <LoginPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginPageContent({ searchParams }: LoginPageProps) {
  const query = await searchParams;
  const returnTo = getSafeReturnTo(getSingleQueryValue(query.next));

  return (
    <PortalFrame backHref="/" backLabel="Service hub" stepLabel="SIGN IN">
      <AuthForm mode="login" returnTo={returnTo} />
    </PortalFrame>
  );
}
