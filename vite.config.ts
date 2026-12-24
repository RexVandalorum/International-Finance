/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` keeps asset paths relative, so the same build works when
// served from a web host, GitHub Pages, or bundled into the mobile and
// desktop app shells later.
//
// Pictures are files beside the game, fetched when shown. `--mode single`
// packs every asset into the bundle instead, for the one-file offline copy
// (see docs/game-pictures.md and `npm run build:single`).
export default defineConfig(({ mode }) => ({
  base: './',
  build: mode === 'single' ? { assetsInlineLimit: () => true } : {},
  plugins: [react()],
  test: {
    include: ['src/**/*.test.ts'],
    // The full map takes a while to settle a month, and some tests play out years of it.
    testTimeout: 30_000,
    // Lets each worker answer the main process between tests (see the file).
    setupFiles: ['./src/testSetup.ts'],
  },
}));
