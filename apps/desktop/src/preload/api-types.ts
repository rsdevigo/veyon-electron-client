export interface VeyonDesktopAPI {
  ping: () => Promise<string>;
  /** Read a secret stored via OS keychain / Credential Manager or encrypted local fallback. */
  getSecret: (key: string) => Promise<string | null>;
  /** Persist a secret (see main process size and key validation). */
  setSecret: (key: string, value: string) => Promise<void>;
  /** Remove one secret by key. */
  deleteSecret: (key: string) => Promise<void>;
  /** Remove all saved connection credential blobs (`veyon:credential:*`). */
  clearCredentialSecrets: () => Promise<void>;
}
