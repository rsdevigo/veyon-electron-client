import type { PersistedHostProfile } from '@veyon/shared';
import { describe, expect, it } from 'vitest';

import { groupProfilesByApiBase } from '../group-profiles-by-api-base.js';

function profile(p: Partial<PersistedHostProfile> & Pick<PersistedHostProfile, 'id'>): PersistedHostProfile {
  return {
    displayName: 'x',
    baseUrl: 'http://h/api/v1',
    targetHost: 't',
    updatedAt: 0,
    ...p,
  };
}

describe('groupProfilesByApiBase', () => {
  it('groups by normalized base URL and sorts groups alphabetically', () => {
    const a = profile({ id: '1', baseUrl: 'http://a/api/v1/', updatedAt: 100 });
    const b = profile({ id: '2', baseUrl: 'http://b/api/v1', updatedAt: 50 });
    const groups = groupProfilesByApiBase([b, a]);
    expect(groups.map((g) => g.normalizedBaseUrl)).toEqual(['http://a/api/v1', 'http://b/api/v1']);
    expect(groups[0]?.profiles.map((p) => p.id)).toEqual(['1']);
    expect(groups[1]?.profiles.map((p) => p.id)).toEqual(['2']);
  });

  it('merges trailing-slash variants into one group', () => {
    const p1 = profile({ id: '1', baseUrl: 'http://z/api/v1', updatedAt: 1 });
    const p2 = profile({ id: '2', baseUrl: 'http://z/api/v1/', updatedAt: 2 });
    const groups = groupProfilesByApiBase([p1, p2]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.normalizedBaseUrl).toBe('http://z/api/v1');
  });

  it('orders profiles inside a group by updatedAt descending', () => {
    const older = profile({ id: 'old', baseUrl: 'http://x/api/v1', updatedAt: 1 });
    const newer = profile({ id: 'new', baseUrl: 'http://x/api/v1', updatedAt: 99 });
    const groups = groupProfilesByApiBase([older, newer]);
    expect(groups[0]?.profiles.map((p) => p.id)).toEqual(['new', 'old']);
  });
});
