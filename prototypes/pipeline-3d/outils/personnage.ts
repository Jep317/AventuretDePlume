// L'essai d'un personnage seul, sans navigateur : ce que l'on vérifie avant de le mettre en scène.
//
//   1. LES MOUVEMENTS de la bibliothèque, joués un par un, avec ses pièces portées ;
//   2. LES EXPRESSIONS du visage, une par une, bouche ouverte et regard au bout de sa course ;
//   3. LES ARTICULATIONS, tournées une par une depuis le repos : jusqu'à quel angle chacune reste
//      propre quand le reste du corps ne bouge pas. C'est une MESURE (elle borne ce qu'un mouvement
//      de la bibliothèque peut demander à un os seul), pas un verdict : dans un tableau, c'est le
//      contrôle du tableau qui juge.
// Pour 1 et 2 : ce qui se traverse sur la peau (src/controle.ts). Les pliures sont rapportées à part.
//
// Usage : npx tsx outils/personnage.ts barnabe [piece1,piece2 | aucune] [--detail] [--bref]
//         --bref : sans la mesure 3 (le verdict suffit pour une pièce du vestiaire) ; rien n'est écrit
//         -> écrit modele/<nom>/<nom>.essai.json ; sort avec le code 1 s'il reste un défaut en 1 ou 2.
import { writeFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { Controle, PLIURE, PLIURE_A_VOIR, quiComptent, Suites } from '../src/controle'
import { Releve, Tableau, type DefTableau } from '../src/tableau'
import { disque, racine } from './ressources'

const nom = process.argv[2]
if (!nom) throw new Error('usage : npx tsx outils/personnage.ts <personnage> [pièces]')
const DETAIL = process.argv.includes('--detail')
const BREF = process.argv.includes('--bref')
// Sans précision, il porte sa tenue d'habitude (fiche.tenue). Une autre pièce du vestiaire s'essaie en
// la nommant : « personnage.ts barnabe casquette,echarpe » ; « aucune » pour le corps nu.
const tenue = ((await disque.fiche(`${nom}/${nom}.json`)) as { tenue?: string[] }).tenue ?? []
const choix = process.argv[3] && !process.argv[3].startsWith('--') ? (process.argv[3] === 'aucune' ? [] : process.argv[3].split(',')) : tenue
const def: DefTableau = { nom: `${nom} seul`, meubles: [], objets: [], personnages: [{ id: nom, modele: nom, porte: choix }], jeu: 0.002 }
const T = await Tableau.monter(def, disque, true)
const b = T.persos.get(nom)!
const controle = new Controle(T, new Releve(T))
const FPS = 60
const cm = (x: number) => (x * 100).toFixed(1) + ' cm'
interface Ligne { quoi: string; propre: boolean; endroits: { quoi: string; max: number; quand: number }[]; pliure: number }
const lignes: Ligne[] = []

function jouer(titre: string, duree: number, poser: (t: number) => void): void {
  const s = new Suites()
  let pliure = 0
  const N = Math.max(1, Math.round(duree * FPS))
  for (let f = 0; f <= N; f++) {
    poser(f / FPS)
    b.racine.updateMatrixWorld(true)
    const vus = controle.image()
    for (const d of vus) if (d.quoi.startsWith(PLIURE)) pliure = Math.max(pliure, d.d)
    s.noter(f, quiComptent(vus))
  }
  const endroits = s.bilan(FPS).map((g) => ({ quoi: g.quoi, max: g.max, quand: g.quand }))
  lignes.push({ quoi: titre, propre: endroits.length === 0, endroits, pliure })
  console.log(`${endroits.length ? 'DÉFAUTS ' : pliure > PLIURE_A_VOIR ? 'À VOIR  ' : 'propre  '} ${titre.padEnd(36)}${endroits.length ? endroits.slice(0, DETAIL ? 20 : 3).map((e) => `${e.quoi} ${cm(e.max)} à ${e.quand.toFixed(2)} s`).join(' ; ') : ''}${pliure > PLIURE_A_VOIR ? `  (pli de ${cm(pliure)} : à regarder)` : ''}`)
}
const corps = (t: number, couches: Parameters<typeof b.mouvoir>[1] = [], fond = 'repos') => {
  b.mouvoir(t, couches, fond)
  b.poserPieds()
  b.exprimer({})
  b.yeux(null)
}

console.log(`${b.fiche.nom}, avec ${choix.length ? choix.join(', ') : 'aucune pièce'} : ${controle.points} points de peau.`)
if (controle.jointes.length) console.log(`Parties jointes par construction (elles se touchent déjà au repos ; entre elles on mesure des pliures) : ${controle.jointes.join(' ; ')}.`)
console.log('\n── 1. Les mouvements de la bibliothèque ──')
for (const m of b.fiche.mouvements) {
  jouer(`mouvement « ${m.nom} »`, m.genre === 'boucle' ? m.duree : m.duree, (t) => {
    // une boucle se joue comme fond ; un mouvement qui part d'un autre (plonger, depuis la nage) se joue sur lui
    if (m.genre === 'boucle') corps(t, [], m.nom)
    else corps(t, m.genre === 'pose' ? [{ nom: m.nom, u: t / m.duree }] : [{ nom: m.nom, t }], m.fond ?? 'repos')
    b.pendre()
  })
}
console.log('\n── 2. Les expressions, la bouche, le regard ──')
for (const e of Object.keys(b.fiche.expressions)) {
  jouer(`expression « ${e} »`, 0.5, (t) => {
    b.mouvoir(0)
    b.poserPieds()
    b.exprimer({ [e]: Math.min(1, t / 0.4) })
    b.pendre()
  })
}
jouer('bouche grande ouverte, tête baissée', 0.6, (t) => {
  b.mouvoir(0)
  b.poserPieds()
  b.exprimer({}, { machoire: Math.min(1, t / 0.3) })
  b.ajouter('head', new Vector3(1, 0, 0), b.fiche.cou.bas * Math.min(1, t / 0.5))
  b.pendre()
})
const H = b.fiche.taille
jouer('regard au bout de sa course', 2, (t) => {
  b.mouvoir(0)
  b.poserPieds()
  b.exprimer({})
  b.yeux(new Vector3(3 * H * Math.sin(t * Math.PI), H * (0.8 + 2 * Math.sin(t * 2 * Math.PI)), H))
  b.pendre()
})
if (!BREF) console.log('\n── 3. Les articulations, une par une depuis le repos : jusqu\'où chacune reste propre ──')
const mesures: { os: string; axe: string; de: number; a: number; propreDe: number; propreA: number; bute: string }[] = []
const PAS = 40
for (const a of BREF ? [] : b.fiche.amplitudes) {
  const axe = new Vector3(...a.axe)
  const quel = Math.abs(a.axe[0]) > 0.9 ? 'x' : Math.abs(a.axe[1]) > 0.9 ? 'y' : Math.abs(a.axe[2]) > 0.9 ? 'z' : 'charnière'
  const jusque = (bout: number): [number, string] => {
    let bon = 0
    for (let k = 1; k <= PAS; k++) {
      const angle = (bout * k) / PAS
      corps(0)
      b.ajouter(a.os, axe, angle)
      b.pendre()
      b.racine.updateMatrixWorld(true)
      const vus = quiComptent(controle.image())
      if (vus.length) return [bon, vus.sort((x, y) => y.d - x.d)[0].quoi]
      bon = angle
    }
    return [bon, '']
  }
  const [pd, qd] = jusque(a.de)
  const [pa, qa] = jusque(a.a)
  const deg = (x: number) => `${Math.round(x * 57.3)}°`
  mesures.push({ os: a.os, axe: quel, de: a.de, a: a.a, propreDe: pd, propreA: pa, bute: [qd, qa].filter(Boolean).join(' ; ') })
  console.log(`${`${a.os} autour de ${quel}`.padEnd(30)} écrit ${deg(a.de)} à ${deg(a.a)} ; propre de ${deg(pd)} à ${deg(pa)}${qd || qa ? ` ; bute sur ${[qd, qa].filter(Boolean).join(' ; ')}` : ''}`)
}
const mauvais = lignes.filter((l) => !l.propre)
console.log(`\n${lignes.length - mauvais.length} essais propres sur ${lignes.length} (mouvements et visage).`)
// Le relevé gardé est celui de la tenue d'habitude ; l'essai d'une autre pièce a le sien, à côté.
const suffixe = choix.join() === tenue.join() ? '' : '.' + (choix.join('+') || 'aucune')
// (les objets du vestiaire du jeu, « vestiaire/beanie », se combinent : rien n'est gardé, le verdict suffit)
if (!BREF && !choix.some((c) => c.includes('/'))) writeFileSync(racine(`modele/${nom}/${nom}.essai${suffixe}.json`), JSON.stringify({ personnage: nom, pieces: choix, points: controle.points, jointes: controle.jointes, lignes, articulations: mesures }, null, 1) + '\n')
process.exit(mauvais.length ? 1 : 0)
