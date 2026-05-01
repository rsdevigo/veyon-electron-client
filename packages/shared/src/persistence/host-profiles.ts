import { get, set } from 'idb-keyval';

import type { PersistedHostProfile } from '../types/host-connection.js';

const HOST_PROFILES_KEY = 'veyon:v1:host-profiles';

export async function loadPersistedHostProfiles(): Promise<PersistedHostProfile[]> {
  const raw = await get<PersistedHostProfile[]>(HOST_PROFILES_KEY);
  if (!Array.isArray(raw)) return [];
  return raw.filter(isPersistedHostProfile);
}

export async function persistHostProfiles(profiles: PersistedHostProfile[]): Promise<void> {
  await set(HOST_PROFILES_KEY, profiles);
}

function isPersistedHostProfile(value: unknown): value is PersistedHostProfile {
  if (typeof value !== 'object' || value === null) return false;
  const o = value as Record<string, unknown>;
  if (
    typeof o.id !== 'string' ||
    typeof o.displayName !== 'string' ||
    typeof o.baseUrl !== 'string' ||
    typeof o.targetHost !== 'string' ||
    typeof o.updatedAt !== 'number'
  ) {
    return false;
  }
  if (o.apiServerId !== undefined && typeof o.apiServerId !== 'string') return false;
  if (o.lastAuthMethodUid !== undefined && typeof o.lastAuthMethodUid !== 'string') return false;
  if (o.lastPrivateKeyEntryId !== undefined && typeof o.lastPrivateKeyEntryId !== 'string') return false;
  return true;
}
