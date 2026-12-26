// L'essai des gestes de la fête (src/gestes-fete.ts), sans navigateur : chacun les apprend, les joue image par image sur sa
// peau, et l'on relit ce qui se traverse (même contrôle que personnage.ts). Dit aussi ce qui n'est pas atteint (une main trop
// loin) et le verre qui penche.
// Usage : npx tsx --import ./outils/sans-css.mjs outils/gestes-fete.ts barnabe,plume [--geste danser] [--detail]
//         sort avec le code 1 s'il reste un défaut
import { Group, Vector3 } from 'three'
import { Controle, quiComptent, Suites } from '../src/controle'
import { apprendreFete, Gobelet, GESTES_FETE } from '../src/gestes-fete'
import { Releve, Tableau } from '../src/tableau'
import { disque } from './ressources'

const noms = process.argv[2]?.split(',') ?? []
if (!noms.length) throw new Error('usage : gestes-fete.ts <personnage,personnage…> [--geste nom] [--detail]')
const seul = process.argv.includes('--geste') ? process.argv[process.argv.indexOf('--geste') + 1] : null
const DETAIL = process.argv.includes('--detail')
const FPS = 30
let defauts = 0
for (const nom of noms) {
  const porte = ((await disque.fiche(`${nom}/${nom}.json`)) as { tenue?: string[] }).tenue ?? []
  const T = await Tableau.monter({ nom, meubles: [], objets: [], personnages: [{ id: nom, modele: nom, porte }], jeu: 0.002 }, disque, true)
  const b = T.persos.get(nom)!
  apprendreFete(b)
  const controle = new Controle(T, new Releve(T)), gobelet = new Gobelet(b, new Group())
  for (const g of GESTES_FETE) {
    if (!b.sait(g) || (seul && g !== seul)) continue
    const d = b.duree(g), genre = b.genre(g), s = new Suites(), N = Math.round(d * FPS)
    let penche = 0, loin = 0
    for (let f = 0; f <= N; f++) {
      const t = f / FPS
      // Une boucle s'installe depuis la pose debout : on joue aussi son arrivée (la première demi-seconde).
      b.mouvoir(t, [genre === 'pose' ? { nom: g, u: t / d } : { nom: g, t: Math.max(1e-6, t), poids: genre === 'boucle' ? Math.min(1, t / 0.5) : 1 }])
      b.poserPieds()
      loin = Math.max(loin, b.manque.piedL, b.manque.piedR)
      b.exprimer({})
      b.pendre()
      b.racine.updateMatrixWorld(true)
      gobelet.image()
      if (g === 'verre' && t >= d / 2) penche = Math.max(penche, new Vector3(0, 1, 0).applyQuaternion((gobelet.objet as Group).quaternion).angleTo(new Vector3(0, 1, 0)))
      s.noter(f, quiComptent(controle.image()))
    }
    const l = s.bilan(FPS)
    if (l.length) defauts++
    const notes = [penche > 0.35 ? `le verre penche de ${Math.round(penche * 57.3)}°` : '', loin > 0.01 ? `un pied manque de ${(loin * 100).toFixed(1)} cm` : ''].filter(Boolean).join(' ; ')
    console.log(`${l.length ? 'DÉFAUTS' : 'propre '} ${nom.padEnd(11)} ${g.padEnd(14)} ${l.slice(0, DETAIL ? 20 : 3).map((e) => `${e.quoi} ${(e.max * 100).toFixed(1)} cm à ${e.quand.toFixed(2)} s`).join(' ; ')} ${notes}`)
  }
}
process.exit(defauts ? 1 : 0)
