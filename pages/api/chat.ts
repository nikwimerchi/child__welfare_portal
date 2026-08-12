import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
    plugins: [react()],

    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },

    server: {
        port: 5173,
        host: true,
        proxy: {
            '/api': {
                target: 'http://localhost:3000', // Your backend server
                changeOrigin: true,
            },
        },
    },

    build: {
        outDir: 'dist',
        sourcemap: true,
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules')) {
                        if (id.includes('react') || id.includes('react-dom')) {
                            return 'vendor-react';
                        }
                        if (id.includes('openai') || id.includes('@supabase')) {
                            return 'vendor-ai';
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