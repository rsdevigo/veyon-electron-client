import path from 'node:path';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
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
});
