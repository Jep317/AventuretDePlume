// Prépare l'export Web de Godot pour un aperçu hébergé fichier par fichier, là où seuls certains
// types de fichiers sont servis et où un fichier ne peut pas dépasser 32 Mio.
// Usage : node godot/outils/pour-apercu.cjs <dossier de l'export> <dossier de sortie>
const fs = require('fs')
const path = require('path')
const [dir, out] = process.argv.slice(2)
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
// Le moteur (.wasm) et la scène (.pck) sont compressés puis rangés en texte dans deux fichiers
// de données : la page les relit, les décompresse et les sert au moteur quand il les demande.
const zlib = require('zlib')
const range = (nom, source) => {
  const b64 = zlib.gzipSync(fs.readFileSync(path.join(dir, source)), { level: 9 }).toString('base64')
  fs.writeFileSync(path.join(out, nom), JSON.stringify([b64]))
}
range('moteur.json', 'index.wasm')
range('scene.json', 'index.pck')
for (const f of fs.readdirSync(dir)) if (f.endsWith('.js')) fs.copyFileSync(path.join(dir, f), path.join(out, f))
fs.copyFileSync(path.join(dir, 'index.png'), path.join(out, 'index.png'))
const recolle = `<script>
// Le moteur demande index.wasm et index.pck : on les lui sert depuis les fichiers de données de la page.
(function () {
  const vrai = window.fetch.bind(window)
  const rendre = (fichier, type) => vrai(fichier).then((r) => r.json()).then(([b64]) => {
    const bin = atob(b64)
    const a = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i)
    const flux = new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(flux, { status: 200, headers: { 'content-type': type } })
  })
  window.fetch = function (url, opts) {
    const nom = String(url && url.url ? url.url : url).split('?')[0].split('/').pop()
    if (nom === 'index.wasm') return rendre('moteur.json', 'application/wasm')
    if (nom === 'index.pck') return rendre('scene.json', 'application/octet-stream')
    return vrai(url, opts)
  }
})()
</script>`
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
html = html.replace('<html lang="en">', '<html lang="fr">')
  .replace(/<title>.*<\/title>/, `<title>Banc d'essai : piste Godot, preuve A</title>\n\t\t<meta name="claude:search" content="Banc d'essai de personnages animés, piste Godot. Deux mannequins faits de volumes simples jouent une courte scène en 3D dans une pièce : s'asseoir, ramasser une pomme, la poser sur une table, prendre une lettre et la donner. Un lecteur en bas permet de mettre en pause, de ralentir et de changer de vue.">`)
  .replace('<script src="index.js"></script>', recolle + '\n\t\t<script src="index.js"></script>')
fs.writeFileSync(path.join(out, 'index.html'), html)
let total = 0
for (const f of fs.readdirSync(out)) total += fs.statSync(path.join(out, f)).size
console.log(`${fs.readdirSync(out).length} fichiers, ${(total / 1e6).toFixed(1)} Mo : ${fs.readdirSync(out).join(', ')}`)
