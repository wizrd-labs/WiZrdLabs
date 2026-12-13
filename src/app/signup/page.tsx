import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { PortalFrame } from "@/components/portal-frame";
import {
  getSafeReturnTo,
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";

type SignupPageProps = {
  searchParams: RouteSearchParams;
};

export default function SignupPage({ searchParams }: SignupPageProps) {
  return (
    <Suspense
      fallback={
        <PortalFrame stepLabel="CUSTOMER ACCOUNT / CREATE">
          <p className="route-loading" role="status">
            Preparing account creation…
          </p>
        </PortalFrame>
      }
    >
      <SignupPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignupPageContent({ searchParams }: SignupPageProps) {
  const query = await searchParams;
  const returnTo = getSafeReturnTo(getSingleQueryValue(query.next));

  return (
    <PortalFrame backHref="/" backLabel="Service hub" stepLabel="CREATE ACCOUNT">
      <AuthForm mode="signup" returnTo={returnTo} />
    </PortalFrame>
  );
}
