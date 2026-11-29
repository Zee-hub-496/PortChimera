import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // The guest demo runs the core engines in the browser. Point straight at the source, so the
    // build works even when the host installs only this folder's packages (Vercel builds with
    // apps/web as its root and may not link the workspace package). Only "@portchimera/core"
    // itself is aliased; type imports from "@portchimera/core/v2" are removed at build time.
    alias: [
      {
        find: /^@portchimera\/core$/,
        replacement: fileURLToPath(new URL('../../packages/core/src/index.js', import.meta.url)),
      },
    ],
  },
  server: {
    port: 5173,
    // In development, forward /api calls to the Express server so the browser sees one origin.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
