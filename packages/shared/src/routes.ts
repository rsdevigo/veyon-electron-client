/**
 * Internal app paths shared by desktop, web, and @veyon/ui.
 */
export const APP_ROUTE_PATHS = {
  dashboard: '/',
  connection: '/connection',
  monitoring: '/monitoring',
  remoteControl: '/remote-control',
  actions: '/actions',
  settings: '/settings',
  settingsApiServers: '/settings/api-servers',
  settingsPrivateKeys: '/settings/private-keys',
} as const;

export type AppRoutePath = (typeof APP_ROUTE_PATHS)[keyof typeof APP_ROUTE_PATHS];
