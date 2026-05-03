import path from 'node:path';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const host = process.env.TAURI_DEV_HOST ?? true;

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5174,
    strictPort: true,
    host,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
    proxy: {
      '/api/v1': {
        target: process.env.VEYON_PROXY_TARGET ?? 'http://127.0.0.1:11080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  resolve: {
    alias: {
      '@veyon/ui': path.resolve(root, '../../packages/ui/src'),
      '@veyon/shared': path.resolve(root, '../../packages/shared/src'),
    },
  },
  build: {
    target: process.env.TAURI_ENV_PLATFORM === 'android' ? 'chrome100' : undefined,
  },
  clearScreen: false,
  envPrefix: ['VITE_', 'TAURI_'],
});
