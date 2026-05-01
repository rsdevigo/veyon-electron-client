import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid2';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { createVeyonClient } from '@veyon/api-client';
import { APP_ROUTE_PATHS, useConnectionStore, useSessionTimersStore, useUiStore } from '@veyon/shared';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';

import { FramebufferImage } from '../components/FramebufferImage.js';
import { formatApiError } from '../utils/api-errors.js';

const POLL_OPTIONS_MS = [1000, 2000, 5000, 10_000] as const;
const GRID_POLL_KEY = 'monitoring-grid';

export function MonitoringPage(): ReactElement {
  const [searchParams] = useSearchParams();
  const focusHostId = searchParams.get('focus');

  const profiles = useConnectionStore((s) => s.profiles);
  const runtimeByHost = useConnectionStore((s) => s.runtimeByHost);

  const pollMs = useUiStore((s) => s.monitoringPollIntervalMs);
  const setPollMs = useUiStore((s) => s.setMonitoringPollIntervalMs);
  const defaultFormat = useUiStore((s) => s.defaultFramebufferFormat);
  const defaultJpegQuality = useUiStore((s) => s.defaultJpegQuality);
  const defaultPngCompression = useUiStore((s) => s.defaultPngCompression);
  const maxConcurrentHosts = useUiStore((s) => s.maxConcurrentHosts);
  const startInterval = useSessionTimersStore((s) => s.startInterval);
  const stopInterval = useSessionTimersStore((s) => s.stopInterval);

  const readyHosts = useMemo(
    () => profiles.filter((p) => runtimeByHost[p.id]?.status === 'ready'),
    [profiles, runtimeByHost],
  );

  const [urls, setUrls] = useState<Record<string, string>>({});
  const [lastError, setLastError] = useState<string | null>(null);
  const urlsRef = useRef(urls);
  urlsRef.current = urls;

  const refreshFrames = useCallback(async () => {
    if (readyHosts.length === 0) return;
    setLastError(null);
    for (const p of readyHosts.slice(0, maxConcurrentHosts)) {
      const uid = useConnectionStore.getState().getConnectionUid(p.id);
      if (!uid) continue;
      try {
        const ab = await createVeyonClient({ baseURL: p.baseUrl })
          .withConnection(uid)
          .getFramebuffer({
            format: defaultFormat,
            quality: defaultFormat === 'jpeg' ? defaultJpegQuality : undefined,
            compression: defaultFormat === 'png' ? defaultPngCompression : undefined,
            width: 960,
            height: 540,
          });
        const blob = new Blob([ab], { type: defaultFormat === 'jpeg' ? 'image/jpeg' : 'image/png' });
        const url = URL.createObjectURL(blob);
        setUrls((prev) => {
          const old = prev[p.id];
          if (old) URL.revokeObjectURL(old);
          return { ...prev, [p.id]: url };
        });
      } catch (e) {
        setLastError(formatApiError(e));
      }
    }
  }, [defaultFormat, defaultJpegQuality, defaultPngCompression, maxConcurrentHosts, readyHosts]);

  useEffect(() => {
    void refreshFrames();
  }, [refreshFrames]);

  useEffect(() => {
    startInterval(GRID_POLL_KEY, pollMs, () => {
      void refreshFrames();
    });
    return () => {
      stopInterval(GRID_POLL_KEY);
    };
  }, [pollMs, refreshFrames, startInterval, stopInterval]);

  useEffect(() => {
    return () => {
      Object.values(urlsRef.current).forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const orderedHosts = useMemo(() => {
    if (!focusHostId) return readyHosts;
    const hit = readyHosts.find((h) => h.id === focusHostId);
    if (!hit) return readyHosts;
    return [hit, ...readyHosts.filter((h) => h.id !== focusHostId)];
  }, [focusHostId, readyHosts]);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Monitorização
      </Typography>
      <Typography color="text.secondary" paragraph>
        Grelha ao vivo via framebuffer (polling). Termina automaticamente ao sair desta página.
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }} alignItems={{ sm: 'center' }}>
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel id="poll-interval-label">Intervalo de atualização</InputLabel>
          <Select
            labelId="poll-interval-label"
            label="Intervalo de atualização"
            value={pollMs}
            onChange={(e) => setPollMs(Number(e.target.value))}
          >
            {POLL_OPTIONS_MS.map((ms) => (
              <MenuItem key={ms} value={ms}>
                {ms >= 1000 ? `${String(ms / 1000)} s` : `${String(ms)} ms`}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button variant="outlined" onClick={() => void refreshFrames()}>
          Atualizar agora
        </Button>
        <Typography variant="body2" color="text.secondary">
          Hosts ligados: {readyHosts.length}
        </Typography>
      </Stack>

      {lastError ? (
        <Typography color="error" variant="body2" sx={{ mb: 2 }}>
          {lastError}
        </Typography>
      ) : null}

      {readyHosts.length === 0 ? (
        <Typography color="text.secondary">
          Nenhuma sessão ativa. Autentique um host em{' '}
          <RouterLink to={APP_ROUTE_PATHS.connection}>Ligação</RouterLink> ou volte ao dashboard.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {orderedHosts.map((p) => (
            <Grid key={p.id} size={{ xs: 12, md: 6, xl: 4 }}>
              <Box
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  overflow: 'hidden',
                  bgcolor: 'background.paper',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 1, py: 0.5 }}>
                  <Typography variant="subtitle2" noWrap sx={{ maxWidth: '70%' }}>
                    {p.displayName}
                  </Typography>
                  <Button
                    component={RouterLink}
                    to={`${APP_ROUTE_PATHS.remoteControl}?host=${encodeURIComponent(p.id)}`}
                    size="small"
                  >
                    Controlo remoto
                  </Button>
                </Stack>
                <Box sx={{ aspectRatio: '16 / 9', bgcolor: 'common.black' }}>
                  <FramebufferImage src={urls[p.id]} alt={`Framebuffer ${p.displayName}`} />
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
