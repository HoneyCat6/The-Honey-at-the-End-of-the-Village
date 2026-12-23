import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build works under any GitHub Pages project address.
  base: './',
  build: {
    // Three.js alone passes Vite's 500 kB warning. The real limit is PRD 9.4.
    chunkSizeWarningLimit: 1200,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
