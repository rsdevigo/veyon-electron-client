import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
  deletePrivateKeyPem,
  generateClientId,
  hasDesktopSecureStorage,
  savePrivateKeyPem,
  useLibraryStore,
  type PrivateKeyEntry,
} from '@veyon/shared';
import { useState, type ChangeEvent, type ReactElement } from 'react';
import { Link as RouterLink } from 'react-router-dom';

function normalizePemInput(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\n+$/g, '')
    .trim();
}

export function PrivateKeysPage(): ReactElement {
  const privateKeyEntries = useLibraryStore((s) => s.privateKeyEntries);
  const upsertPrivateKeyEntry = useLibraryStore((s) => s.upsertPrivateKeyEntry);
  const removePrivateKeyEntry = useLibraryStore((s) => s.removePrivateKeyEntry);

  const [displayName, setDisplayName] = useState('');
  const [veyonKeyName, setVeyonKeyName] = useState('');
  const [pemLocal, setPemLocal] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = (): void => {
    setDisplayName('');
    setVeyonKeyName('');
    setPemLocal('');
    setEditingId(null);
  };

  const onSubmit = async (): Promise<void> => {
    const name = displayName.trim();
    const keyName = veyonKeyName.trim();
    if (!name || !keyName) return;
    const now = Date.now();
    const id = editingId ?? generateClientId();
    const row: PrivateKeyEntry = {
      id,
      displayName: name,
      veyonKeyName: keyName,
      updatedAt: now,
    };
    await upsertPrivateKeyEntry(row);
    if (hasDesktopSecureStorage() && pemLocal.trim()) {
      await savePrivateKeyPem(id, normalizePemInput(pemLocal));
    }
    resetForm();
  };

  const onDelete = async (entry: PrivateKeyEntry): Promise<void> => {
    await deletePrivateKeyPem(entry.id);
    await removePrivateKeyEntry(entry.id);
  };

  const onPemFile = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    void file.text().then((t) => {
      setPemLocal(normalizePemInput(t));
      e.target.value = '';
    });
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Chaves privadas (metadados)
      </Typography>
      <Typography color="text.secondary" paragraph>
        Guarda o nome Veyon e um nome local. Na ligação com AuthKeys pode escolher uma entrada da biblioteca.
      </Typography>
      {!hasDesktopSecureStorage() ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          No browser o PEM não é guardado. Cole o ficheiro PEM em cada ligação ou use o cliente desktop para
          armazenar a chave com segurança.
        </Alert>
      ) : (
        <Alert severity="info" sx={{ mb: 2 }}>
          Desktop: pode opcionalmente guardar o PEM encriptado no cofre do sistema por entrada da biblioteca.
        </Alert>
      )}
      <Button component={RouterLink} to={APP_ROUTE_PATHS.settings} sx={{ mb: 2 }}>
        ← Definições
      </Button>

      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          {editingId ? 'Editar entrada' : 'Nova entrada'}
        </Typography>
        <Stack spacing={2} sx={{ maxWidth: 560 }}>
          <TextField
            label="Nome local"
            fullWidth
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <TextField
            label="Nome da chave Veyon"
            fullWidth
            required
            value={veyonKeyName}
            onChange={(e) => setVeyonKeyName(e.target.value)}
            helperText="Corresponde ao keyname na API."
          />
          {hasDesktopSecureStorage() ? (
            <>
              <TextField
                label="PEM (opcional, só desktop)"
                fullWidth
                multiline
                minRows={4}
                placeholder={'-----BEGIN ...-----\n...\n-----END ...-----'}
                value={pemLocal}
                onChange={(e) => setPemLocal(normalizePemInput(e.target.value))}
              />
              <Button variant="outlined" component="label">
                Carregar ficheiro .pem
                <input type="file" accept=".pem,.key,text/*" hidden onChange={onPemFile} />
              </Button>
            </>
          ) : (
            <TextField
              label="Pré-visualização PEM (não guardado)"
              fullWidth
              multiline
              minRows={3}
              value={pemLocal}
              onChange={(e) => setPemLocal(normalizePemInput(e.target.value))}
              helperText="Apenas para colar e confirmar formato; não é persistido na web."
            />
          )}
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={() => void onSubmit()} disabled={!displayName.trim() || !veyonKeyName.trim()}>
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
            <TableCell>Nome local</TableCell>
            <TableCell>Nome Veyon</TableCell>
            <TableCell align="right">Ações</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {privateKeyEntries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3}>
                <Typography color="text.secondary">Sem entradas.</Typography>
              </TableCell>
            </TableRow>
          ) : (
            privateKeyEntries.map((e) => (
              <TableRow key={e.id}>
                <TableCell>{e.displayName}</TableCell>
                <TableCell>{e.veyonKeyName}</TableCell>
                <TableCell align="right">
                  <IconButton
                    aria-label="Editar"
                    onClick={() => {
                      setEditingId(e.id);
                      setDisplayName(e.displayName);
                      setVeyonKeyName(e.veyonKeyName);
                      setPemLocal('');
                    }}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                  <IconButton aria-label="Eliminar" onClick={() => void onDelete(e)}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Box>
  );
}
