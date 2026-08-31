import { defineConfig } from 'vite';
import reactOxc from '@vitejs/plugin-react-oxc'; 
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [reactOxc()],   

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    port: 5173,
    host: true,
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('scheduler')) {
              return 'vendor-react';
            }
            if (id.includes('recharts') || id.includes('d3') || id.includes('victory')) {
              return 'vendor-charts';
            }
            if (id.includes('react-icons')) {
              return 'vendor-icons';
            }
            return 'vendor-other';
          }
        }
      }
    },
    chunkSizeWarningLimit: 2000,
  },

  css: {
    postcss: './postcss.config.js',
  }
});