/**
 * Shared types and helpers used by desktop, web, and api-client.
 */
export const VEYON_SHARED_PACKAGE = '@veyon/shared' as const;

export { DEFAULT_POLL_INTERVAL_MS } from './config.js';
export { APP_ROUTE_PATHS } from './routes.js';
export type { AppRoutePath } from './routes.js';

export type {
  HostConnectionId,
  HostRuntimeSession,
  PersistedHostProfile,
  ConnectionLifecycleStatus,
} from './types/host-connection.js';
export type { PersistedApiServer, PrivateKeyEntry } from './types/library.js';
export type {
  CachedFeatureDescriptor,
  CachedSessionInfo,
  CachedUserInfo,
  CacheFetchKey,
  HostApiCache,
  HostCacheInvalidateSlice,
} from './types/host-cache.js';

export { loadPersistedHostProfiles, persistHostProfiles } from './persistence/host-profiles.js';
export {
  loadPersistedApiServers,
  persistApiServers,
  isPersistedApiServer,
} from './persistence/api-servers.js';
export {
  loadPersistedPrivateKeyEntries,
  persistPrivateKeyEntries,
  isPrivateKeyEntry,
} from './persistence/private-key-entries.js';

export { normalizeApiBaseUrl } from './utils/normalize-api-base-url.js';
export { generateClientId } from './utils/generate-client-id.js';

export {
  VEYON_DESKTOP_CREDENTIAL_PREFIX,
  clearAllDesktopCredentialSecrets,
  desktopCredentialSecretKey,
  hasDesktopSecureStorage,
  loadStoredConnectionCredentials,
  removeStoredCredentialForProfile,
  saveStoredConnectionCredentials,
  type StoredConnectionCredentialPayload,
  type VeyonDesktopBridge,
} from './security/desktop-credentials.js';

export { readWebSessionLastApiBase, writeWebSessionLastApiBase } from './security/web-session-prefs.js';
export {
  privateKeyPemSecretKey,
  savePrivateKeyPem,
  loadPrivateKeyPem,
  deletePrivateKeyPem,
} from './security/private-key-pem.js';

export {
  useConnectionStore,
  useLibraryStore,
  useSessionTimersStore,
  useUiStore,
  type ConnectionStoreState,
  type LibraryStoreState,
  type SessionTimersStoreState,
  type UiStoreState,
  type UiThemeMode,
} from './stores/index.js';
