import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  root: 'gallery',
  plugins: [svelte()],
  build: { outDir: '../dist-gallery', emptyOutDir: true },
  test: {
    root: '.',
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
  },
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
});
