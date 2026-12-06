import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [],
      manifest: {
        name: 'Проверка номенклатуры',
        short_name: 'Проверка',
        description: 'Проверка номенклатуры дел и актов уничтожения',
        theme_color: '#315BFF',
        background_color: '#F7F8FA',
        display: 'standalone',
        start_url: '/nomenclature',
        scope: '/',
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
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
