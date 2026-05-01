/** Prefix for OS / encrypted-file secrets tied to a persisted host profile id. */
export const VEYON_DESKTOP_CREDENTIAL_PREFIX = 'veyon:credential:' as const;

export interface VeyonDesktopBridge {
  getSecret(key: string): Promise<string | null>;
  setSecret(key: string, value: string): Promise<void>;
  deleteSecret(key: string): Promise<void>;
  clearCredentialSecrets(): Promise<void>;
}

function getBridge(): VeyonDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const d = (window as unknown as { veyonDesktop?: Partial<VeyonDesktopBridge> }).veyonDesktop;
  if (!d?.getSecret || !d?.setSecret || !d?.deleteSecret || !d?.clearCredentialSecrets) {
    return null;
  }
  return d as VeyonDesktopBridge;
}

/** True when running inside Electron with the hardened preload bridge (not static web). */
export function hasDesktopSecureStorage(): boolean {
  return getBridge() !== null;
}

export function desktopCredentialSecretKey(profileId: string): string {
  return `${VEYON_DESKTOP_CREDENTIAL_PREFIX}${profileId}`;
}

export interface StoredConnectionCredentialPayload {
  method: string;
  credentials: Record<string, unknown>;
}

export async function saveStoredConnectionCredentials(
  profileId: string,
  payload: StoredConnectionCredentialPayload,
): Promise<void> {
  const bridge = getBridge();
  if (!bridge) {
    throw new Error('Armazenamento seguro do sistema só está disponível na aplicação desktop.');
  }
  await bridge.setSecret(desktopCredentialSecretKey(profileId), JSON.stringify(payload));
}

export async function removeStoredCredentialForProfile(profileId: string): Promise<void> {
  const bridge = getBridge();
  if (!bridge) return;
  await bridge.deleteSecret(desktopCredentialSecretKey(profileId));
}

/** Removes every `veyon:credential:*` entry (see main process). */
export async function clearAllDesktopCredentialSecrets(): Promise<void> {
  const bridge = getBridge();
  if (!bridge) return;
  await bridge.clearCredentialSecrets();
}

export async function loadStoredConnectionCredentials(
  profileId: string,
): Promise<StoredConnectionCredentialPayload | null> {
  const bridge = getBridge();
  if (!bridge) return null;
  const raw = await bridge.getSecret(desktopCredentialSecretKey(profileId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const o = parsed as Record<string, unknown>;
    if (typeof o.method !== 'string') return null;
    if (typeof o.credentials !== 'object' || o.credentials === null) return null;
    return {
      method: o.method,
      credentials: o.credentials as Record<string, unknown>,
    };
  } catch {
    return null;
  }
}
