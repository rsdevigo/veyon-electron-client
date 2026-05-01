import type { VeyonDesktopAPI } from './api-types.js';

declare global {
  interface Window {
    veyonDesktop: VeyonDesktopAPI;
  }
}

export {};
