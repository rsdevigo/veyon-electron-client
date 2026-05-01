import type { PersistedHostProfile } from '@veyon/shared';
import { normalizeApiBaseUrl } from '@veyon/shared';

export interface ProfileGroup {
  /** Normalized API base URL shared by profiles in this group. */
  normalizedBaseUrl: string;
  profiles: PersistedHostProfile[];
}

/**
 * Groups saved profiles by normalized API base URL, newest profile first within each group.
 */
export function groupProfilesByApiBase(profiles: PersistedHostProfile[]): ProfileGroup[] {
  const map = new Map<string, PersistedHostProfile[]>();
  const sorted = [...profiles].sort((a, b) => b.updatedAt - a.updatedAt);
  for (const p of sorted) {
    const key = normalizeApiBaseUrl(p.baseUrl);
    const list = map.get(key);
    if (list) list.push(p);
    else map.set(key, [p]);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([normalizedBaseUrl, groupProfiles]) => ({
      normalizedBaseUrl,
      profiles: groupProfiles,
    }));
}
