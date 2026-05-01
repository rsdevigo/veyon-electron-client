import type { ReactElement, ReactNode } from 'react';
import { useMemo } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { useUiStore } from '@veyon/shared';

import { createVeyonTheme, type VeyonThemeMode } from './createVeyonTheme.js';

export type VeyonThemeProviderProps = {
  children: ReactNode;
  /** When set, overrides the theme from {@link useUiStore}. */
  mode?: VeyonThemeMode;
};

export function VeyonThemeProvider({
  children,
  mode: modeOverride,
}: VeyonThemeProviderProps): ReactElement {
  const storeMode = useUiStore((s) => s.themeMode);
  const effectiveMode = modeOverride ?? storeMode;
  const theme = useMemo(() => createVeyonTheme(effectiveMode), [effectiveMode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
