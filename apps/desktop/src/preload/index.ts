import { contextBridge, ipcRenderer } from 'electron';
import type { VeyonDesktopAPI } from './api-types.js';

const api: VeyonDesktopAPI = {
  ping: () => ipcRenderer.invoke('ping'),
  getSecret: (key: string) => ipcRenderer.invoke('secureStorage:read', { key }),
  setSecret: (key: string, value: string) => ipcRenderer.invoke('secureStorage:write', { key, value }),
  deleteSecret: (key: string) => ipcRenderer.invoke('secureStorage:remove', { key }),
  clearCredentialSecrets: () => ipcRenderer.invoke('secureStorage:clearCredentials'),
};

contextBridge.exposeInMainWorld('veyonDesktop', api);
