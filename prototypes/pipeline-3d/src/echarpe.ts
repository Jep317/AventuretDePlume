// L'écharpe tricotée par Gisèle (jeu annexe 25) : portée par l'habitant que l'enfant a choisi, dans toutes les pages.
// `Tableau.monter` l'appelle pour tous les personnages : une page nouvelle n'a rien à faire. Une seule forme, à la
// taille du cou que l'atelier déclare (fiche.ancres.cou).
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three'
import { annexes, type Trace } from './annexes'
import type { Personnage } from './personnage'
import { COULEURS, POUR, type Couleur } from './pelotes.textes'

export const TRACE_ECHARPE = 'echarpe'
/** `tricotee` : Gisèle a reçu la laine, l'écharpe se voit. */
export type Echarpe = { pour: string; couleur: Couleur; tricotee: boolean }
export const estEcharpe = (t: Trace): t is Echarpe => {
  const x = t as Partial<Echarpe> | null
  return !!x && typeof x === 'object' && POUR.some((p) => p.id === x.pour) && COULEURS.some((c) => c.id === x.couleur) && typeof x.tricotee === 'boolean'
}
export const echarpe = (): Echarpe | null => annexes.trace(TRACE_ECHARPE, estEcharpe)

const NOM = 'echarpe-annexe'
export function habillerEcharpe(persos: Iterable<Personnage>): void {
  const e = echarpe()
  for (const p of persos) {
    const cou = p.fiche.ancres?.cou, os = cou && p.os[cou.os]
    if (!os) continue
    os.getObjectByName(NOM)?.removeFromParent()
    if (e?.tricotee && e.pour === p.id) os.add(tricoter(p, cou.centre!, cou.rayon!, COULEURS.find((c) => c.id === e.couleur)!.teinte))
  }
}
/** Deux tours de laine autour du cou, un pan qui pend devant, des franges claires. Repère de l'os (au repos, droit). */
function tricoter(p: Personnage, centre: readonly number[], r: number, teinte: string): Group {
  const g = new Group(), tete = p.fiche.os[p.fiche.ancres.cou.os].tete
  const laine = new MeshStandardMaterial({ color: teinte, roughness: 1, flatShading: true }), claire = new MeshStandardMaterial({ color: new Color(teinte).lerp(new Color('#FFF6E0'), 0.55), roughness: 1, flatShading: true })
  const corps = p.fiche.ancres.corps.rayons!
  const tour = (k: number, y: number, m: MeshStandardMaterial, tube: number) => { const t = new Mesh(new TorusGeometry(r * k, r * tube, 8, 22), m); t.rotation.x = Math.PI / 2 - 0.12; t.scale.set(1, corps[2] / corps[0], 1.15); t.position.y = y; return t }
  g.add(tour(1.38, -r * 0.42, laine, 0.42), tour(1.22, r * 0.02, claire, 0.26))
  const pan = new Group(), l = r * 0.85, h = r * 2.3, ep = r * 0.22
  const bande = (y: number, ht: number, m: MeshStandardMaterial, k = 1) => { const b = new Mesh(new BoxGeometry(l * k, ht, ep), m); b.position.y = y; pan.add(b) }
  bande(-h * 0.4, h * 0.8, laine)
  bande(-h * 0.62, h * 0.1, claire, 1.03)
  for (let i = 0; i < 4; i++) { const f = new Mesh(new BoxGeometry(l * 0.16, h * 0.16, ep * 0.8), claire); f.position.set((i - 1.5) * l * 0.25, -h * 0.87, 0); pan.add(f) }
  // Le pan se couche sur le ventre (les volumes de l'atelier : buste, ventre) : ses deux bouts à fleur, soulevés de ce que le milieu bombe.
  const x = r * 0.75, haut = -r * 0.55
  const rondeurs = p.fiche.volumes.filter((v) => v.genre === 'corps' && v.k === 'e' && (v.os === 'chest' || v.os === 'hips'))
  const ventre = (y: number) => Math.max(...rondeurs.map((v) => { const c = v.c!, k = v.r as readonly number[], u = 1 - ((x + centre[0] - c[0]) / k[0]) ** 2 - ((centre[1] + y - c[1]) / k[1]) ** 2; return u > 0 ? c[2] - centre[2] + k[2] * Math.sqrt(u) : 0 }))
  const z0 = ventre(haut), z1 = ventre(haut - h * 0.9), bombe = Math.max(0, ventre(haut - h * 0.45) - (z0 + z1) / 2)
  pan.position.set(x, haut, z0 + bombe + ep * 0.7)
  pan.rotation.set(-Math.atan2(z1 - z0, h * 0.9), 0.28, 0.1)
  g.add(pan)
  g.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true })
  g.position.copy(new Vector3(centre[0] - tete[0], centre[1] - tete[1], centre[2] - tete[2]))
  g.name = NOM
  return g
}
