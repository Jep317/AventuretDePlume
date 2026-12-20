import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Une seule page, dans un seul fichier : le modèle et son image y sont rangés.
export default defineConfig({
  plugins: [viteSingleFile()],
  resolve: { dedupe: ['three'] },
  assetsInclude: ['**/*.glb'],
  build: { target: 'es2022', chunkSizeWarningLimit: 8000, assetsInlineLimit: 100_000_000 },
})
