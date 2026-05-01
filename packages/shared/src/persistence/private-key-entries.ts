import { get, set } from 'idb-keyval';

import type { PrivateKeyEntry } from '../types/library.js';

const PRIVATE_KEY_ENTRIES_KEY = 'veyon:v1:private-key-entries';

export async function loadPersistedPrivateKeyEntries(): Promise<PrivateKeyEntry[]> {
  const raw = await get<PrivateKeyEntry[]>(PRIVATE_KEY_ENTRIES_KEY);
  if (!Array.isArray(raw)) return [];
  return raw.filter(isPrivateKeyEntry);
}

export async function persistPrivateKeyEntries(entries: PrivateKeyEntry[]): Promise<void> {
  await set(PRIVATE_KEY_ENTRIES_KEY, entries);
}

export function isPrivateKeyEntry(value: unknown): value is PrivateKeyEntry {
  if (typeof value !== 'object' || value === null) return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.displayName === 'string' &&
    typeof o.veyonKeyName === 'string' &&
    typeof o.updatedAt === 'number'
  );
}
