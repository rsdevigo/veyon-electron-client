/**
 * Stable id for a saved host profile (generated client-side).
 */
export type HostConnectionId = string;

/** Persisted metadata for a target host (no secrets). */
export interface PersistedHostProfile {
  id: HostConnectionId;
  displayName: string;
  baseUrl: string;
  targetHost: string;
  updatedAt: number;
  /** When set, references a row in the API servers library. */
  apiServerId?: string;
  /** Auth method UUID used on last successful connect (for batch reconnect). */
  lastAuthMethodUid?: string;
  /** When AuthKeys used a library entry, references that entry id in IndexedDB. */
  lastPrivateKeyEntryId?: string;
}

export type ConnectionLifecycleStatus =
  | 'disconnected'
  | 'authenticating'
  | 'ready'
  | 'error';

/** In-memory session state for an authenticated host. */
export interface HostRuntimeSession {
  connectionUid?: string;
  validUntil?: number;
  status: ConnectionLifecycleStatus;
  errorMessage?: string;
}
