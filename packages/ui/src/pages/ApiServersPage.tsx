import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  APP_ROUTE_PATHS,
  generateClientId,
  normalizeApiBaseUrl,
  useConnectionStore,
  useLibraryStore,
  type PersistedApiServer,
} from '@veyon/shared';
import { useMemo, useState, type ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';

export function ApiServersPage(): ReactElement {
  const apiServers = useLibraryStore((s) => s.apiServers);
  const upsertApiServer = useLibraryStore((s) => s.upsertApiServer);
  const removeApiServer = useLibraryStore((s) => s.removeApiServer);
  const profiles = useConnectionStore((s) => s.profiles);

  const [displayName, setDisplayName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PersistedApiServer | null>(null);

  const referencingCount = useMemo(() => {
    if (!deleteTarget) return 0;
    return profiles.filter((p) => p.apiServerId === deleteTarget.id).length;
  }, [deleteTarget, profiles]);

  const resetForm = (): void => {
    setDisplayName('');
    setBaseUrl('');
    setEditingId(null);
  };

  const onSubmit = (): void => {
    const name = displayName.trim();
    const url = normalizeApiBaseUrl(baseUrl);
    if (!name || !url) return;
    const now = Date.now();
    const row: PersistedApiServer = editingId
      ? {
          id: editingId,
          displayName: name,
          baseUrl: url,
          updatedAt: now,
        }
      : {
          id: generateClientId(),
          displayName: name,
          baseUrl: url,
          updatedAt: now,
        };
    void upsertApiServer(row);
    resetForm();
  };

  const confirmDelete = (): void => {
    if (!deleteTarget) return;
    void removeApiServer(deleteTarget.id).then(() => setDeleteTarget(null));
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Servidores API
      </Typography>
      <Typography color="text.secondary" paragraph>
        Guarde URLs base da API para reutilizar na ligação. Os perfis podem referenciar estas entradas.
      </Typography>
      <Button component={RouterLink} to={APP_ROUTE_PATHS.settings} sx={{ mb: 2 }}>
        ← Definições
      </Button>

      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          {editingId ? 'Editar servidor' : 'Novo servidor'}
        </Typography>
        <Stack spacing={2} sx={{ maxWidth: 560 }}>
          <TextField
            label="Nome"
            fullWidth
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <TextField
            label="URL base da API"
            fullWidth
            required
            placeholder="http://servidor:11080/api/v1"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
          />
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={onSubmit} disabled={!displayName.trim() || !baseUrl.trim()}>
              Guardar
            </Button>
            {editingId ? (
              <Button variant="text" onClick={resetForm}>
                Cancelar edição
              </Button>
            ) : null}
          </Stack>
        </Stack>
      </Paper>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Nome</TableCell>
            <TableCell>URL base</TableCell>
            <TableCell align="right">Ações</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {apiServers.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3}>
                <Typography color="text.secondary">Sem servidores guardados.</Typography>
              </TableCell>
            </TableRow>
          ) : (
            apiServers.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.displayName}</TableCell>
                <TableCell>
                  <Typography variant="body2" noWrap title={s.baseUrl}>
                    {s.baseUrl}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <IconButton
                    aria-label="Editar"
                    onClick={() => {
                      setEditingId(s.id);
                      setDisplayName(s.displayName);
                      setBaseUrl(s.baseUrl);
                    }}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                  <IconButton aria-label="Eliminar" onClick={() => setDeleteTarget(s)}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Eliminar servidor?</DialogTitle>
        <DialogContent>
          {referencingCount > 0 ? (
            <Alert severity="warning" sx={{ mb: 1 }}>
              {referencingCount} perfil(is) referenciam este servidor. Os perfis mantêm o URL gravado; apenas a
              biblioteca perde a entrada.
            </Alert>
          ) : null}
          <Typography variant="body2">{deleteTarget?.displayName}</Typography>
          <Typography variant="caption" color="text.secondary">
            {deleteTarget?.baseUrl}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
