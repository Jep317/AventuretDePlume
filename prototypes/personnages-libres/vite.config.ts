import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Le prototype tient dans un seul fichier, pour être regardé dans un aperçu privé.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
})
