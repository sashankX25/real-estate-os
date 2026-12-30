import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// @ts-expect-error -- plain ESM dev middleware module (no @types/node needed)
import { createAdminAuthMiddleware } from './scripts/vite-admin-auth.mjs';

function netlifyAdminAuthDevPlugin(): Plugin {
  return {
    name: 'meraki-netlify-admin-auth-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(createAdminAuthMiddleware());
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), netlifyAdminAuthDevPlugin()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
    strictPort: false,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion', 'gsap'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
