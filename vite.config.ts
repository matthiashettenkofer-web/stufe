/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages serves the app below /<repo>/; the workflow passes that in.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Plain registration script: an update never reloads the page while someone is typing.
      injectRegister: 'script-defer',
      manifest: {
        name: 'Stufe',
        short_name: 'Stufe',
        description: 'Essen, Gewicht, Fasten und Training an einem Ort.',
        lang: 'de',
        display: 'standalone',
        background_color: '#f6f6f4',
        theme_color: '#f6f6f4',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,wasm,woff2}'],
        // The barcode decoder (WASM) is larger than the 2 MiB default.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
});
