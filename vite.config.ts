import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Build en un seul fichier HTML autonome : ouvrable directement (file://),
// hébergeable sur n'importe quel service statique (GitHub Pages…), et hors ligne.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: { assetsInlineLimit: 100_000_000 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as never)
