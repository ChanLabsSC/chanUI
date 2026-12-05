import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  root: 'site',
  // Relative paths: the site works from any sub-folder (GitHub Pages, Forgejo Pages).
  base: './',
  plugins: [svelte()],
  build: {
    outDir: '../dist-site',
    emptyOutDir: true,
    rollupOptions: { input: { main: 'site/index.html', gallery: 'site/gallery/index.html' } },
  },
  test: {
    root: '.',
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
  },
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
});
