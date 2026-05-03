import './veyon-native-bridge';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';

import { AppRoutes, VeyonThemeProvider } from '@veyon/ui';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Missing #root');
}

createRoot(rootEl).render(
  <StrictMode>
    <VeyonThemeProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </VeyonThemeProvider>
  </StrictMode>,
);
