import { invoke } from '@tauri-apps/api/core';

function isTauriShell(): boolean {
  return Boolean(import.meta.env.TAURI_PLATFORM);
}

/**
 * Maps `@veyon/shared` desktop credential APIs to Tauri secure-storage commands so
 * `hasDesktopSecureStorage()` resolves without renaming shared types.
 */
export function installVeyonDesktopBridge(): void {
  if (!isTauriShell()) return;

  const bridge = {
    getSecret: (key: string) => invoke<string | null>('secure_storage_read', { key }),
    setSecret: (key: string, value: string) => invoke<void>('secure_storage_write', { key, value }),
    deleteSecret: (key: string) => invoke<void>('secure_storage_remove', { key }),
    clearCredentialSecrets: () => invoke<void>('secure_storage_clear_credentials'),
  };

  (window as unknown as { veyonDesktop?: typeof bridge }).veyonDesktop = bridge;
}

installVeyonDesktopBridge();
