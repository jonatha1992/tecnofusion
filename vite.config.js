import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { legalHtml } from './scripts/legal-html.mjs'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), legalHtml()],
  resolve: { alias: { '@': path.resolve(path.dirname(fileURLToPath(import.meta.url)), './src') } },
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'vendor';
          if (id.includes('node_modules/framer-motion')) return 'framerMotion';
          if (id.includes('node_modules/react-icons')) return 'icons';
        },
      },
    },
  },
})
