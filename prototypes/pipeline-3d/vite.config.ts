import { COMPAGNONS } from './src/heros'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { gzipSync } from 'node:zlib'
import { defineConfig, transformWithEsbuild, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import sharp from 'sharp'
import { alleger, IMAGE_FOULE, legerDeFoule, TRIANGLES_FOULE } from './outils/alleger'

// Les modèles qui entrent dans la page y entrent allégés (quantifiés + Meshopt, outils/alleger.ts), et leurs
// images de l'atelier en WebP sans perte (mêmes pixels, 40 % plus légères ; à 90 % si elles ont du grain) ; les contrôles, eux, lisent
// toujours les fichiers fabriqués. ALLEGER=0 : modèles et images tels quels.
// Les fichiers allégés sont gardés dans node_modules/.cache/alleger (clé : empreinte du fichier fabriqué).
//
// PAGES=jouer,arrivee,tri… : plusieurs pages construites ENSEMBLE dans dist-lien/, fichiers PARTAGÉS (le lien ★,
// outils/lien.cjs). Chaque modèle et chaque image n'y est écrit qu'UNE fois, à côté des pages (assets/, nom + empreinte
// du contenu) : une page ne lit que ce qu'elle montre, et ce qu'une page a lu, le navigateur le garde pour les
// suivantes. Un .glb allégé se compresse encore de moitié en gzip, mais un hébergeur ne compresse que les textes :
// il est donc écrit déjà compressé (.glbz), et la page le décompresse en le lisant (src/rendu.ts, `octets`).
const pages = process.env.PAGES?.split(',').filter(Boolean)
function modelesAlleges(): Plugin {
  const cache = 'node_modules/.cache/alleger'
  return {
    name: 'modeles-alleges',
    enforce: 'pre',
    async load(id) {
      // Le banc de la foule (outils/foule.cjs) : les modèles de comparaison n'entrent dans la page que si on le demande.
      if (id.endsWith('/src/foule-brute.ts') && !process.env.FOULE_BRUTE) return 'export const GLB = {}, PNG = {}'
      const glb = /\.glb\?(inline|leger)$/.test(id)
      // `?leger` : un personnage de foule (src/foule.ts), moins de triangles et une image deux fois plus petite.
      const leger = id.endsWith('?leger')
      // Les images d'attente (src/attente.ts) sont déjà prêtes : un fichier chacune dans le lien partagé.
      if (pages && /\/src\/attente\/.*\.webp$/.test(id)) {
        const ref = this.emitFile({ type: 'asset', name: `attente-${basename(id)}`, source: readFileSync(id) })
        return `export default import.meta.ROLLUP_FILE_URL_${ref}`
      }
      if ((process.env.ALLEGER === '0' && !leger) || !(glb || /\/modele\/.*\.png\?(inline|leger)$/.test(id))) return
      const brut = readFileSync(id.slice(0, id.indexOf('?')))
      const cle = `${cache}/${createHash('sha1').update(brut).update(glb ? 'niveaux 3' : 'v2').update(leger ? `foule ${TRIANGLES_FOULE} ${IMAGE_FOULE}` : '').digest('hex')}.${glb ? 'glb' : 'webp'}`
      let fin: Uint8Array
      if (existsSync(cle)) fin = readFileSync(cle)
      else {
        if (glb) fin = await (leger ? legerDeFoule : alleger)(new Uint8Array(brut))
        else if (leger) fin = await sharp(brut).resize({ width: IMAGE_FOULE }).webp({ quality: 88, effort: 6 }).toBuffer()
        else {
          // Une image à aplats reste sans perte ; une image à grain (poil, tissu : base.py poil_sur, trame_sur…)
          // se compresse mal sans perte (1,5 Mo) : au-delà de 300 ko, WebP à 90 %, différence invisible à l'œil.
          fin = await sharp(brut).webp({ lossless: true, effort: 6 }).toBuffer()
          if (fin.length > 300_000) fin = await sharp(brut).webp({ quality: 90, effort: 6 }).toBuffer()
        }
        mkdirSync(cache, { recursive: true })
        writeFileSync(cle, fin)
      }
      // Un petit fichier (moins de 8 ko : la moitié des fichiers, 1 Mo en tout) reste rangé dans le programme, lui
      // aussi partagé entre les pages : une requête chacun coûterait plus que ce qu'ils pèsent.
      if (pages && (glb ? gzipSync(fin).length : fin.length) >= 8192) {
        const nom = basename(id.slice(0, id.indexOf('?'))).replace(/\.\w+$/, '')
        const ref = this.emitFile({ type: 'asset', name: `${nom}${leger ? '-leger' : ''}.${glb ? 'glbz' : 'webp'}`, source: glb ? gzipSync(fin, { level: 9 }) : fin })
        return `export default import.meta.ROLLUP_FILE_URL_${ref}`
      }
      const type = glb ? 'model/gltf-binary' : 'image/webp'
      return `export default "data:${type};base64,${Buffer.from(fin).toString('base64')}"`
    },
  }
}

// Fichiers partagés (PAGES=…) : chaque page annonce dans son en-tête les modèles et les images dont elle a besoin
// (<link rel="preload">) : le navigateur les lit TOUS EN MÊME TEMPS dès l'arrivée de la page, sans attendre que le
// programme les demande un par un (une page les demande l'un après l'autre : Tableau.monter). Et `lien.json` dit, page
// par page et dans l'ordre du jeu, quels fichiers elle lit : jouer.html s'en sert pour lire d'avance la suite
// pendant que l'enfant joue (src/jouer.ts).
/** Le modèle et l'image de Plume parmi les fichiers partagés. */
const MODELE_PLUME = /\/plume-[\w-]+\.(webp|glbz)$/
function fichiersAnnonces(): Plugin {
  const parPage: Record<string, string[]> = {}
  let sortie = ''
  return {
    name: 'fichiers-annonces',
    configResolved(c) { sortie = `${c.root}/${c.build.outDir}` },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (!ctx.chunk || !ctx.bundle) return
        const vus = new Set<string>(), programmes: string[] = [], fichiers = new Set<string>()
        const voir = (nom: string): void => {
          const c = ctx.bundle![nom]
          if (!c || c.type !== 'chunk' || vus.has(nom)) return
          // Un lieu qui ne sert que dans un cas (le ponton du courrier) se lit quand on y va : il ne retarde pas la page.
          if (nom !== ctx.chunk!.fileName && c.facadeModuleId?.includes('courrier-ponton')) return
          vus.add(nom)
          programmes.push(nom)
          for (const f of c.referencedFiles) fichiers.add(f)
          for (const i of [...c.imports, ...c.dynamicImports]) voir(i)
        }
        voir(ctx.chunk.fileName)
        parPage[ctx.filename.split('/').pop()!] = [...programmes, ...fichiers]
        // Le modèle du héros dépend de l'appareil : Plume, ou la mascotte choisie (src/heros.ts), annoncé par un petit programme.
        const plume = [...fichiers].filter((f) => MODELE_PLUME.test(f))
        const annonce = plume.length ? [{ tag: 'script', injectTo: 'head' as const, children: `(function(){var c=${JSON.stringify(COMPAGNONS)},h,s;`
          + `try{h=(/[#&]heros=(\\w+)/.exec(top.location.hash+'&'+location.hash)||[])[1]}catch(e){}`
          + `if(!h)try{s=JSON.parse(localStorage.getItem('plume.save')).companion;for(var m in c)if(c[m]===s)h=m}catch(e){}`
          + `(h&&h!=='plume'&&c[h]?['./mascottes/'+h+'.glb','./mascottes/'+h+'.webp']:${JSON.stringify(plume.map((f) => './' + f))}).forEach(function(f){`
          + `var l=document.createElement('link');l.rel='preload';l.as=/webp$/.test(f)?'image':'fetch';l.crossOrigin='anonymous';l.href=f;document.head.append(l)})})()` }] : []
        // `crossorigin` comme la demande de src/rendu.ts (`image`) : sinon l'image serait lue deux fois.
        // (Une image d'attente ne se demande que quand elle sert : elle ne retarde pas le tableau.)
        // (Au bateau des loutres, la pancarte tient la place de l'horloge : l'annoncer ferait lire un modèle pour rien.)
        return [...annonce, ...[...fichiers].filter((f) => !plume.includes(f) && !f.includes('attente-') && !(ctx.filename.endsWith('/bateau.html') && f.includes('ponton_horloge'))).map((f) => ({
          tag: 'link', injectTo: 'head' as const,
          attrs: f.endsWith('.webp') ? { rel: 'preload', as: 'image', crossorigin: '', href: `./${f}` } : { rel: 'preload', as: 'fetch', crossorigin: '', href: `./${f}` },
        }))]
      },
    },
    writeBundle() {
      writeFileSync(`${sortie}/lien.json`, JSON.stringify({ pages: pages!.map((p) => `${p}.html`).filter((p) => parPage[p]).map((p) => ({ page: p, fichiers: parPage[p] })) }))
    },
  }
}

