import {
  createBriefHref,
  createConfirmationHref,
  createConsultationHref,
  createServiceCategoryHref,
  getPackage,
  getService,
  getServiceCategory,
} from "@/data/services";

export type RouteSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getSingleQueryValue(
  value: string | string[] | undefined,
): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function getSafeReturnTo(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/";
  }

  let destination: URL;
  try {
    destination = new URL(value, "https://internal.wizrd.invalid");
  } catch {
    return "/";
  }

  if (destination.origin !== "https://internal.wizrd.invalid") {
    return "/";
  }

  const { pathname, searchParams } = destination;
  const keys = [...searchParams.keys()];
  if (pathname === "/" && keys.length === 0) {
    return "/";
  }

  if (pathname === "/account" && keys.length === 0) {
    return "/account";
  }

  if (pathname === "/privacy" && keys.length === 0) {
    return "/privacy";
  }

  if (pathname === "/terms" && keys.length === 0) {
    return "/terms";
  }

  const projectValues = searchParams.getAll("project");
  const cleanupValues = searchParams.getAll("draftCleanup");
  const projectOnly = keys.length === 1 && keys[0] === "project";
  const projectWithCleanup =
    keys.length === 2 &&
    keys.includes("project") &&
    keys.includes("draftCleanup") &&
    cleanupValues.length === 1 &&
    cleanupValues[0] === "1";
  if (
    pathname === "/confirmation" &&
    (projectOnly || projectWithCleanup) &&
    projectValues.length === 1 &&
    projectIdPattern.test(projectValues[0])
  ) {
    return createConfirmationHref(
      projectValues[0].toLowerCase(),
      projectWithCleanup,
    );
  }

  const categoryMatch = pathname.match(/^\/services\/([^/]+)$/);
  if (categoryMatch && keys.length === 0) {
    const category = getServiceCategory(categoryMatch[1]);
    return category ? createServiceCategoryHref(category.id) : "/";
  }

  const serviceValues = searchParams.getAll("service");
  const packageValues = searchParams.getAll("package");
  const consultationProjectValues = searchParams.getAll("project");
  const hasConsultationProject = consultationProjectValues.length === 1;
  if (
    pathname === "/packages" &&
    keys.length === 1 &&
    keys[0] === "service" &&
    serviceValues.length === 1
  ) {
    const service = getService(serviceValues[0]);
    return service ? `/packages?service=${encodeURIComponent(service.id)}` : "/";
  }

  if (
    (keys.length !== 2 && keys.length !== 3) ||
    serviceValues.length !== 1 ||
    packageValues.length !== 1 ||
    !keys.every(
      (key) =>
        key === "service" ||
        key === "package" ||
        (key === "project" &&
          (pathname === "/consultation" || pathname === "/brief") &&
          hasConsultationProject &&
          projectIdPattern.test(consultationProjectValues[0])),
    )
  ) {
    return "/";
  }

  const service = getService(serviceValues[0]);
  const packageOption = service
    ? getPackage(service, packageValues[0])
    : undefined;
  if (!service || !packageOption) {
    return "/";
  }

  switch (pathname) {
    case "/consultation":
      return createConsultationHref(
        service.id,
        packageOption.id,
        hasConsultationProject
          ? consultationProjectValues[0].toLowerCase()
          : undefined,
      );
    case "/brief":
      return createBriefHref(
        service.id,
        packageOption.id,
        hasConsultationProject
          ? consultationProjectValues[0].toLowerCase()
          : undefined,
      );
    default:
      return "/";
  }
}
