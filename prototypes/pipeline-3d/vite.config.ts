import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import sharp from 'sharp'
import { alleger } from './outils/alleger'

// Les modèles qui entrent dans la page y entrent allégés (quantifiés + Meshopt, outils/alleger.ts), et leurs
// images de l'atelier en WebP sans perte (mêmes pixels, 40 % plus légères) ; les contrôles, eux, lisent
// toujours les fichiers fabriqués. ALLEGER=0 : modèles et images tels quels.
// Les fichiers allégés sont gardés dans node_modules/.cache/alleger (clé : empreinte du fichier fabriqué).
function modelesAlleges(): Plugin {
  const cache = 'node_modules/.cache/alleger'
  return {
    name: 'modeles-alleges',
    enforce: 'pre',
    async load(id) {
      const glb = /\.glb\?inline$/.test(id)
      if (process.env.ALLEGER === '0' || !(glb || /\/modele\/.*\.png\?inline$/.test(id))) return
      const brut = readFileSync(id.slice(0, id.indexOf('?')))
      const cle = `${cache}/${createHash('sha1').update(brut).digest('hex')}.${glb ? 'glb' : 'webp'}`
      let fin: Uint8Array
      if (existsSync(cle)) fin = readFileSync(cle)
      else {
        fin = glb ? await alleger(new Uint8Array(brut)) : await sharp(brut).webp({ lossless: true, effort: 6 }).toBuffer()
        mkdirSync(cache, { recursive: true })
        writeFileSync(cle, fin)
      }
      const type = glb ? 'model/gltf-binary' : 'image/webp'
      return `export default "data:${type};base64,${Buffer.from(fin).toString('base64')}"`
    },
  }
}

// Une seule page, dans un seul fichier : le modèle et son image y sont rangés.
// PAGE=poste npx vite build : la page d'un tableau (poste.html), dans dist-poste/.
const page = process.env.PAGE
export default defineConfig({
  plugins: [modelesAlleges(), viteSingleFile()],
  resolve: { dedupe: ['three'] },
  assetsInclude: ['**/*.glb'],
  build: {
    target: 'es2022', chunkSizeWarningLimit: 8000, assetsInlineLimit: 100_000_000,
    ...(page ? { outDir: `dist-${page}`, rollupOptions: { input: `${page}.html` } } : {}),
  },
})
