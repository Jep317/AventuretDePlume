import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Build en un seul fichier HTML autonome : ouvrable directement (file://),
// hébergeable sur n'importe quel service statique (GitHub Pages…), et hors ligne.
export default defineConfig({
  base: './',
  resolve: { dedupe: ['three'] },
  plugins: [react(), viteSingleFile()],
  // Date de construction, affichée dans les réglages du micro : pour savoir quelle version on essaie.
  define: {
    __BUILD__: JSON.stringify(new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })),
  },
  build: { assetsInlineLimit: 100_000_000 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as never)
