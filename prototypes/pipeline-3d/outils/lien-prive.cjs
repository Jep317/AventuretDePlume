// Une page d'essai en Artifact privé claude.ai, quand le lien githack ne s'ouvre pas chez Jérémie (24/12 : visites de l'enquête,
// puis danse, forêt et pont restés sur le titre). La page entière tient dans quelques fichiers : index.html (le programme) et
// decorN.js (modèles et images, 5 Mo chacun au plus), au lieu de cent à quatre cents fichiers à demander un par un.
// Les modèles y sont compressés (gzip) et décompressés dans la page (src/rendu.ts, `octets`).
// Usage : node outils/lien-prive.cjs fete-sommet 'danse&pepin&fps' 'Plume : la danse de la fête' 'Ce que montre la page.'
//   → dist-prive/<page>/ ; publier TOUS les fichiers du dossier avec publish_files, sous leur nom.
//   --mesure : un bouton « Mesurer » dit ce qui coûte sur l'appareil (outils/mesure-telephone.js).
//   Le deuxième mot est ce qu'on mettrait après # dans l'adresse (un Artifact ne garde pas #clé=valeur : la page le met elle-même).
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { gzipSync } = require('node:zlib')
const [page, adresse = '', titre = 'Plume', description = 'Un tableau en 3D des aventures de Plume.'] = process.argv.slice(2).filter((a) => a !== '--mesure'), mesure = process.argv.includes('--mesure')
const ici = path.resolve(__dirname, '..'), brut = path.join(ici, 'dist-prive', `.${page}`), vers = path.join(ici, 'dist-prive', page), MAX = 5e6
// Dans un dossier à part : dist-<page> peut être un raccourci vers apercus/prologue, que la construction viderait.
execFileSync('npx', ['vite', 'build', '--outDir', `dist-prive/.${page}`, '--emptyOutDir'], { cwd: ici, env: { ...process.env, PAGE: page, PAGES: undefined }, stdio: ['ignore', 'ignore', 'inherit'] })
fs.rmSync(vers, { recursive: true, force: true })
fs.mkdirSync(vers, { recursive: true })
let html = fs.readFileSync(path.join(brut, `${page}.html`), 'utf8')
fs.rmSync(brut, { recursive: true })

const D = [], rang = new Map()
html = html.replace(/(["'`])(data:(model\/gltf-binary|image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]{8000,}))\1/g, (_tout, _g, url, type, b64) => {
  if (!rang.has(url)) {
    rang.set(url, D.length)
    D.push(type === 'model/gltf-binary' ? `data:${type};base64,${gzipSync(Buffer.from(b64, 'base64'), { level: 9 }).toString('base64')}` : url)
  }
  return ` globalThis.D[${rang.get(url)}]`
})
const paquets = [[]]
let poids = 0
D.forEach((u, i) => {
  if (poids && poids + u.length > MAX) { paquets.push([]); poids = 0 }
  paquets[paquets.length - 1].push(`D[${i}]="${u}"`)
  poids += u.length
})
paquets.forEach((l, i) => fs.writeFileSync(path.join(vers, `decor${i}.js`), `globalThis.D??=[];${l.join(';')};globalThis.decorLu?.()`))
// Les bruits du lieu ; les voix et le vestiaire restent dehors (la page sait s'en passer).
for (const s of new Set([...html.matchAll(/sons\/[\w-]+\.mp3/g)].map((m) => m[0])))
  if (fs.existsSync(path.join(ici, 'apercus/prologue', s))) { fs.mkdirSync(path.join(vers, 'sons'), { recursive: true }); fs.copyFileSync(path.join(ici, 'apercus/prologue', s), path.join(vers, s)) }

const texte = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
// Ce qui se charge se voit : sans cela, un réseau lent ressemble à une page bloquée.
const attente = `(()=>{let n=0;const N=${paquets.length + 1},e=document.createElement('div');e.style.cssText='position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:2147483600;background:#000a;color:#fff;font:15px sans-serif;padding:6px 12px;border-radius:8px;pointer-events:none';
const dire=(t)=>{e.textContent=t};document.documentElement.append(e);dire('Chargement : 1 sur '+N);globalThis.decorLu=()=>{n++;dire(n<N-1?'Chargement : '+(n+1)+' sur '+N:'Préparation du tableau…')};
globalThis.decorRate=()=>dire('Un fichier n\\u2019a pas pu être lu. Recharge la page.');const fin=setInterval(()=>{if(globalThis.rendu?.renderer.info.render.frame>2){clearInterval(fin);e.remove()}},300)})()`
html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${texte(titre)}</title><meta name="claude:search" content="${texte(description)}">`
  + `<script>${adresse ? `if(!location.hash.includes(${JSON.stringify(adresse)}))location.hash=${JSON.stringify(adresse)};` : ''}${attente}</script>${mesure ? `<script>${fs.readFileSync(path.join(__dirname, 'mesure-telephone.js'), 'utf8')}</script>` : ''}`
  + paquets.map((_, i) => `<script defer src="./decor${i}.js" onerror="decorRate()"></script>`).join(''))
fs.writeFileSync(path.join(vers, 'index.html'), html)
const l = fs.readdirSync(vers, { recursive: true }).filter((f) => fs.statSync(path.join(vers, f)).isFile())
console.log(`${vers} : ${l.length} fichiers, ${(l.reduce((s, f) => s + fs.statSync(path.join(vers, f)).size, 0) / 1e6).toFixed(1)} Mo\n${l.map((f) => `  ${f} ${(fs.statSync(path.join(vers, f)).size / 1e6).toFixed(2)}`).join('\n')}`)
