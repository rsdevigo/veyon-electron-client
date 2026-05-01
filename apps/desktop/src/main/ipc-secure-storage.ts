import { ipcMain } from 'electron';

import {
  assertValidSecretKey,
  assertValidSecretValue,
  secureStorageClearCredentialAccounts,
  secureStorageRead,
  secureStorageRemove,
  secureStorageWrite,
} from './secure-storage.js';

function payloadKey(data: unknown): string {
  if (!data || typeof data !== 'object') throw new Error('Pedido inválido.');
  const key = (data as { key?: unknown }).key;
  assertValidSecretKey(key);
  return key;
}

export function registerSecureStorageIpcHandlers(): void {
  ipcMain.handle('secureStorage:read', async (_event, data: unknown) => {
    const key = payloadKey(data);
    return secureStorageRead(key);
  });

  ipcMain.handle('secureStorage:write', async (_event, data: unknown) => {
    if (!data || typeof data !== 'object') throw new Error('Pedido inválido.');
    const key = (data as { key?: unknown }).key;
    const value = (data as { value?: unknown }).value;
    assertValidSecretKey(key);
    assertValidSecretValue(value);
    await secureStorageWrite(key, value);
    return { ok: true as const };
  });

  ipcMain.handle('secureStorage:remove', async (_event, data: unknown) => {
    const key = payloadKey(data);
    await secureStorageRemove(key);
    return { ok: true as const };
  });

  ipcMain.handle('secureStorage:clearCredentials', async () => {
    await secureStorageClearCredentialAccounts();
    return { ok: true as const };
  });
}
