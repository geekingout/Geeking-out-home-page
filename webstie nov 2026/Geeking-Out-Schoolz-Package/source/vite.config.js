import { defineConfig } from 'vite';

// Portable frontend build: no Sites or Cloudflare plugin is required.
export default defineConfig({
  server: { proxy: { '/api': { target: 'http://127.0.0.1:3000', changeOrigin: false } } },
  build: {
    outDir: 'dist/client',
    rollupOptions: {
      input: { main: 'index.html', studio: 'studio/index.html', store: 'store/index.html', accessible: 'accessible/index.html' },
      output: { manualChunks(id) { if (id.includes('node_modules/three/')) return 'three'; } },
    },
  },
});
