import { AuthMethodUid } from '@veyon/api-client';
import type { PersistedHostProfile } from '@veyon/shared';
import { describe, expect, it } from 'vitest';

import { validateBatchReconnectProfiles } from '../reconnect-profiles-batch.js';

function profile(p: Partial<PersistedHostProfile> & Pick<PersistedHostProfile, 'id'>): PersistedHostProfile {
  return {
    displayName: 'x',
    baseUrl: 'http://host/api/v1',
    targetHost: 't',
    updatedAt: 0,
    ...p,
  };
}

describe('validateBatchReconnectProfiles', () => {
  it('accepts profiles with same normalized base and same auth method', () => {
    const res = validateBatchReconnectProfiles([
      profile({ id: 'a', lastAuthMethodUid: AuthMethodUid.AuthSimple }),
      profile({ id: 'b', baseUrl: 'http://host/api/v1/', lastAuthMethodUid: AuthMethodUid.AuthSimple }),
    ]);
    expect(res).toEqual({ valid: true });
  });

  it('rejects mixed server', () => {
    const res = validateBatchReconnectProfiles([
      profile({ id: 'a', baseUrl: 'http://a/api/v1', lastAuthMethodUid: AuthMethodUid.AuthSimple }),
      profile({ id: 'b', baseUrl: 'http://b/api/v1', lastAuthMethodUid: AuthMethodUid.AuthSimple }),
    ]);
    expect(res.valid).toBe(false);
    if (!res.valid) expect(res.error).toBe('mixed_server');
  });

  it('rejects missing auth method', () => {
    const res = validateBatchReconnectProfiles([
      profile({ id: 'a', lastAuthMethodUid: AuthMethodUid.AuthSimple }),
      profile({ id: 'b', lastAuthMethodUid: '' }),
    ]);
    expect(res.valid).toBe(false);
    if (!res.valid) expect(res.error).toBe('missing_auth_method');
  });

  it('rejects mixed auth method', () => {
    const res = validateBatchReconnectProfiles([
      profile({ id: 'a', lastAuthMethodUid: AuthMethodUid.AuthSimple }),
      profile({ id: 'b', lastAuthMethodUid: AuthMethodUid.AuthKeys }),
    ]);
    expect(res.valid).toBe(false);
    if (!res.valid) expect(res.error).toBe('mixed_auth_method');
  });
});
