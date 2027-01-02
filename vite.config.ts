import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// The app has an address of its own. Override when hosting it in a folder.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'Game Scorecards',
        short_name: 'Scorecards',
        description: 'Unofficial scorekeeper for Akropolis, Take 5, Hot Streak, Gaudí, 12 Rivers and any other game. Works offline.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#1d1528',
        theme_color: '#1d1528',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/*-{latin,latin-ext,greek}-*.woff2'],
        navigateFallback: `${base}index.html`,
        // Signing in leaves the app, so these pages must come from the server.
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  // `npx wrangler dev` runs the sign-in server here. See docs/sign-in.md.
  server: { proxy: { '/api': 'http://localhost:8787' } },
  preview: { proxy: {} },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'jsdom' },
})
