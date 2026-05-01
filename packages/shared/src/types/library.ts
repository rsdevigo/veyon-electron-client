/**
 * Saved API server metadata (IndexedDB). No secrets.
 * `baseUrl` should be normalized via {@link normalizeApiBaseUrl}.
 */
export interface PersistedApiServer {
  id: string;
  displayName: string;
  baseUrl: string;
  updatedAt: number;
}

/**
 * Private key library entry metadata (IndexedDB). PEM is desktop-only secure storage.
 */
export interface PrivateKeyEntry {
  id: string;
  displayName: string;
  /** Veyon key name sent as `keyname` in AuthKeys credentials. */
  veyonKeyName: string;
  updatedAt: number;
}
