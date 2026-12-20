import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Une seule page, dans un seul fichier : le modèle et son image y sont rangés.
// PAGE=poste npx vite build : la page d'un tableau (poste.html), dans dist-poste/.
const page = process.env.PAGE
export default defineConfig({
  plugins: [viteSingleFile()],
  resolve: { dedupe: ['three'] },
  assetsInclude: ['**/*.glb'],
  build: {
    target: 'es2022', chunkSizeWarningLimit: 8000, assetsInlineLimit: 100_000_000,
    ...(page ? { outDir: `dist-${page}`, rollupOptions: { input: `${page}.html` } } : {}),
  },
})
