/**
 * Cached API snapshots keyed by host profile id.
 * Shapes mirror {@link @veyon/api-client} DTOs without coupling this package to axios.
 */
export interface CachedUserInfo {
  login: string;
  fullName: string;
}

export interface CachedSessionInfo {
  sessionId: number;
  sessionUptime: number;
  sessionClientAddress: string;
  sessionClientName: string;
  sessionHostName: string;
}

export interface CachedFeatureDescriptor {
  uuid: string;
  name?: string;
}

export type CacheFetchKey = 'user' | 'session' | 'features' | 'screenLock';

/** Fields that can be selectively cleared from {@link HostApiCache}. */
export type HostCacheInvalidateSlice =
  | 'user'
  | 'session'
  | 'features'
  | 'screenLockActive'
  | 'inputLockActive';

export interface HostApiCache {
  user?: CachedUserInfo;
  session?: CachedSessionInfo;
  features?: CachedFeatureDescriptor[];
  screenLockActive?: boolean;
  inputLockActive?: boolean;
  lastFetchedAt: Partial<Record<CacheFetchKey, number>>;
}
