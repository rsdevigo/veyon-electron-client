import type { VeyonDesktopBridge } from './desktop-credentials.js';

const PEM_KEY_PREFIX = 'veyon:private-key-pem:' as const;

function getBridge(): VeyonDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const d = (window as unknown as { veyonDesktop?: Partial<VeyonDesktopBridge> }).veyonDesktop;
  if (!d?.getSecret || !d?.setSecret || !d?.deleteSecret || !d?.clearCredentialSecrets) {
    return null;
  }
  return d as VeyonDesktopBridge;
}

/** Secure-storage key for PEM tied to a private key library entry id. */
export function privateKeyPemSecretKey(entryId: string): string {
  return `${PEM_KEY_PREFIX}${entryId}`;
}

/** Desktop only: persists PEM for a library entry in OS secure storage. */
export async function savePrivateKeyPem(entryId: string, pem: string): Promise<void> {
  const bridge = getBridge();
  if (!bridge) {
    throw new Error('Armazenamento PEM só está disponível na aplicação desktop.');
  }
  await bridge.setSecret(privateKeyPemSecretKey(entryId), pem);
}

export async function loadPrivateKeyPem(entryId: string): Promise<string | null> {
  const bridge = getBridge();
  if (!bridge) return null;
  return bridge.getSecret(privateKeyPemSecretKey(entryId));
}

export async function deletePrivateKeyPem(entryId: string): Promise<void> {
  const bridge = getBridge();
  if (!bridge) return;
  await bridge.deleteSecret(privateKeyPemSecretKey(entryId));
}
