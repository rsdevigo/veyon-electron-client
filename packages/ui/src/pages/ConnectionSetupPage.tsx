import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { AuthMethodInfo, AuthenticateRequest } from '@veyon/api-client';
import { AuthMethodUid, createVeyonClient } from '@veyon/api-client';
import {
  APP_ROUTE_PATHS,
  generateClientId,
  hasDesktopSecureStorage,
  loadPrivateKeyPem,
  normalizeApiBaseUrl,
  readWebSessionLastApiBase,
  saveStoredConnectionCredentials,
  useConnectionStore,
  useLibraryStore,
  writeWebSessionLastApiBase,
} from '@veyon/shared';
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { formatApiError } from '../utils/api-errors.js';
import {
  buildAuthenticateRequest,
  type CredentialFormFields,
} from '../utils/build-authenticate-request.js';

function normalizePemInput(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\n+$/g, '')
    .trim();
}

function methodLabel(m: AuthMethodInfo): string {
  if (m.name) return m.name;
  switch (m.uid) {
    case AuthMethodUid.AuthKeys:
      return 'Chaves';
    case AuthMethodUid.AuthLDAP:
      return 'LDAP';
    case AuthMethodUid.AuthLogon:
      return 'Início de sessão';
    case AuthMethodUid.AuthSimple:
      return 'Palavra-passe simples';
    default:
      return m.uid;
  }
}

const CUSTOM_URL_VALUE = '__custom__' as const;

