import BlockIcon from '@mui/icons-material/Block';
import LockIcon from '@mui/icons-material/Lock';
import RefreshIcon from '@mui/icons-material/Refresh';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { APP_ROUTE_PATHS } from '@veyon/shared';
import type { HostApiCache, HostRuntimeSession, PersistedHostProfile } from '@veyon/shared';
import type { ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';

import { FramebufferImage } from './FramebufferImage.js';

export type HostProfileCardProps = {
  profile: PersistedHostProfile;
  runtime?: HostRuntimeSession;
  cache?: HostApiCache;
  thumbSrc?: string;
  selected: boolean;
  reconnectSelected: boolean;
  reconnectSelectable: boolean;
  reconnectTooltip?: string;
  busyId: string | null;
  onToggleSelected: (checked: boolean) => void;
  onToggleReconnectSelected: (checked: boolean) => void;
  onRefreshCard: () => void;
  onRefreshThumbnail: () => void;
  onDisconnect: () => void;
  onReconnect: () => void;
  onRemoveProfile: () => void;
  formatUptime: (seconds: number) => string;
};

export function HostProfileCard({
  profile,
  runtime,
  cache,
  thumbSrc,
  selected,
  reconnectSelected,
  reconnectSelectable,
  reconnectTooltip,
  busyId,
  onToggleSelected,
  onToggleReconnectSelected,
  onRefreshCard,
  onRefreshThumbnail,
  onDisconnect,
  onReconnect,
  onRemoveProfile,
  formatUptime,
}: HostProfileCardProps): ReactElement {
  const ready = runtime?.status === 'ready';
  const user = cache?.user;
  const session = cache?.session;
  const featuresCount = cache?.features?.length;

  return (
    <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Stack direction="row" spacing={1} alignItems="flex-start">
          <Checkbox checked={selected} onChange={(e) => onToggleSelected(e.target.checked)} disabled={!ready} />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="h6" noWrap>
              {profile.displayName}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {profile.targetHost} · {profile.baseUrl}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
              <Chip size="small" label={ready ? 'Ligado' : 'Sem sessão'} color={ready ? 'success' : 'default'} />
              {cache?.screenLockActive ? <Chip size="small" icon={<LockIcon />} label="Ecrã bloqueado" /> : null}
              {cache?.inputLockActive ? (
                <Chip size="small" icon={<BlockIcon />} label="Periféricos bloqueados" />
              ) : null}
              {typeof featuresCount === 'number' ? (
                <Chip size="small" label={`${String(featuresCount)} features`} />
              ) : null}
            </Stack>
            <Typography variant="body2" sx={{ mt: 1 }}>
              Utilizador: {user ? `${user.fullName} (${user.login})` : '—'}
            </Typography>
            <Typography variant="body2">
              Sessão: {session?.sessionHostName ?? '—'} · uptime{' '}
              {session ? formatUptime(session.sessionUptime) : '—'}
            </Typography>
            <Box sx={{ mt: 1 }}>
              <FramebufferImage src={thumbSrc} alt={`Miniatura ${profile.displayName}`} />
            </Box>
          </Box>
        </Stack>
        {!ready ? (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1, ml: 4 }}>
            {reconnectSelectable ? (
              <Checkbox
                checked={reconnectSelected}
                onChange={(e) => onToggleReconnectSelected(e.target.checked)}
              />
            ) : (
              <Tooltip title={reconnectTooltip ?? 'Indisponível'}>
                <span>
                  <Checkbox checked={reconnectSelected} disabled />
                </span>
              </Tooltip>
            )}
            <Typography variant="caption" color="text.secondary">
              Selecionar para religação em lote
            </Typography>
          </Stack>
        ) : null}
      </CardContent>
      <CardActions sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1 }}>
        <Button size="small" variant="outlined" disabled={ready} onClick={onReconnect}>
          Religar
        </Button>
        <Tooltip title="Atualizar dados">
          <span>
            <IconButton
              disabled={!ready || busyId === profile.id}
              onClick={onRefreshCard}
              aria-label="Atualizar dados"
            >
              <RefreshIcon />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Atualizar miniatura">
          <span>
            <IconButton disabled={!ready} onClick={onRefreshThumbnail} aria-label="Atualizar miniatura">
              <Typography variant="caption" sx={{ px: 0.5 }}>
                FB
              </Typography>
            </IconButton>
          </span>
        </Tooltip>
        <Button
          size="small"
          disabled={!ready}
          component={RouterLink}
          to={`${APP_ROUTE_PATHS.monitoring}?focus=${encodeURIComponent(profile.id)}`}
        >
          Monitorizar
        </Button>
        <Button size="small" disabled={!ready} onClick={onDisconnect}>
          Terminar sessão
        </Button>
        <Button size="small" color="error" onClick={onRemoveProfile}>
          Remover perfil
        </Button>
      </CardActions>
    </Card>
  );
}
