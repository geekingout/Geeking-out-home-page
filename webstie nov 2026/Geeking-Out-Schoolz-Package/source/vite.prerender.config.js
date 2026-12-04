import { defineConfig } from 'vite';

// This Node-only content bundle must not rebuild the Worker or copy public assets.
export default defineConfig({
  build: {
    ssr: 'src/entry-server.js',
    outDir: '.render',
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: 'entry-server.js' } },
  },
});
