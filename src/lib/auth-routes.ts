export function createAuthHref(
  route: "/login" | "/signup",
  returnTo: string,
): string {
  const query = new URLSearchParams({ next: returnTo });
  return `${route}?${query.toString()}`;
}
