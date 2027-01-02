import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { serviceWorker } from './pwa/plugin.js';

export default defineConfig({
  plugins: [react(), serviceWorker()],
  // Allow HTTPS tunnel hostnames so a phone can install the app from `vite preview`
  preview: { allowedHosts: ['.ts.net', '.trycloudflare.com'] },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['fake-indexeddb/auto', './test/setup.ts'],
    testTimeout: 15_000,
  },
});
