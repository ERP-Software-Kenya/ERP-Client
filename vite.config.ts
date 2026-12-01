import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { resolveAppName } from './scripts/app-name';

const appName = resolveAppName();

export default defineConfig({
  root: path.resolve(__dirname, 'renderer'),
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'inject-app-name-html',
      transformIndexHtml(html) {
        return html.replaceAll('%APP_NAME%', appName);
      },
    },
  ],
  define: {
    // One root APP_NAME drives all renderer chrome via getAppName()
    'import.meta.env.VITE_APP_NAME': JSON.stringify(appName),
  },
  build: {
    outDir: path.resolve(__dirname, 'dist/renderer'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Proxy all Clerk FAPI requests through the dev server so they are
      // same-origin (localhost:5173). This eliminates SameSite=Lax cookie
      // blocks that prevent cross-origin token operations in both the browser
      // and Electron dev mode. The Clerk SDK's proxyUrl option (set in
      // renderer/src/lib/clerk.ts) routes all SDK calls here automatically.
      '/api/__clerk': {
        target: 'https://clerk.mehtaassociates.me',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/__clerk/, ''),
        // Strip the domain from Set-Cookie headers so cookies are stored for
        // localhost rather than .mehtaassociates.me (which wouldn't match).
        cookieDomainRewrite: { '*': '' },
      },
    },
  },
});
