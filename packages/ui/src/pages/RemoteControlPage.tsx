import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { createVeyonClient, type FramebufferFormat } from '@veyon/api-client';
import { useConnectionStore, useUiStore } from '@veyon/shared';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router-dom';

import { FramebufferImage } from '../components/FramebufferImage.js';
import { formatApiError } from '../utils/api-errors.js';

export function RemoteControlPage(): ReactElement {
  const [params] = useSearchParams();
  const hostId = params.get('host') ?? '';
  const profiles = useConnectionStore((s) => s.profiles);
  const runtimeByHost = useConnectionStore((s) => s.runtimeByHost);
  const readyProfiles = useMemo(
    () => profiles.filter((p) => runtimeByHost[p.id]?.status === 'ready'),
    [profiles, runtimeByHost],
  );
  const profile = readyProfiles.find((p) => p.id === hostId);
  const connectionUid = profile ? runtimeByHost[profile.id]?.connectionUid : undefined;

  const [playing, setPlaying] = useState(true);
  const [pollMs, setPollMs] = useState(1000);
  const defaultFormat = useUiStore((s) => s.defaultFramebufferFormat);
  const defaultJpegQuality = useUiStore((s) => s.defaultJpegQuality);
  const defaultPngCompression = useUiStore((s) => s.defaultPngCompression);
  const [format, setFormat] = useState<FramebufferFormat>(defaultFormat);
  const [quality, setQuality] = useState(defaultJpegQuality);
  const [compression, setCompression] = useState(defaultPngCompression);
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [src, setSrc] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [framesInSecond, setFramesInSecond] = useState(0);
  const secondStartRef = useRef(Date.now());
  const srcRef = useRef<string | undefined>(undefined);
  srcRef.current = src;

  const refreshFrame = useCallback(async () => {
    if (!profile || !connectionUid) return;
    try {
      const buffer = await createVeyonClient({ baseURL: profile.baseUrl })
        .withConnection(connectionUid)
        .getFramebuffer({
          format,
          quality: format === 'jpeg' ? quality : undefined,
          compression: format === 'png' ? compression : undefined,
          width,
          height,
        });
      const blob = new Blob([buffer], { type: format === 'jpeg' ? 'image/jpeg' : 'image/png' });
      const next = URL.createObjectURL(blob);
      setSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return next;
      });
      setError(null);

      const now = Date.now();
      if (now - secondStartRef.current >= 1000) {
        setFps(framesInSecond + 1);
        setFramesInSecond(0);
        secondStartRef.current = now;
      } else {
        setFramesInSecond((prev) => prev + 1);
      }
    } catch (err) {
      setError(formatApiError(err));
    }
  }, [compression, connectionUid, format, framesInSecond, height, profile, quality, width]);

  useEffect(() => {
    void refreshFrame();
  }, [refreshFrame]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      void refreshFrame();
    }, pollMs);
    return () => clearInterval(timer);
  }, [playing, pollMs, refreshFrame]);

  useEffect(() => {
    return () => {
      if (srcRef.current) URL.revokeObjectURL(srcRef.current);
    };
  }, []);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Controlo remoto
      </Typography>
      <Typography color="text.secondary" paragraph>
        Visualização ao vivo via framebuffer — <strong>somente leitura</strong> na WebAPI documentada (sem controlo
        de teclado/rato por HTTP).
      </Typography>

      {!profile ? (
        <Alert severity="info">Abra esta página a partir da monitorização para focar um host com sessão ativa.</Alert>
      ) : (
        <>
          <Stack spacing={2} sx={{ mb: 2 }}>
            <Typography variant="body2">
              Host focado: <strong>{profile.displayName}</strong> ({profile.targetHost}) · FPS estimado: {fps}
            </Typography>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <Button variant={playing ? 'outlined' : 'contained'} onClick={() => setPlaying((v) => !v)}>
                {playing ? 'Pausar' : 'Retomar'}
              </Button>
              <Button variant="outlined" onClick={() => void refreshFrame()}>
                Atualizar agora
              </Button>
            </Stack>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel id="remote-format-label">Formato</InputLabel>
                <Select
                  labelId="remote-format-label"
                  label="Formato"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as FramebufferFormat)}
                >
                  <MenuItem value="jpeg">JPEG</MenuItem>
                  <MenuItem value="png">PNG</MenuItem>
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel id="remote-poll-label">Polling</InputLabel>
                <Select
                  labelId="remote-poll-label"
                  label="Polling"
                  value={pollMs}
                  onChange={(e) => setPollMs(Number(e.target.value))}
                >
                  <MenuItem value={500}>500 ms</MenuItem>
                  <MenuItem value={1000}>1 s</MenuItem>
                  <MenuItem value={2000}>2 s</MenuItem>
                  <MenuItem value={5000}>5 s</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <Typography variant="body2">Dimensão: {width} x {height}</Typography>
            <Slider value={width} min={640} max={1920} step={32} onChange={(_, v) => setWidth(v as number)} />
            <Slider value={height} min={360} max={1080} step={18} onChange={(_, v) => setHeight(v as number)} />
            {format === 'jpeg' ? (
              <>
                <Typography variant="body2">Qualidade JPEG: {quality}</Typography>
                <Slider value={quality} min={1} max={100} onChange={(_, v) => setQuality(v as number)} />
              </>
            ) : (
              <>
                <Typography variant="body2">Compressão PNG: {compression}</Typography>
                <Slider value={compression} min={1} max={9} onChange={(_, v) => setCompression(v as number)} />
              </>
            )}
          </Stack>
          {error ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          ) : null}
          <Box sx={{ aspectRatio: '16 / 9', bgcolor: 'common.black', borderRadius: 1, overflow: 'hidden' }}>
            <FramebufferImage src={src} alt={`Framebuffer ${profile.displayName}`} />
          </Box>
        </>
      )}
    </Box>
  );
}
