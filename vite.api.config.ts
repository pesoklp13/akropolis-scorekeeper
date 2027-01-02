import { defineConfig } from 'vite'

// Bundles the API into the one file that soleware-infrastructure deploys. See docs/api.md.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist-api',
    target: 'es2023',
    minify: false,
    lib: { entry: 'server/index.ts', formats: ['es'], fileName: () => 'app.mjs' },
  },
})
