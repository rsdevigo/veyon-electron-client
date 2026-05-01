import { create } from 'zustand';

import { DEFAULT_POLL_INTERVAL_MS } from '../config.js';

export type UiThemeMode = 'light' | 'dark';
export type UiFramebufferFormat = 'jpeg' | 'png';

export interface UiStoreState {
  themeMode: UiThemeMode;
  sidebarOpen: boolean;
  locale: 'pt' | 'en';
  /** Framebuffer grid refresh interval (monitoring). */
  monitoringPollIntervalMs: number;
  defaultFramebufferFormat: UiFramebufferFormat;
  defaultJpegQuality: number;
  defaultPngCompression: number;
  maxConcurrentHosts: number;

  setThemeMode: (mode: UiThemeMode) => void;
  setSidebarOpen: (open: boolean) => void;
  setLocale: (locale: 'pt' | 'en') => void;
  setMonitoringPollIntervalMs: (ms: number) => void;
  setDefaultFramebufferFormat: (format: UiFramebufferFormat) => void;
  setDefaultJpegQuality: (quality: number) => void;
  setDefaultPngCompression: (compression: number) => void;
  setMaxConcurrentHosts: (max: number) => void;
}

export const useUiStore = create<UiStoreState>((set) => ({
  themeMode: 'light',
  sidebarOpen: true,
  locale: 'pt',
  monitoringPollIntervalMs: DEFAULT_POLL_INTERVAL_MS,
  defaultFramebufferFormat: 'jpeg',
  defaultJpegQuality: 60,
  defaultPngCompression: 4,
  maxConcurrentHosts: 8,

  setThemeMode: (themeMode) => set({ themeMode }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setLocale: (locale) => set({ locale }),
  setMonitoringPollIntervalMs: (monitoringPollIntervalMs) =>
    set({ monitoringPollIntervalMs: Math.max(500, monitoringPollIntervalMs) }),
  setDefaultFramebufferFormat: (defaultFramebufferFormat) => set({ defaultFramebufferFormat }),
  setDefaultJpegQuality: (defaultJpegQuality) =>
    set({ defaultJpegQuality: Math.min(100, Math.max(1, Math.round(defaultJpegQuality))) }),
  setDefaultPngCompression: (defaultPngCompression) =>
    set({ defaultPngCompression: Math.min(9, Math.max(1, Math.round(defaultPngCompression))) }),
  setMaxConcurrentHosts: (maxConcurrentHosts) =>
    set({ maxConcurrentHosts: Math.min(50, Math.max(1, Math.round(maxConcurrentHosts))) }),
}));
