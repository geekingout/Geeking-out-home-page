import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    ssr: 'worker/index.js',
    target: 'es2022',
    outDir: 'dist/server',
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: 'index.js' } },
  },
});
