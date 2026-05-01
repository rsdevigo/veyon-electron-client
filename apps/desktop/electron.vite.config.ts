import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  main: {},
  preload: {
    build: {
      rollupOptions: {
        output: {
          format: 'cjs',
          entryFileNames: '[name].js',
        },
      },
    },
  },
  renderer: {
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
    plugins: [react()],
  },
});
