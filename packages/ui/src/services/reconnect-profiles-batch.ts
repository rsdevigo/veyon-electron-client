import type { PersistedHostProfile } from '@veyon/shared';
import { normalizeApiBaseUrl, useConnectionStore } from '@veyon/shared';

import { tryReconnectProfile } from './reconnect-profile.js';

export const RECONNECT_BATCH_CONCURRENCY = 3;

export type BatchReconnectPrecheckError =
  | 'mixed_server'
  | 'mixed_auth_method'
  | 'missing_auth_method'
  | 'unknown_profile';

export type TryReconnectProfilesBatchResult =
  | {
      ok: false;
      error: BatchReconnectPrecheckError;
      message: string;
    }
  | {
      ok: true;
      succeeded: string[];
      failed: Array<{ profileId: string; reason: string; message?: string }>;
    };

export type BatchReconnectValidationResult =
  | { valid: true }
  | { valid: false; error: BatchReconnectPrecheckError; message: string };

function uniqueStrings(ids: string[]): string[] {
  return [...new Set(ids)];
}

/** Exported for tests: validates same normalized base URL and single non-empty auth method UUID. */
export function validateBatchReconnectProfiles(profiles: PersistedHostProfile[]): BatchReconnectValidationResult {
  const bases = new Set(profiles.map((p) => normalizeApiBaseUrl(p.baseUrl)));
  if (bases.size > 1) {
    return {
      valid: false,
      error: 'mixed_server',
      message: 'Todos os perfis devem partilhar o mesmo URL base da API.',
    };
  }

  const methods = profiles.map((p) => p.lastAuthMethodUid?.trim() ?? '');
  if (methods.some((m) => !m)) {
    return {
      valid: false,
      error: 'missing_auth_method',
      message: 'Alguns perfis ainda não têm método gravado. Ligue individualmente primeiro.',
    };
  }
  if (new Set(methods).size > 1) {
    return {
      valid: false,
      error: 'mixed_auth_method',
      message: 'Todos os perfis devem usar o mesmo método de autenticação.',
    };
  }

  return { valid: true };
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;
  async function worker(): Promise<void> {
    while (true) {
      const i = nextIndex++;
      if (i >= items.length) return;
      results[i] = await fn(items[i]!, i);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export async function tryReconnectProfilesBatch(profileIds: string[]): Promise<TryReconnectProfilesBatchResult> {
  const unique = uniqueStrings(profileIds);
  const store = useConnectionStore.getState();
  const profiles: PersistedHostProfile[] = [];
  for (const id of unique) {
    const p = store.getProfile(id);
    if (!p) {
      return { ok: false, error: 'unknown_profile', message: `Perfil em falta: ${id}` };
    }
    profiles.push(p);
  }

  const pre = validateBatchReconnectProfiles(profiles);
  if (!pre.valid) return { ok: false, error: pre.error, message: pre.message };

  const succeeded: string[] = [];
  const failed: Array<{ profileId: string; reason: string; message?: string }> = [];

  const outcomes = await mapPool(profiles, RECONNECT_BATCH_CONCURRENCY, async (profile) => {
    const r = await tryReconnectProfile(profile);
    return { profile, r };
  });

  for (const { profile, r } of outcomes) {
    if (r.ok) {
      succeeded.push(profile.id);
      store.setHostRuntime(profile.id, {
        status: 'ready',
        connectionUid: r.auth.connectionUid,
        validUntil: r.auth.validUntil,
        errorMessage: undefined,
      });
    } else {
      failed.push({
        profileId: profile.id,
        reason: r.reason,
        message: r.message,
      });
    }
  }

  return { ok: true, succeeded, failed };
}
