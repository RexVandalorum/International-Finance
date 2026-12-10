/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` keeps asset paths relative, so the same build works when
// served from a web host, GitHub Pages, or bundled into the mobile and
// desktop app shells later.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    include: ['src/**/*.test.ts'],
    // The full map takes a while to settle a month, and some tests play out years of it.
    testTimeout: 30_000,
    // Lets each worker answer the main process between tests (see the file).
    setupFiles: ['./src/testSetup.ts'],
  },
});
