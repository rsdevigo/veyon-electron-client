import { app, safeStorage } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';

/** Matches accounts created for saved connection credentials (main / IPC). */
export const VEYON_CREDENTIAL_ACCOUNT_PREFIX = 'veyon:credential:' as const;

const KEYTAR_SERVICE = 'io.veyon.client';
const MAX_VALUE_UTF8_BYTES = 256 * 1024;

let keytarModule: typeof import('keytar') | null | false = null;

async function getKeytar(): Promise<typeof import('keytar') | null> {
  if (keytarModule === false) return null;
  if (keytarModule !== null) return keytarModule;
  try {
    keytarModule = await import('keytar');
    return keytarModule;
  } catch {
    keytarModule = false;
    return null;
  }
}

function safeStorageFilePath(): string {
  return path.join(app.getPath('userData'), 'veyon-safe-storage.json');
}

interface EncryptedStoreFile {
  v: 1;
  entries: Record<string, string>;
}

async function readEncryptedFile(): Promise<Record<string, string>> {
  try {
    const raw = await fs.readFile(safeStorageFilePath(), 'utf8');
    const parsed = JSON.parse(raw) as EncryptedStoreFile;
    if (parsed?.v === 1 && parsed.entries && typeof parsed.entries === 'object') {
      return parsed.entries;
    }
  } catch {
    /* missing or corrupt */
  }
  return {};
}

async function writeEncryptedFile(entries: Record<string, string>): Promise<void> {
  const payload: EncryptedStoreFile = { v: 1, entries };
  await fs.writeFile(safeStorageFilePath(), JSON.stringify(payload), 'utf8');
}

async function readFromSafeFile(key: string): Promise<string | null> {
  if (!safeStorage.isEncryptionAvailable()) return null;
  const entries = await readEncryptedFile();
  const b64 = entries[key];
  if (!b64 || typeof b64 !== 'string') return null;
  try {
    const buf = Buffer.from(b64, 'base64');
    return safeStorage.decryptString(buf);
  } catch {
    return null;
  }
}

async function writeToSafeFile(key: string, value: string): Promise<void> {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Os dados do utilizador não permitem encriptação segura (safeStorage indisponível).');
  }
  const enc = safeStorage.encryptString(value);
  const entries = await readEncryptedFile();
  entries[key] = Buffer.from(enc).toString('base64');
  await writeEncryptedFile(entries);
}

async function deleteFromSafeFile(key: string): Promise<void> {
  const entries = await readEncryptedFile();
  if (!(key in entries)) return;
  delete entries[key];
  await writeEncryptedFile(entries);
}

export async function secureStorageRead(key: string): Promise<string | null> {
  const kt = await getKeytar();
  if (kt) {
    try {
      const fromKeytar = await kt.default.getPassword(KEYTAR_SERVICE, key);
      if (fromKeytar !== null) return fromKeytar;
    } catch {
      /* fall through */
    }
  }
  return readFromSafeFile(key);
}

export async function secureStorageWrite(key: string, value: string): Promise<void> {
  const kt = await getKeytar();
  if (kt) {
    try {
      await kt.default.setPassword(KEYTAR_SERVICE, key, value);
      await deleteFromSafeFile(key);
      return;
    } catch {
      /* fall through to safe file */
    }
  }
  await writeToSafeFile(key, value);
}

export async function secureStorageRemove(key: string): Promise<void> {
  const kt = await getKeytar();
  if (kt) {
    try {
      await kt.default.deletePassword(KEYTAR_SERVICE, key);
    } catch {
      /* ignore */
    }
  }
  await deleteFromSafeFile(key);
}

export async function secureStorageClearCredentialAccounts(): Promise<void> {
  const kt = await getKeytar();
  if (kt) {
    try {
      const found = await kt.default.findCredentials(KEYTAR_SERVICE);
      for (const row of found) {
        if (typeof row.account === 'string' && row.account.startsWith(VEYON_CREDENTIAL_ACCOUNT_PREFIX)) {
          await kt.default.deletePassword(KEYTAR_SERVICE, row.account);
        }
      }
    } catch {
      /* ignore */
    }
  }

  const entries = await readEncryptedFile();
  let changed = false;
  for (const k of Object.keys(entries)) {
    if (k.startsWith(VEYON_CREDENTIAL_ACCOUNT_PREFIX)) {
      delete entries[k];
      changed = true;
    }
  }
  if (changed) await writeEncryptedFile(entries);
}

export function assertValidSecretKey(key: unknown): asserts key is string {
  if (typeof key !== 'string' || key.length < 1 || key.length > 256) {
    throw new Error('Chave de armazenamento inválida.');
  }
  if (!/^[a-zA-Z0-9:_/.-]+$/.test(key)) {
    throw new Error('Chave de armazenamento inválida.');
  }
}

export function assertValidSecretValue(value: unknown): asserts value is string {
  if (typeof value !== 'string') {
    throw new Error('Valor inválido.');
  }
  const n = Buffer.byteLength(value, 'utf8');
  if (n > MAX_VALUE_UTF8_BYTES) {
    throw new Error('Valor demasiado grande.');
  }
}
