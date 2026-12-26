// Prépare ce que la piste Godot rejoue : le relevé de la couche commune (tous les volumes affichés,
// image par image), allégé pour le web. Godot rejoue le corps, les mains et les objets tels quels ;
// il résout lui-même les bras et les jambes avec son outil d'articulation (TwoBoneIK3D).
// Usage : node godot/outils/partition.cjs <dossier du relevé> <scene.json> <sortie sans extension> [pas]
const fs = require('fs')
const path = require('path')
const [dir, sceneFile, sortie, pas_] = process.argv.slice(2)
const pas = Number(pas_ || 1)
const r = JSON.parse(fs.readFileSync(path.join(dir, 'releve.json'), 'utf8'))
const scene = JSON.parse(fs.readFileSync(sceneFile, 'utf8'))
const banc = JSON.parse(fs.readFileSync(path.join(__dirname, '../../commun/banc.json'), 'utf8'))
const NOMS = { barnabe: 'Barnabé', plume: 'Plume' }
const brut = fs.readFileSync(path.join(dir, 'releve.bin'))
const tout = new Float32Array(brut.buffer, brut.byteOffset, brut.byteLength / 4)
const L = r.volumes.length * 10
const n = Math.ceil(r.n / pas)
const out = new Float32Array(n * L)
for (let i = 0; i < n; i++) out.set(tout.subarray(i * pas * L, i * pas * L + L), i * L)
// Une manche sans couleur relevée prend la couleur la plus fréquente du buste (bras) ou des pieds (jambes).
const frequente = (qui, partie) => {
  const c = {}
  for (const v of r.volumes) if (v.qui === qui && v.partie.startsWith(partie) && v.couleur != null) c[v.couleur] = (c[v.couleur] || 0) + 1
  const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]
  return k == null ? 0x888888 : Number(k)
}
for (const v of r.volumes) if (v.genre === 'membre' && v.couleur == null) v.couleur = frequente(v.qui, /Arm/.test(v.partie) ? 'chest' : 'foot')
const tete = {
  nom: scene.nom, duree: r.duree, fps: r.fps / pas, n, largeur: 10, volumes: r.volumes, evenements: r.evenements,
  acteurs: Object.fromEntries(Object.entries(scene.acteurs).map(([id, c]) => [id, NOMS[c] || c])), piece: banc.piece,
}
fs.writeFileSync(sortie + '.json', JSON.stringify(tete))
fs.writeFileSync(sortie + '.bin', Buffer.from(out.buffer))
console.log(`${n} images à ${tete.fps} par seconde, ${r.volumes.length} volumes, ${(out.byteLength / 1e6).toFixed(1)} Mo`)
