import { get, set } from 'idb-keyval';

import type { PersistedApiServer } from '../types/library.js';

const API_SERVERS_KEY = 'veyon:v1:api-servers';

export async function loadPersistedApiServers(): Promise<PersistedApiServer[]> {
  const raw = await get<PersistedApiServer[]>(API_SERVERS_KEY);
  if (!Array.isArray(raw)) return [];
  return raw.filter(isPersistedApiServer);
}

export async function persistApiServers(servers: PersistedApiServer[]): Promise<void> {
  await set(API_SERVERS_KEY, servers);
}

export function isPersistedApiServer(value: unknown): value is PersistedApiServer {
  if (typeof value !== 'object' || value === null) return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.displayName === 'string' &&
    typeof o.baseUrl === 'string' &&
    typeof o.updatedAt === 'number'
  );
}