export function ConnectionSetupPage(): ReactElement {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const profiles = useConnectionStore((s) => s.profiles);
  const upsertProfile = useConnectionStore((s) => s.upsertProfile);
  const getProfile = useConnectionStore((s) => s.getProfile);
  const setHostRuntime = useConnectionStore((s) => s.setHostRuntime);

  const apiServers = useLibraryStore((s) => s.apiServers);
  const privateKeyEntries = useLibraryStore((s) => s.privateKeyEntries);

  const requestedProfileId =
    searchParams.get('profileId') ?? (location.state as { profileId?: string } | null)?.profileId ?? '';

  const [reuseProfileId, setReuseProfileId] = useState<string | null>(null);
  const [apiUrlSelection, setApiUrlSelection] = useState<string>(CUSTOM_URL_VALUE);

  const [baseUrl, setBaseUrl] = useState('');
  const [targetHost, setTargetHost] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [methods, setMethods] = useState<AuthMethodInfo[]>([]);
  const [selectedMethod, setSelectedMethod] = useState('');
  const [creds, setCreds] = useState<CredentialFormFields>({});
  const [genericCredsJson, setGenericCredsJson] = useState('{}');
  const [authKeysSource, setAuthKeysSource] = useState<'manual' | 'library'>('manual');
  const [selectedKeyEntryId, setSelectedKeyEntryId] = useState('');
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rememberCredentialsInVault, setRememberCredentialsInVault] = useState(false);

  useEffect(() => {
    if (!hasDesktopSecureStorage()) {
      const last = readWebSessionLastApiBase();
      if (last) setBaseUrl(last);
    }
  }, []);

  useEffect(() => {
    if (!requestedProfileId) return;
    const p = getProfile(requestedProfileId);
    if (!p) return;
    setReuseProfileId(p.id);
    setBaseUrl(p.baseUrl);
    setTargetHost(p.targetHost);
    setDisplayName(p.displayName);
    if (p.apiServerId && useLibraryStore.getState().getApiServer(p.apiServerId)) {
      setApiUrlSelection(p.apiServerId);
    } else {
      setApiUrlSelection(CUSTOM_URL_VALUE);
    }
  }, [getProfile, profiles, requestedProfileId]);

  useEffect(() => {
    if (selectedMethod !== AuthMethodUid.AuthKeys) return;
    if (authKeysSource !== 'library' || !selectedKeyEntryId) return;
    const entry = useLibraryStore.getState().getPrivateKeyEntry(selectedKeyEntryId);
    if (!entry) return;
    setCreds((c) => ({ ...c, keyname: entry.veyonKeyName }));
    if (hasDesktopSecureStorage()) {
      void loadPrivateKeyPem(selectedKeyEntryId).then((pem) => {
        if (pem?.trim()) {
          setCreds((c) => ({ ...c, keyname: entry.veyonKeyName, keydata: normalizePemInput(pem) }));
        }
      });
    }
  }, [authKeysSource, selectedKeyEntryId, selectedMethod]);

  const canFetchMethods = useMemo(
    () => normalizeApiBaseUrl(baseUrl).length > 0 && targetHost.trim().length > 0,
    [baseUrl, targetHost],
  );

  const onApiUrlDropdownChange = useCallback(
    (value: string) => {
      setApiUrlSelection(value);
      if (value === CUSTOM_URL_VALUE) return;
      const s = useLibraryStore.getState().getApiServer(value);
      if (s) setBaseUrl(s.baseUrl);
    },
    [setBaseUrl],
  );

  const fetchMethods = useCallback(async () => {
    if (!canFetchMethods) return;
    setError(null);
    setLoadingMethods(true);
    try {
      const client = createVeyonClient({ baseURL: normalizeApiBaseUrl(baseUrl) });
      const res = await client.authentication.getAuthMethods(targetHost.trim());
      setMethods(res.methods);
      const first = res.methods[0]?.uid ?? '';
      setSelectedMethod(first);
      setCreds({});
      setGenericCredsJson('{}');
      setAuthKeysSource('manual');
      setSelectedKeyEntryId('');
    } catch (e) {
      setError(formatApiError(e));
      setMethods([]);
      setSelectedMethod('');
    } finally {
      setLoadingMethods(false);
    }
  }, [baseUrl, targetHost, canFetchMethods]);

  const connect = useCallback(async () => {
    if (!selectedMethod) {
      setError('Selecione um método de autenticação.');
      return;
    }
    if (
      selectedMethod === AuthMethodUid.AuthKeys &&
      !hasDesktopSecureStorage() &&
      authKeysSource === 'library' &&
      selectedKeyEntryId
    ) {
      /* library keyname only — PEM still required manually on web */
      if (!normalizePemInput(creds.keydata ?? '')) {
        setError('Cole o PEM completo. No browser as chaves não são guardadas.');
        return;
      }
    }
    setError(null);
    setConnecting(true);
    try {
      const normalized = normalizeApiBaseUrl(baseUrl);
      const host = targetHost.trim();
      const client = createVeyonClient({ baseURL: normalized });
      let body: AuthenticateRequest;
      if (
        selectedMethod === AuthMethodUid.AuthKeys ||
        selectedMethod === AuthMethodUid.AuthLDAP ||
        selectedMethod === AuthMethodUid.AuthLogon ||
        selectedMethod === AuthMethodUid.AuthSimple
      ) {
        body = buildAuthenticateRequest(selectedMethod, creds);
      } else {
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(genericCredsJson) as Record<string, unknown>;
        } catch {
          setError('Credenciais JSON inválidas.');
          setConnecting(false);
          return;
        }
        body = { method: selectedMethod, credentials: parsed };
      }
      const auth = await client.authentication.authenticate(host, body);

      const profileId = reuseProfileId ?? generateClientId();
      const apiServerId =
        apiUrlSelection !== CUSTOM_URL_VALUE ? apiUrlSelection : undefined;
      const lastPrivateKeyEntryId =
        selectedMethod === AuthMethodUid.AuthKeys && authKeysSource === 'library' && selectedKeyEntryId
          ? selectedKeyEntryId
          : undefined;

      const profile = {
        id: profileId,
        displayName: displayName.trim() || host,
        baseUrl: normalized,
        targetHost: host,
        updatedAt: Date.now(),
        ...(apiServerId ? { apiServerId } : {}),
        lastAuthMethodUid: body.method,
        ...(lastPrivateKeyEntryId ? { lastPrivateKeyEntryId } : {}),
      };
      await upsertProfile(profile);
      setHostRuntime(profileId, {
        status: 'ready',
        connectionUid: auth.connectionUid,
        validUntil: auth.validUntil,
        errorMessage: undefined,
      });
      if (rememberCredentialsInVault && hasDesktopSecureStorage()) {
        await saveStoredConnectionCredentials(profileId, {
          method: body.method,
          credentials: body.credentials as Record<string, unknown>,
        });
      }
      navigate(APP_ROUTE_PATHS.dashboard);
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setConnecting(false);
    }
  }, [
    apiUrlSelection,
    authKeysSource,
    baseUrl,
    creds,
    displayName,
    genericCredsJson,
    navigate,
    rememberCredentialsInVault,
    reuseProfileId,
    selectedKeyEntryId,
    selectedMethod,
    setHostRuntime,
    targetHost,
    upsertProfile,
  ]);

  const credentialFields = useMemo(() => {
    const uid = selectedMethod;
    if (uid === AuthMethodUid.AuthKeys) {
      return (
        <Stack spacing={2}>
          {!hasDesktopSecureStorage() ? (
            <Alert severity="warning">
              No browser o PEM não é guardado — cole a chave completa em cada ligação ou use o cliente desktop.
            </Alert>
          ) : null}
          <FormControl fullWidth size="small">
            <InputLabel id="auth-keys-source-label">Origem da chave</InputLabel>
            <Select
              labelId="auth-keys-source-label"
              label="Origem da chave"
              value={authKeysSource}
              onChange={(e) => {
                const v = e.target.value as 'manual' | 'library';
                setAuthKeysSource(v);
                setSelectedKeyEntryId('');
                setCreds({});
              }}
            >
              <MenuItem value="manual">Manual (colar PEM)</MenuItem>
              <MenuItem value="library" disabled={privateKeyEntries.length === 0}>
                Biblioteca de chaves
              </MenuItem>
            </Select>
          </FormControl>
          {authKeysSource === 'library' ? (
            <FormControl fullWidth size="small">
              <InputLabel id="auth-keys-entry-label">Entrada</InputLabel>
              <Select
                labelId="auth-keys-entry-label"
                label="Entrada"
                value={selectedKeyEntryId}
                onChange={(e) => setSelectedKeyEntryId(String(e.target.value))}
              >
                {privateKeyEntries.map((e) => (
                  <MenuItem key={e.id} value={e.id}>
                    {e.displayName} ({e.veyonKeyName})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : null}
          <Stack spacing={2} direction={{ xs: 'column', sm: 'row' }}>
            <TextField
              label="Nome da chave"
              fullWidth
              value={creds.keyname ?? ''}
              onChange={(e) => setCreds((c) => ({ ...c, keyname: e.target.value }))}
              disabled={authKeysSource === 'library' && Boolean(selectedKeyEntryId)}
            />
            <TextField
              label="Dados da chave (PEM)"
              fullWidth
              multiline
              minRows={6}
              placeholder={'-----BEGIN ...-----\n...\n-----END ...-----'}
              helperText={
                authKeysSource === 'library' && hasDesktopSecureStorage()
                  ? 'Preenchido automaticamente se existir PEM guardado para a entrada.'
                  : 'Cole aqui a chave no formato PEM completo.'
              }
              value={creds.keydata ?? ''}
              onChange={(e) =>
                setCreds((c) => ({
                  ...c,
                  keydata: normalizePemInput(e.target.value),
                }))
              }
            />
          </Stack>
        </Stack>
      );
    }
    if (uid === AuthMethodUid.AuthLDAP || uid === AuthMethodUid.AuthLogon) {
      return (
        <Stack spacing={2}>
          <TextField
            label="Utilizador"
            fullWidth
            autoComplete="username"
            value={creds.username ?? ''}
            onChange={(e) => setCreds((c) => ({ ...c, username: e.target.value }))}
          />
          <TextField
            label="Palavra-passe"
            type="password"
            fullWidth
            autoComplete="current-password"
            value={creds.password ?? ''}
            onChange={(e) => setCreds((c) => ({ ...c, password: e.target.value }))}
          />
        </Stack>
      );
    }
    if (uid === AuthMethodUid.AuthSimple) {
      return (
        <TextField
          label="Palavra-passe"
          type="password"
          fullWidth
          autoComplete="current-password"
          value={creds.password ?? ''}
          onChange={(e) => setCreds((c) => ({ ...c, password: e.target.value }))}
        />
      );
    }
    if (!uid) return null;
    return (
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Credenciais em JSON para métodos não listados no cliente (estrutura definida pelo servidor).
        </Typography>
        <TextField
          label="Credenciais (JSON)"
          multiline
          minRows={4}
          fullWidth
          value={genericCredsJson}
          onChange={(e) => setGenericCredsJson(e.target.value)}
        />
      </Stack>
    );
  }, [
    authKeysSource,
    creds.keydata,
    creds.keyname,
    creds.password,
    creds.username,
    genericCredsJson,
    privateKeyEntries,
    selectedKeyEntryId,
    selectedMethod,
  ]);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Ligação à API
      </Typography>
      <Typography color="text.secondary" paragraph>
        URL base típica: <code>http://servidor:11080/api/v1</code>. Depois de obter métodos,
        escolha um e introduza as credenciais.
      </Typography>
      {reuseProfileId ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          A religar o perfil existente — o identificador mantém-se para não duplicar entradas.
        </Alert>
      ) : null}
      {hasDesktopSecureStorage() ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Aplicação desktop: opcionalmente pode guardar credenciais no cofre do sistema (Keychain,
          Credential Manager ou armazenamento encriptado local). Os perfis continuam sem segredos em
          IndexedDB.
        </Alert>
      ) : (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Versão web: palavras-passe e chaves não são escritas em disco — apenas na memória da sessão.
          Pode memorizar a última URL base da API neste separador (sessionStorage). Para persistir
          credenciais com segurança, use o cliente Electron.
        </Alert>
      )}
      <Alert severity="info" sx={{ mb: 2 }}>
        Em desenvolvimento (Vite/Electron dev), pode usar <code>/api/v1</code> para evitar CORS.
        O proxy aponta por padrão para <code>http://127.0.0.1:11080</code> e pode ser alterado com
        <code> VEYON_PROXY_TARGET</code>.
      </Alert>

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Stack spacing={2} sx={{ maxWidth: 720 }}>
        <FormControl fullWidth>
          <InputLabel id="saved-api-label">URL base (biblioteca)</InputLabel>
          <Select
            labelId="saved-api-label"
            label="URL base (biblioteca)"
            value={apiUrlSelection}
            onChange={(e) => onApiUrlDropdownChange(String(e.target.value))}
          >
            <MenuItem value={CUSTOM_URL_VALUE}>URL personalizada</MenuItem>
            {apiServers.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.displayName} — {s.baseUrl}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          label="URL base da API"
          fullWidth
          required
          placeholder="http://localhost:11080/api/v1"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          disabled={apiUrlSelection !== CUSTOM_URL_VALUE}
          onBlur={() => {
            if (!hasDesktopSecureStorage() && baseUrl.trim()) {
              writeWebSessionLastApiBase(baseUrl);
            }
          }}
        />
        <Stack direction="row" spacing={1}>
          <Button variant="text" size="small" onClick={() => setBaseUrl('/api/v1')}>
            Usar proxy local (sem CORS)
          </Button>
        </Stack>
        <TextField
          label="Host alvo"
          fullWidth
          required
          placeholder="nome ou IP do PC Veyon"
          value={targetHost}
          onChange={(e) => setTargetHost(e.target.value)}
        />
        <TextField
          label="Nome apresentado (opcional)"
          fullWidth
          placeholder="Laboratório 12"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Button variant="outlined" disabled={!canFetchMethods || loadingMethods} onClick={fetchMethods}>
            {loadingMethods ? 'A obter…' : 'Obter métodos'}
          </Button>
        </Stack>

        {methods.length > 0 ? (
          <>
            <FormControl fullWidth>
              <InputLabel id="auth-method-label">Método</InputLabel>
              <Select
                labelId="auth-method-label"
                label="Método"
                value={selectedMethod}
                onChange={(e) => {
                  setSelectedMethod(String(e.target.value));
                  setCreds({});
                  setGenericCredsJson('{}');
                  setAuthKeysSource('manual');
                  setSelectedKeyEntryId('');
                }}
              >
                {methods.map((m) => (
                  <MenuItem key={m.uid} value={m.uid}>
                    {methodLabel(m)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {credentialFields}

            {hasDesktopSecureStorage() ? (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={rememberCredentialsInVault}
                    onChange={(e) => setRememberCredentialsInVault(e.target.checked)}
                  />
                }
                label="Guardar credenciais no cofre do sistema (recomendado apenas em equipamento confiável)"
              />
            ) : null}

            <Button variant="contained" disabled={connecting || !selectedMethod} onClick={connect}>
              {connecting ? 'A ligar…' : reuseProfileId ? 'Religar e guardar perfil' : 'Ligar e guardar perfil'}
            </Button>
          </>
        ) : null}
      </Stack>
    </Box>
  );
}