// La pause (src/pause.ts) tient l'horloge de la page : elle doit passer AVANT tout programme, donc elle est écrite en
// clair en tête de chaque page (un programme `module` attend toujours la fin de la page), après l'annonce de l'alphabet (charset). Pas au vestiaire : rien n'y joue.
function pause(): Plugin {
  return {
    name: 'pause',
    transformIndexHtml: {
      order: 'pre',
      async handler(_html, ctx) {
        if (basename(ctx.filename) === 'vestiaire.html') return
        const { code } = await transformWithEsbuild(readFileSync('src/pause.ts', 'utf8'), 'pause.ts', { format: 'iife', minify: true, target: 'es2022', sourcemap: false })
        return [{ tag: 'script', children: code, injectTo: 'head' as const }]
      },
    },
  }
}

// L'interface commune (src/interface.ts : lettres, icônes, visage de qui parle), ajoutée à chaque page.
function interfaceCommune(): Plugin {
  return {
    name: 'interface-commune',
    transformIndexHtml: { order: 'pre', handler: () => [{ tag: 'script', attrs: { type: 'module', src: '/src/interface.ts' }, injectTo: 'head' as const }] },
  }
}

// Une seule page, dans un seul fichier : le modèle et son image y sont rangés.
// PAGE=poste npx vite build : la page d'un tableau (poste.html), dans dist-poste/.
const page = process.env.PAGE
export default defineConfig({
  plugins: [modelesAlleges(), pause(), interfaceCommune(), ...(pages ? [fichiersAnnonces()] : [viteSingleFile()])],
  resolve: { dedupe: ['three'] },
  assetsInclude: ['**/*.glb'],
  ...(pages ? { base: './' } : {}),
  build: {
    target: 'es2022', chunkSizeWarningLimit: 8000, assetsInlineLimit: 100_000_000,
    ...(pages ? { outDir: 'dist-lien', rollupOptions: { input: pages.map((p) => `${p}.html`) } }
      : page ? { outDir: `dist-${page}`, rollupOptions: { input: `${page}.html` } } : {}),
  },
})
