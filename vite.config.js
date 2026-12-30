import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { legalHtml } from './scripts/legal-html.mjs'
import { getBuildVersion, version } from './scripts/build-version.mjs'

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), legalHtml()],
  define: { __TF_BUILD_VERSION__: JSON.stringify(command === 'build' ? getBuildVersion() : { version, sha: '' }) },
  resolve: { alias: { '@': path.resolve(path.dirname(fileURLToPath(import.meta.url)), './src') } },
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (/[\\/]node_modules[\\/]react-icons[\\/]/.test(id)) return 'icons';
          if (/[\\/]node_modules[\\/](?:react|react-dom)[\\/]/.test(id)) return 'vendor';
          if (id.includes('node_modules/framer-motion')) return 'framerMotion';
        },
      },
    },
  },
}))
