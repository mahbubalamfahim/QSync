/**
 * Builds a relay URL from a shared base URL and a path, normalizing the base
 * URL's trailing slash so the result never contains a double slash.
 *
 * RELAY_URL is treated as a shared base URL (e.g.
 * https://relay.example.com). The path (e.g. /v1/sms/send or
 * /v1/subscription/query-base) is appended with exactly one separator.
 *
 * AppLink credentials and RELAY_SHARED_SECRET are never part of the URL; they
 * are sent server-side via the Authorization header only.
 */
export function buildRelayUrl(baseUrl: string, path: string): string {
  const base = (baseUrl ?? '').replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
