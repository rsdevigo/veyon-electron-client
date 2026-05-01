import { AuthMethodUid, createVeyonClient, type AuthenticateResponse } from '@veyon/api-client';
import {
  hasDesktopSecureStorage,
  loadPrivateKeyPem,
  loadStoredConnectionCredentials,
  normalizeApiBaseUrl,
  useLibraryStore,
  type PersistedHostProfile,
} from '@veyon/shared';

export type ReconnectFailureReason =
  | 'needs_password'
  | 'needs_pem'
  | 'needs_method_fetch'
  | 'error';

export type TryReconnectProfileResult =
  | { ok: true; auth: AuthenticateResponse }
  | { ok: false; reason: ReconnectFailureReason; message?: string };

export async function tryReconnectProfile(profile: PersistedHostProfile): Promise<TryReconnectProfileResult> {
  const client = createVeyonClient({ baseURL: normalizeApiBaseUrl(profile.baseUrl) });
  const host = profile.targetHost.trim();

  const fromVault = hasDesktopSecureStorage() ? await loadStoredConnectionCredentials(profile.id) : null;
  if (fromVault) {
    try {
      const auth = await client.authentication.authenticate(host, {
        method: fromVault.method,
        credentials: fromVault.credentials,
      });
      return { ok: true, auth };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return { ok: false, reason: 'error', message };
    }
  }

  const methodUid = profile.lastAuthMethodUid;
  if (!methodUid) {
    return {
      ok: false,
      reason: 'needs_method_fetch',
      message: 'Ligue este perfil uma vez para gravar o método de autenticação.',
    };
  }

  if (methodUid === AuthMethodUid.AuthKeys) {
    const entryId = profile.lastPrivateKeyEntryId;
    if (!entryId) {
      return { ok: false, reason: 'needs_pem', message: 'Introduza o PEM na página de ligação.' };
    }
    const entry = useLibraryStore.getState().getPrivateKeyEntry(entryId);
    if (!entry) {
      return { ok: false, reason: 'needs_pem', message: 'Entrada de chave em falta na biblioteca.' };
    }
    if (!hasDesktopSecureStorage()) {
      return { ok: false, reason: 'needs_pem', message: 'No browser o PEM não é guardado.' };
    }
    const pem = await loadPrivateKeyPem(entryId);
    if (!pem?.trim()) {
      return { ok: false, reason: 'needs_pem', message: 'Sem PEM guardado para esta entrada.' };
    }
    try {
      const auth = await client.authentication.authenticate(host, {
        method: AuthMethodUid.AuthKeys,
        credentials: {
          keyname: entry.veyonKeyName,
          keydata: pem,
        },
      });
      return { ok: true, auth };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return { ok: false, reason: 'error', message };
    }
  }

  return { ok: false, reason: 'needs_password', message: 'Credenciais não estão no cofre.' };
}
