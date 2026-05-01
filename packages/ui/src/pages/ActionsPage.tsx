import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { createVeyonClient, FeatureUid } from '@veyon/api-client';
import { useConnectionStore } from '@veyon/shared';
import { useCallback, useMemo, useState, type ReactElement } from 'react';

import { formatApiError } from '../utils/api-errors.js';

type ActionTab = 'start-app' | 'website' | 'user-login' | 'message' | 'power' | 'demo';
type PowerAction = 'reboot' | 'powerdown' | 'logoff';

export function ActionsPage(): ReactElement {
  const profiles = useConnectionStore((s) => s.profiles);
  const runtimeByHost = useConnectionStore((s) => s.runtimeByHost);
  const [tab, setTab] = useState<ActionTab>('start-app');
  const [selectedHostIds, setSelectedHostIds] = useState<string[]>([]);
  const [okMessage, setOkMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [appsText, setAppsText] = useState('');
  const [urlsText, setUrlsText] = useState('');
  const [msgText, setMsgText] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [powerAction, setPowerAction] = useState<PowerAction>('reboot');
  const [demoToken, setDemoToken] = useState('');
  const [demoHost, setDemoHost] = useState('');
  const [demoMode, setDemoMode] = useState<'server' | 'client-full' | 'client-window'>('server');
  const [dangerOpen, setDangerOpen] = useState(false);

  const readyProfiles = useMemo(
    () => profiles.filter((p) => runtimeByHost[p.id]?.status === 'ready'),
    [profiles, runtimeByHost],
  );

  const toggleHost = useCallback((id: string, checked: boolean) => {
    setSelectedHostIds((prev) => {
      if (checked) return prev.includes(id) ? prev : [...prev, id];
      return prev.filter((x) => x !== id);
    });
  }, []);

  const selectAllReady = useCallback(() => {
    setSelectedHostIds(readyProfiles.map((p) => p.id));
  }, [readyProfiles]);

  const clearHosts = useCallback(() => setSelectedHostIds([]), []);

  const selectedProfiles = useMemo(
    () => readyProfiles.filter((p) => selectedHostIds.includes(p.id)),
    [readyProfiles, selectedHostIds],
  );

  const runFeatureOnMany = async (
    featureUid: string,
    body: { active: boolean; arguments?: Record<string, unknown> },
  ): Promise<void> => {
    if (selectedProfiles.length === 0) {
      setErrorMessage('Selecione pelo menos um host com sessão ativa.');
      return;
    }
    setBusy(true);
    setOkMessage(null);
    setErrorMessage(null);
    const failures: string[] = [];
    for (const profile of selectedProfiles) {
      const uid = runtimeByHost[profile.id]?.connectionUid;
      if (!uid) {
        failures.push(`${profile.displayName}: sem sessão`);
        continue;
      }
      try {
        await createVeyonClient({ baseURL: profile.baseUrl }).withConnection(uid).setFeatureState(featureUid, body);
      } catch (err) {
        failures.push(`${profile.displayName}: ${formatApiError(err)}`);
      }
    }
    if (failures.length === 0) {
      setOkMessage(`Ação enviada a ${String(selectedProfiles.length)} host(s).`);
    } else if (failures.length === selectedProfiles.length) {
      setErrorMessage(failures.join('\n'));
    } else {
      setOkMessage(`Concluído com avisos (${String(failures.length)} falhas).`);
      setErrorMessage(failures.join('\n'));
    }
    setBusy(false);
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Ações / Features
      </Typography>
      <Typography color="text.secondary" paragraph>
        Envie ações para um ou mais hosts ligados. A API expõe controlo por UUID em{' '}
        <code>PUT /feature/{'{uuid}'}</code>.
      </Typography>

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Hosts alvo ({String(selectedHostIds.length)} selecionados)
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 1 }}>
          <Button size="small" variant="outlined" onClick={selectAllReady} disabled={readyProfiles.length === 0}>
            Selecionar todos
          </Button>
          <Button size="small" variant="text" onClick={clearHosts}>
            Limpar
          </Button>
        </Stack>
        <Stack spacing={0.5}>
          {readyProfiles.length === 0 ? (
            <Typography color="text.secondary">Nenhum host ligado.</Typography>
          ) : (
            readyProfiles.map((p) => (
              <FormControlLabel
                key={p.id}
                control={
                  <Checkbox
                    checked={selectedHostIds.includes(p.id)}
                    onChange={(e) => toggleHost(p.id, e.target.checked)}
                  />
                }
                label={`${p.displayName} (${p.targetHost})`}
              />
            ))
          )}
        </Stack>
      </Paper>

      {okMessage ? (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setOkMessage(null)}>
          {okMessage}
        </Alert>
      ) : null}
      {errorMessage ? (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMessage(null)}>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
            {errorMessage}
          </Typography>
        </Alert>
      ) : null}

      <Tabs
        value={tab}
        onChange={(_, v: ActionTab) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 2 }}
      >
        <Tab value="start-app" label="StartApp" />
        <Tab value="website" label="OpenWebsite" />
        <Tab value="user-login" label="UserLogin" />
        <Tab value="message" label="Mensagem" />
        <Tab value="power" label="Energia" />
        <Tab value="demo" label="Demonstração" />
      </Tabs>

      {tab === 'start-app' ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <TextField
            label="Aplicações (uma por linha)"
            fullWidth
            multiline
            minRows={5}
            value={appsText}
            onChange={(e) => setAppsText(e.target.value)}
          />
          <Stack direction="row" sx={{ mt: 2 }}>
            <Button
              variant="contained"
              disabled={busy || !appsText.trim()}
              onClick={() =>
                void runFeatureOnMany(FeatureUid.StartApp, {
                  active: true,
                  arguments: { applications: appsText.split('\n').map((s) => s.trim()).filter(Boolean) },
                })
              }
            >
              Executar
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {tab === 'website' ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <TextField
            label="URLs (uma por linha)"
            fullWidth
            multiline
            minRows={5}
            value={urlsText}
            onChange={(e) => setUrlsText(e.target.value)}
          />
          <Stack direction="row" sx={{ mt: 2 }}>
            <Button
              variant="contained"
              disabled={busy || !urlsText.trim()}
              onClick={() =>
                void runFeatureOnMany(FeatureUid.OpenWebsite, {
                  active: true,
                  arguments: { websiteUrls: urlsText.split('\n').map((s) => s.trim()).filter(Boolean) },
                })
              }
            >
              Abrir websites
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {tab === 'user-login' ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={2}>
            <TextField label="Utilizador" fullWidth value={username} onChange={(e) => setUsername(e.target.value)} />
            <TextField
              label="Palavra-passe"
              type="password"
              fullWidth
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button
              variant="contained"
              disabled={busy || !username.trim() || !password}
              onClick={() =>
                void runFeatureOnMany(FeatureUid.UserLogin, {
                  active: true,
                  arguments: { username: username.trim(), password },
                })
              }
            >
              Enviar login
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {tab === 'message' ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <TextField
            label="Mensagem"
            fullWidth
            multiline
            minRows={4}
            value={msgText}
            onChange={(e) => setMsgText(e.target.value)}
          />
          <Stack direction="row" sx={{ mt: 2 }}>
            <Button
              variant="contained"
              disabled={busy || !msgText.trim()}
              onClick={() =>
                void runFeatureOnMany(FeatureUid.TextMessage, {
                  active: true,
                  arguments: { text: msgText.trim() },
                })
              }
            >
              Enviar mensagem
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {tab === 'power' ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={2}>
            <FormControl fullWidth>
              <InputLabel id="power-action-label">Ação de energia</InputLabel>
              <Select
                labelId="power-action-label"
                label="Ação de energia"
                value={powerAction}
                onChange={(e) => setPowerAction(e.target.value as PowerAction)}
              >
                <MenuItem value="reboot">Reboot</MenuItem>
                <MenuItem value="powerdown">PowerDown</MenuItem>
                <MenuItem value="logoff">UserLogoff</MenuItem>
              </Select>
            </FormControl>
            <Button color="error" variant="contained" disabled={busy} onClick={() => setDangerOpen(true)}>
              Executar ação perigosa
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {tab === 'demo' ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={2}>
            <FormControl fullWidth>
              <InputLabel id="demo-mode-label">Modo</InputLabel>
              <Select
                labelId="demo-mode-label"
                label="Modo"
                value={demoMode}
                onChange={(e) => setDemoMode(e.target.value as typeof demoMode)}
              >
                <MenuItem value="server">DemoServer</MenuItem>
                <MenuItem value="client-full">FullScreenDemoClient</MenuItem>
                <MenuItem value="client-window">WindowDemoClient</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Token de acesso"
              fullWidth
              value={demoToken}
              onChange={(e) => setDemoToken(e.target.value)}
              helperText="Use um token ASCII forte (>=16 chars recomendado)."
            />
            {demoMode !== 'server' ? (
              <TextField
                label="Host do Demo Server"
                fullWidth
                value={demoHost}
                onChange={(e) => setDemoHost(e.target.value)}
              />
            ) : null}
            <Button
              variant="contained"
              disabled={busy || !demoToken.trim() || (demoMode !== 'server' && !demoHost.trim())}
              onClick={() => {
                const feature =
                  demoMode === 'server'
                    ? FeatureUid.DemoServer
                    : demoMode === 'client-full'
                      ? FeatureUid.FullScreenDemoClient
                      : FeatureUid.WindowDemoClient;
                const args: Record<string, unknown> = { demoAccessToken: demoToken.trim() };
                if (demoMode !== 'server') args.demoServerHost = demoHost.trim();
                void runFeatureOnMany(feature, { active: true, arguments: args });
              }}
            >
              Iniciar modo de demonstração
            </Button>
          </Stack>
        </Paper>
      ) : null}

      <Dialog open={dangerOpen} onClose={() => setDangerOpen(false)}>
        <DialogTitle>Confirmação obrigatória</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Esta ação pode terminar sessões ou desligar/reiniciar{' '}
            {selectedProfiles.length > 0 ? `${String(selectedProfiles.length)} host(s)` : 'os hosts'} remoto(s).
            Deseja continuar?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDangerOpen(false)}>Cancelar</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              setDangerOpen(false);
              const feature =
                powerAction === 'reboot'
                  ? FeatureUid.Reboot
                  : powerAction === 'powerdown'
                    ? FeatureUid.PowerDown
                    : FeatureUid.UserLogoff;
              void runFeatureOnMany(feature, { active: true });
            }}
          >
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
