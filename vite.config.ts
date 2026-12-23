/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const { BASE_PATH, GITHUB_REPOSITORY, GITHUB_SHA } = process.env;

export default defineConfig({
  // GitHub Pages serves the app below /<repo>/; the workflow passes that in.
  base: BASE_PATH ?? '/',
  // GitHub Actions sets the two GITHUB_ variables. See src/build.ts.
  define: {
    __BUILD_COMMIT__: JSON.stringify(GITHUB_SHA?.slice(0, 7) ?? 'lokal'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __GUIDE_URL__: JSON.stringify(
      GITHUB_REPOSITORY ? `https://github.com/${GITHUB_REPOSITORY}/blob/main/docs/kurzbefehle.md` : '',
    ),
  },
  plugins: [
    react(),
    VitePWA({
      // A new version waits until someone taps the button on the start page, so that an update
      // never reloads the page while someone is typing. src/platform/serviceWorker.ts registers it.
      registerType: 'prompt',
      injectRegister: false,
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
        globPatterns: ['**/*.{js,css,html,png,svg,wasm,woff2,txt}'],
        // The barcode decoder (WASM) is larger than the 2 MiB default.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
});
