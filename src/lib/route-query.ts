export type RouteSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export function getSingleQueryValue(
  value: string | string[] | undefined,
): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}
