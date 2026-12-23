import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build works under any GitHub Pages project address.
  base: './',
  build: {
    // Three.js alone passes Vite's 500 kB warning. The real limit is PRD 9.4.
    chunkSizeWarningLimit: 1200,
  },
  plugins: [
    // Keeps a copy of the whole game on the device, so it starts with the network off (F14).
    VitePWA({
      registerType: 'autoUpdate',
      // A separate file, because the page's security policy allows no inline scripts.
      injectRegister: 'script-defer',
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,svg,png}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Madu Hujung Kampung',
        short_name: 'Madu',
        description: 'Permainan 3D santai tentang lebah kelulut dan sebuah kampung yang bangkit semula.',
        lang: 'ms',
        display: 'fullscreen',
        background_color: '#FBF3DF',
        theme_color: '#1F5F5B',
        categories: ['games'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
