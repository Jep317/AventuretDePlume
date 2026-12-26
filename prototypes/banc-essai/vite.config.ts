import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Une page par piste, chacune dans un seul fichier : `vite build --mode piste-3d`.
export default defineConfig(({ mode }) => {
  const piste = mode.startsWith('piste-') ? mode : 'piste-3d'
  return {
    plugins: [viteSingleFile()],
    resolve: { dedupe: ['three'] },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 4000,
      outDir: `dist/${piste}`,
      rollupOptions: { input: `${piste}.html` },
    },
  }
})
