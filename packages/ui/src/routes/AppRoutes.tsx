import type { ReactElement } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { APP_ROUTE_PATHS } from '@veyon/shared';

import { StoreHydration } from '../bootstrap/StoreHydration.js';
import { AppShell } from '../layout/AppShell.js';
import { ActionsPage } from '../pages/ActionsPage.js';
import { ApiServersPage } from '../pages/ApiServersPage.js';
import { ConnectionSetupPage } from '../pages/ConnectionSetupPage.js';
import { DashboardPage } from '../pages/DashboardPage.js';
import { MonitoringPage } from '../pages/MonitoringPage.js';
import { PrivateKeysPage } from '../pages/PrivateKeysPage.js';
import { RemoteControlPage } from '../pages/RemoteControlPage.js';
import { SettingsPage } from '../pages/SettingsPage.js';

/**
 * Shared route tree for web and desktop renderers.
 * Wrap with `BrowserRouter` (or `HashRouter`) at the app entry.
 */
export function AppRoutes(): ReactElement {
  return (
    <StoreHydration>
      <Routes>
        <Route path={APP_ROUTE_PATHS.dashboard} element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="connection" element={<ConnectionSetupPage />} />
          <Route path="monitoring" element={<MonitoringPage />} />
          <Route path="remote-control" element={<RemoteControlPage />} />
          <Route path="actions" element={<ActionsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="settings/api-servers" element={<ApiServersPage />} />
          <Route path="settings/private-keys" element={<PrivateKeysPage />} />
        </Route>
        <Route path="*" element={<Navigate to={APP_ROUTE_PATHS.dashboard} replace />} />
      </Routes>
    </StoreHydration>
  );
}
