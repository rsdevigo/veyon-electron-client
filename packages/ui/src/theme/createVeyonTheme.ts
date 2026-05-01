import { createTheme } from '@mui/material/styles';

export type VeyonThemeMode = 'light' | 'dark';

export function createVeyonTheme(mode: VeyonThemeMode = 'light') {
  return createTheme({
    palette: {
      mode,
      primary: { main: '#1565c0' },
      secondary: { main: '#00838f' },
      background:
        mode === 'light'
          ? { default: '#f5f7fa', paper: '#ffffff' }
          : { default: '#0f1419', paper: '#1a2332' },
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: '"Roboto", "Helvetica Neue", Helvetica, Arial, sans-serif',
    },
    components: {
      MuiDrawer: {
        styleOverrides: {
          paper: ({ theme }) =>
            theme.palette.mode === 'light'
              ? { borderRight: `1px solid ${theme.palette.divider}` }
              : {},
        },
      },
    },
  });
}
