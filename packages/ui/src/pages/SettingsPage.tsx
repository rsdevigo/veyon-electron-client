import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import {
  APP_ROUTE_PATHS,
  clearAllDesktopCredentialSecrets,
  hasDesktopSecureStorage,
  persistHostProfiles,
  useConnectionStore,
  useSessionTimersStore,
  useUiStore,
  type PersistedHostProfile,
} from '@veyon/shared';
import { useRef, useState, type ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';

function sanitizeImportedProfiles(raw: unknown): PersistedHostProfile[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item !== 'object' || item === null) return null;
      const o = item as Record<string, unknown>;
      if (
        typeof o.id !== 'string' ||
        typeof o.displayName !== 'string' ||
        typeof o.baseUrl !== 'string' ||
        typeof o.targetHost !== 'string'
      ) {
        return null;
      }
      const profile: PersistedHostProfile = {
        id: o.id,
        displayName: o.displayName,
        baseUrl: o.baseUrl,
        targetHost: o.targetHost,
        updatedAt: typeof o.updatedAt === 'number' ? o.updatedAt : Date.now(),
      };
      if (typeof o.apiServerId === 'string') profile.apiServerId = o.apiServerId;
      if (typeof o.lastAuthMethodUid === 'string') profile.lastAuthMethodUid = o.lastAuthMethodUid;
      if (typeof o.lastPrivateKeyEntryId === 'string') profile.lastPrivateKeyEntryId = o.lastPrivateKeyEntryId;
      return profile;
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v));
}

export function SettingsPage(): ReactElement {
  const pollMs = useUiStore((s) => s.monitoringPollIntervalMs);
  const setPollMs = useUiStore((s) => s.setMonitoringPollIntervalMs);
  const themeMode = useUiStore((s) => s.themeMode);
  const setThemeMode = useUiStore((s) => s.setThemeMode);
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const framebufferFormat = useUiStore((s) => s.defaultFramebufferFormat);
  const setFramebufferFormat = useUiStore((s) => s.setDefaultFramebufferFormat);
  const jpegQuality = useUiStore((s) => s.defaultJpegQuality);
  const setJpegQuality = useUiStore((s) => s.setDefaultJpegQuality);
  const pngCompression = useUiStore((s) => s.defaultPngCompression);
  const setPngCompression = useUiStore((s) => s.setDefaultPngCompression);
  const maxConcurrentHosts = useUiStore((s) => s.maxConcurrentHosts);
  const setMaxConcurrentHosts = useUiStore((s) => s.setMaxConcurrentHosts);

  const profiles = useConnectionStore((s) => s.profiles);
  const resetHostRuntime = useConnectionStore((s) => s.resetHostRuntime);
  const stopAllIntervals = useSessionTimersStore((s) => s.stopAllIntervals);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Definições
      </Typography>
      <Typography color="text.secondary" paragraph>
        Ajustes locais do cliente: qualidade de framebuffer, polling, tema e gestão de perfis.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <Link component={RouterLink} to={APP_ROUTE_PATHS.settingsApiServers} underline="hover">
          Biblioteca: servidores API
        </Link>
        <Link component={RouterLink} to={APP_ROUTE_PATHS.settingsPrivateKeys} underline="hover">
          Biblioteca: chaves privadas
        </Link>
      </Stack>

      {notice ? (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      ) : null}

      <Stack spacing={2}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Monitorização e framebuffer
          </Typography>
          <Stack spacing={2}>
            <Typography variant="body2">Intervalo de polling: {pollMs} ms</Typography>
            <Slider min={500} max={10000} step={500} value={pollMs} onChange={(_, v) => setPollMs(v as number)} />
            <FormControl fullWidth size="small">
              <InputLabel id="settings-fb-format-label">Formato framebuffer</InputLabel>
              <Select
                labelId="settings-fb-format-label"
                label="Formato framebuffer"
                value={framebufferFormat}
                onChange={(e) => setFramebufferFormat(e.target.value as 'jpeg' | 'png')}
              >
                <MenuItem value="jpeg">JPEG</MenuItem>
                <MenuItem value="png">PNG</MenuItem>
              </Select>
            </FormControl>
            <Typography variant="body2">Qualidade JPEG padrão: {jpegQuality}</Typography>
            <Slider
              min={1}
              max={100}
              step={1}
              value={jpegQuality}
              onChange={(_, v) => setJpegQuality(v as number)}
            />
            <Typography variant="body2">Compressão PNG padrão: {pngCompression}</Typography>
            <Slider
              min={1}
              max={9}
              step={1}
              value={pngCompression}
              onChange={(_, v) => setPngCompression(v as number)}
            />
            <Typography variant="body2">Limite de hosts simultâneos: {maxConcurrentHosts}</Typography>
            <Slider
              min={1}
              max={50}
              step={1}
              value={maxConcurrentHosts}
              onChange={(_, v) => setMaxConcurrentHosts(v as number)}
            />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Interface
          </Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <FormControl fullWidth size="small">
              <InputLabel id="settings-theme-label">Tema</InputLabel>
              <Select
                labelId="settings-theme-label"
                label="Tema"
                value={themeMode}
                onChange={(e) => setThemeMode(e.target.value as 'light' | 'dark')}
              >
                <MenuItem value="light">Claro</MenuItem>
                <MenuItem value="dark">Escuro</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel id="settings-locale-label">Idioma</InputLabel>
              <Select
                labelId="settings-locale-label"
                label="Idioma"
                value={locale}
                onChange={(e) => setLocale(e.target.value as 'pt' | 'en')}
              >
                <MenuItem value="pt">Português</MenuItem>
                <MenuItem value="en">English</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Sessões e perfis
          </Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
            <Button
              variant="outlined"
              color="warning"
              onClick={() => {
                stopAllIntervals();
                profiles.forEach((p) => resetHostRuntime(p.id));
                setNotice('Credenciais/sessões em memória foram limpas.');
              }}
            >
              Limpar credenciais guardadas (sessão)
            </Button>
            {hasDesktopSecureStorage() ? (
              <Button
                variant="outlined"
                color="warning"
                onClick={() => {
                  void clearAllDesktopCredentialSecrets().then(() => {
                    setNotice('Cofre do sistema (credenciais gravadas pelo desktop) foi limpo.');
                  });
                }}
              >
                Limpar cofre do sistema (desktop)
              </Button>
            ) : null}
            <Button
              variant="outlined"
              onClick={() => {
                const payload = JSON.stringify(profiles, null, 2);
                const blob = new Blob([payload], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'veyon-hosts.json';
                a.click();
                URL.revokeObjectURL(url);
                setNotice('Lista de hosts exportada.');
              }}
            >
              Exportar lista de hosts
            </Button>
            <Button variant="outlined" onClick={() => importRef.current?.click()}>
              Importar lista de hosts
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void file
                  .text()
                  .then((txt) => {
                    const parsed = JSON.parse(txt) as unknown;
                    const imported = sanitizeImportedProfiles(parsed);
                    if (!imported.length) throw new Error('Arquivo sem perfis válidos.');
                    return persistHostProfiles(imported).then(() => {
                      useConnectionStore.getState().hydrateProfiles(imported);
                      setNotice(`Importação concluída (${String(imported.length)} perfis).`);
                    });
                  })
                  .then(() => {
                    setError(null);
                  })
                  .catch((err: unknown) => {
                    setError(err instanceof Error ? err.message : 'Falha ao importar JSON.');
                  })
                  .finally(() => {
                    event.currentTarget.value = '';
                  });
              }}
            />
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
}
