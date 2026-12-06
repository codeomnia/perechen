import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    sourcemap: false,
    cssCodeSplit: true,
    minify: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/read-excel-file')) return 'excel';
          if (id.includes('node_modules/fuse.js')) return 'fuse';
          if (id.includes('node_modules/dexie') || id.includes('dexie-cloud')) return 'dexie';
          if (id.includes('node_modules/react')) return 'react';
        },
      },
    },
  },
});
