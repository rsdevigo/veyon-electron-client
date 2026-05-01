/** Normalizes API base URL for persistence and grouping (no trailing slashes). */
export function normalizeApiBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}
