import BlockIcon from '@mui/icons-material/Block';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LockIcon from '@mui/icons-material/Lock';
import MessageIcon from '@mui/icons-material/Message';
import Alert from '@mui/material/Alert';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { createVeyonClient, FeatureUid } from '@veyon/api-client';
import { APP_ROUTE_PATHS, removeStoredCredentialForProfile, useConnectionStore } from '@veyon/shared';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';

import { HostProfileCard } from '../components/HostProfileCard.js';
import { refreshHostSnapshot } from '../services/refresh-host-snapshot.js';
import { tryReconnectProfile } from '../services/reconnect-profile.js';
import { tryReconnectProfilesBatch } from '../services/reconnect-profiles-batch.js';
import { formatApiError } from '../utils/api-errors.js';
import { groupProfilesByApiBase } from '../utils/group-profiles-by-api-base.js';

function formatUptime(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${String(h)}h ${String(m)}m ${String(s)}s`;
}

async function disconnectHost(hostId: string): Promise<void> {
  const store = useConnectionStore.getState();
  const profile = store.getProfile(hostId);
  const uid = store.getConnectionUid(hostId);
  if (profile && uid) {
    try {
      await createVeyonClient({ baseURL: profile.baseUrl }).authentication.closeConnection(uid);
    } catch {
      /* session may already be gone */
    }
  }
  store.resetHostRuntime(hostId);
}

export function DashboardPage(): ReactElement {
  const navigate = useNavigate();
  const profiles = useConnectionStore((s) => s.profiles);
  const runtimeByHost = useConnectionStore((s) => s.runtimeByHost);
  const cacheByHost = useConnectionStore((s) => s.cacheByHost);
  const removeProfile = useConnectionStore((s) => s.removeProfile);
  const setHostRuntime = useConnectionStore((s) => s.setHostRuntime);
  const getProfile = useConnectionStore((s) => s.getProfile);

  const groups = useMemo(() => groupProfilesByApiBase(profiles), [profiles]);

  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [selectedForReconnect, setSelectedForReconnect] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);

  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});
  const thumbsRef = useRef(thumbUrls);
  thumbsRef.current = thumbUrls;

  useEffect(() => {
    return () => {
      Object.values(thumbsRef.current).forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const selectedReadyIds = useMemo(() => {
    return Object.entries(selected)
      .filter(([id, on]) => on && runtimeByHost[id]?.status === 'ready')
      .map(([id]) => id);
  }, [runtimeByHost, selected]);

  const toggleSelect = useCallback((id: string, checked: boolean) => {
    setSelected((s) => ({ ...s, [id]: checked }));
  }, []);

  const toggleReconnectSelect = useCallback((id: string, checked: boolean) => {
    setSelectedForReconnect((s) => ({ ...s, [id]: checked }));
  }, []);

  const selectAllReady = useCallback(() => {
    const next: Record<string, boolean> = { ...selected };
    for (const p of profiles) {
      if (runtimeByHost[p.id]?.status === 'ready') next[p.id] = true;
    }
    setSelected(next);
  }, [profiles, runtimeByHost, selected]);

  const clearSelection = useCallback(() => setSelected({}), []);

  const onRefreshCard = useCallback(async (hostId: string) => {
    setBusyId(hostId);
    setError(null);
    try {
      await refreshHostSnapshot(hostId);
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setBusyId(null);
    }
  }, []);

  const onRefreshThumbnail = useCallback(async (hostId: string) => {
    const store = useConnectionStore.getState();
    const profile = store.getProfile(hostId);
    const uid = store.getConnectionUid(hostId);
    if (!profile || !uid) return;
    try {
      const ab = await createVeyonClient({ baseURL: profile.baseUrl })
        .withConnection(uid)
        .getFramebuffer({ format: 'jpeg', quality: 55, width: 320, height: 180 });
      const blob = new Blob([ab], { type: 'image/jpeg' });
      const url = URL.createObjectURL(blob);
      setThumbUrls((prev) => {
        const old = prev[hostId];
        if (old) URL.revokeObjectURL(old);
        return { ...prev, [hostId]: url };
      });
    } catch (e) {
      setError(formatApiError(e));
    }
  }, []);

  const onReconnectOne = useCallback(
    async (profileId: string) => {
      const profile = getProfile(profileId);
      if (!profile) return;
      setError(null);
      setBusyId(profileId);
      try {
        const res = await tryReconnectProfile(profile);
        if (res.ok) {
          setHostRuntime(profileId, {
            status: 'ready',
            connectionUid: res.auth.connectionUid,
            validUntil: res.auth.validUntil,
            errorMessage: undefined,
          });
          setBanner('Sessão restaurada.');
        } else if (
          res.reason === 'needs_pem' ||
          res.reason === 'needs_password' ||
          res.reason === 'needs_method_fetch'
        ) {
          navigate(`${APP_ROUTE_PATHS.connection}?profileId=${encodeURIComponent(profileId)}`);
        } else {
          setError(res.message ?? 'Falha ao religar.');
        }
      } finally {
        setBusyId(null);
      }
    },
    [getProfile, navigate, setHostRuntime],
  );

  const selectDisconnectedInGroup = useCallback(
    (groupProfileIds: string[]) => {
      setSelectedForReconnect((prev) => {
        const next = { ...prev };
        for (const id of groupProfileIds) {
          const p = getProfile(id);
          const disconnected = runtimeByHost[id]?.status !== 'ready';
          if (p && disconnected && p.lastAuthMethodUid) next[id] = true;
        }
        return next;
      });
    },
    [getProfile, runtimeByHost],
  );

  const clearReconnectInGroup = useCallback((groupProfileIds: string[]) => {
    setSelectedForReconnect((prev) => {
      const next = { ...prev };
      for (const id of groupProfileIds) delete next[id];
      return next;
    });
  }, []);

  const runBatchReconnectForGroup = useCallback(
    async (groupProfileIds: string[]) => {
      const ids = groupProfileIds.filter((id) => selectedForReconnect[id]);
      if (ids.length === 0) return;
      setBatchBusy(true);
      setError(null);
      setBanner(null);
      try {
        const result = await tryReconnectProfilesBatch(ids);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        const ok = result.succeeded.length;
        const bad = result.failed.length;
        setBanner(
          bad === 0
            ? `Religação em lote: ${String(ok)} OK.`
            : `Religação em lote: ${String(ok)} OK, ${String(bad)} falharam. Veja detalhes abaixo.`,
        );
        if (result.failed.length) {
          const lines = result.failed
            .map((f) => `${f.profileId}: ${f.reason}${f.message ? ` — ${f.message}` : ''}`)
            .join('\n');
          setError(lines);
        }
      } finally {
        setBatchBusy(false);
      }
    },
    [selectedForReconnect],
  );

  const [lockDialogOpen, setLockDialogOpen] = useState(false);
  const [lockActive, setLockActive] = useState(true);

  const applyScreenLockBulk = useCallback(async () => {
    setError(null);
    setBanner(null);
    try {
      for (const id of selectedReadyIds) {
        const profile = useConnectionStore.getState().getProfile(id);
        const uid = useConnectionStore.getState().getConnectionUid(id);
        if (!profile || !uid) continue;
        const conn = createVeyonClient({ baseURL: profile.baseUrl }).withConnection(uid);
        await conn.setFeatureState(FeatureUid.ScreenLock, { active: lockActive });
      }
      setBanner(
        lockActive
          ? 'Pedido de bloqueio de ecrã enviado aos hosts selecionados.'
          : 'Pedido de desbloqueio de ecrã enviado aos hosts selecionados.',
      );
      await Promise.all(selectedReadyIds.map((id) => refreshHostSnapshot(id)));
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setLockDialogOpen(false);
    }
  }, [lockActive, selectedReadyIds]);

  const [inputLockDialogOpen, setInputLockDialogOpen] = useState(false);
  const [inputLockActive, setInputLockActive] = useState(true);

  const applyInputLockBulk = useCallback(async () => {
    setError(null);
    setBanner(null);
    try {
      for (const id of selectedReadyIds) {
        const profile = useConnectionStore.getState().getProfile(id);
        const uid = useConnectionStore.getState().getConnectionUid(id);
        if (!profile || !uid) continue;
        const conn = createVeyonClient({ baseURL: profile.baseUrl }).withConnection(uid);
        await conn.setFeatureState(FeatureUid.InputDevicesLock, { active: inputLockActive });
      }
      setBanner('Pedido de bloqueio de periféricos enviado.');
      await Promise.all(selectedReadyIds.map((id) => refreshHostSnapshot(id)));
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setInputLockDialogOpen(false);
    }
  }, [inputLockActive, selectedReadyIds]);

  const [messageOpen, setMessageOpen] = useState(false);
  const [messageText, setMessageText] = useState('');

  const sendMessageBulk = useCallback(async () => {
    const text = messageText.trim();
    if (!text) return;
    setError(null);
    setBanner(null);
    try {
      for (const id of selectedReadyIds) {
        const profile = useConnectionStore.getState().getProfile(id);
        const uid = useConnectionStore.getState().getConnectionUid(id);
        if (!profile || !uid) continue;
        const conn = createVeyonClient({ baseURL: profile.baseUrl }).withConnection(uid);
        await conn.setFeatureState(FeatureUid.TextMessage, {
          active: true,
          arguments: { text },
        });
      }
      setBanner('Mensagem enviada aos hosts selecionados.');
      setMessageOpen(false);
      setMessageText('');
    } catch (e) {
      setError(formatApiError(e));
    }
  }, [messageText, selectedReadyIds]);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Dashboard
      </Typography>
      <Typography color="text.secondary" paragraph>
        Perfis agrupados por URL da API. A sessão API vive em memória até recarregar a página ou terminar
        ligação.
      </Typography>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2 }} alignItems="flex-start">
        <Button component={RouterLink} to={APP_ROUTE_PATHS.connection} variant="contained">
          Nova ligação
        </Button>
        <Button size="small" onClick={selectAllReady} disabled={profiles.length === 0}>
          Selecionar ligados
        </Button>
        <Button size="small" onClick={clearSelection}>
          Limpar seleção
        </Button>
      </Stack>

      {banner ? (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setBanner(null)}>
          {banner}
        </Alert>
      ) : null}
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
            {error}
          </Typography>
        </Alert>
      ) : null}

      {selectedReadyIds.length > 0 ? (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<LockIcon />}
            onClick={() => {
              setLockActive(true);
              setLockDialogOpen(true);
            }}
          >
            Bloquear ecrã
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<LockIcon />}
            onClick={() => {
              setLockActive(false);
              setLockDialogOpen(true);
            }}
          >
            Desbloquear ecrã
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<BlockIcon />}
            onClick={() => {
              setInputLockActive(true);
              setInputLockDialogOpen(true);
            }}
          >
            Bloquear teclado/rato
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<MessageIcon />}
            onClick={() => setMessageOpen(true)}
          >
            Mensagem
          </Button>
        </Stack>
      ) : null}

      <Dialog open={lockDialogOpen} onClose={() => setLockDialogOpen(false)}>
        <DialogTitle>{lockActive ? 'Bloquear ecrã' : 'Desbloquear ecrã'}</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Aplicar a {selectedReadyIds.length} host(s) selecionados com sessão ativa?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLockDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={() => void applyScreenLockBulk()}>
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={inputLockDialogOpen} onClose={() => setInputLockDialogOpen(false)}>
        <DialogTitle>Bloqueio de periféricos</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Ativar bloqueio de teclado/rato nos hosts selecionados?
          </Typography>
          <FormControlLabel
            control={
              <Checkbox checked={inputLockActive} onChange={(e) => setInputLockActive(e.target.checked)} />
            }
            label="Bloqueio ativo"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInputLockDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={() => void applyInputLockBulk()}>
            Aplicar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={messageOpen} onClose={() => setMessageOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Mensagem de texto</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Texto"
            fullWidth
            multiline
            minRows={3}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMessageOpen(false)}>Cancelar</Button>
          <Button variant="contained" disabled={!messageText.trim()} onClick={() => void sendMessageBulk()}>
            Enviar
          </Button>
        </DialogActions>
      </Dialog>

      {profiles.length === 0 ? (
        <Typography color="text.secondary">
          Sem perfis. Comece em <RouterLink to={APP_ROUTE_PATHS.connection}>Ligação</RouterLink>.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {groups.map((g) => {
            const groupIds = g.profiles.map((p) => p.id);
            const batchSelectedCount = groupIds.filter((id) => selectedForReconnect[id]).length;
            return (
              <Accordion key={g.normalizedBaseUrl} defaultExpanded disableGutters>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Typography fontWeight={600}>{g.normalizedBaseUrl}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {g.profiles.length} perfil(is)
                    </Typography>
                  </Stack>
                </AccordionSummary>
                <AccordionDetails>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 2 }} flexWrap="wrap">
                    <Button size="small" variant="outlined" onClick={() => selectDisconnectedInGroup(groupIds)}>
                      Selecionar todos desligados (com método)
                    </Button>
                    <Button size="small" variant="text" onClick={() => clearReconnectInGroup(groupIds)}>
                      Limpar grupo
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      disabled={batchSelectedCount === 0 || batchBusy}
                      onClick={() => void runBatchReconnectForGroup(groupIds)}
                    >
                      Religar seleccionados ({String(batchSelectedCount)})
                    </Button>
                  </Stack>
                  <Grid container spacing={2}>
                    {g.profiles.map((p) => {
                      const rt = runtimeByHost[p.id];
                      const cache = cacheByHost[p.id];
                      const ready = rt?.status === 'ready';
                      const reconnectSelectable = Boolean(p.lastAuthMethodUid) && !ready;
                      const reconnectTooltip = !p.lastAuthMethodUid
                        ? 'Ligue uma vez para gravar o método de autenticação.'
                        : '';

                      return (
                        <Grid key={p.id} size={{ xs: 12, md: 6, lg: 4 }}>
                          <HostProfileCard
                            profile={p}
                            runtime={rt}
                            cache={cache}
                            thumbSrc={thumbUrls[p.id]}
                            selected={Boolean(selected[p.id])}
                            reconnectSelected={Boolean(selectedForReconnect[p.id])}
                            reconnectSelectable={reconnectSelectable}
                            reconnectTooltip={reconnectTooltip}
                            busyId={busyId}
                            onToggleSelected={(checked) => toggleSelect(p.id, checked)}
                            onToggleReconnectSelected={(checked) => toggleReconnectSelect(p.id, checked)}
                            onRefreshCard={() => void onRefreshCard(p.id)}
                            onRefreshThumbnail={() => void onRefreshThumbnail(p.id)}
                            onDisconnect={() => void disconnectHost(p.id)}
                            onReconnect={() => void onReconnectOne(p.id)}
                            onRemoveProfile={() => {
                              void (async () => {
                                await disconnectHost(p.id);
                                await removeStoredCredentialForProfile(p.id);
                                await removeProfile(p.id);
                              })();
                            }}
                            formatUptime={formatUptime}
                          />
                        </Grid>
                      );
                    })}
                  </Grid>
                </AccordionDetails>
              </Accordion>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
