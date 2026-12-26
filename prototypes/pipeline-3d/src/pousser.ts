// Pousser un meuble (chapitre du mystère, lot ED3 : le vieux meuble de la poste) : les deux mains à plat sur une face, le
// corps penché, de petits pas qui restent plantés au sol. Et Barnabé, qui pousse du bout de sa béquille, assis ou debout.
// À appeler après vivre(). La page fait glisser le meuble et avance la racine du personnage d'autant ; ici, rien ne bouge
// tout seul. `k` (0 à 1) dose le trajet des mains depuis leur place.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { mainVers } from './deux-mains'
import { entre } from './gestes'
import type { Couche, Personnage } from './personnage'
import type { Objet } from './tableau'

/** La couche à donner à vivre() : calé sur ses jambes, un peu plus bas à chaque effort. Pas penché : Plume et les
 *  mascottes ont la tête aussi large que leurs bras sont longs, elle entrerait dans le meuble. */
export const caleQuiPousse = (k: number, effort = 0): Couche[] => (k > 0.001 ? [{ nom: 'accroupir', u: k * (0.08 + 0.14 * effort) }] : [])

/** À combien de la face poussée se tient celui qui pousse (de sa place au plan du meuble) : les bras un peu pliés. */
export const reculPourPousser = (b: Personnage): number => b.fiche.taille * b.racine.scale.x * 0.375

/** De petits pas en poussant : chaque pied reste planté 60 % du cycle (il recule sous le corps qui avance), puis repasse
 *  devant. `fait` : le chemin parcouru (mètres) ; `c` : la longueur d'un cycle. */
export function petitsPas(b: Personnage, fait: number, k: number, c = b.fiche.taille * 0.16): void {
  const e = b.racine.scale.x || 1, t = b.fiche.taille
  const pied = (f: number) => {
    const p = ((((fait / c + f) % 1) + 1) % 1)
    const u = p < 0.6 ? 0 : (p - 0.6) / 0.4
    const z = p < 0.6 ? 0.3 * c - p * c : -0.3 * c + entre(u, 0, 1) * 0.6 * c
    return { ou: new Vector3(0, Math.sin(Math.PI * u) * t * 0.03, (z - t * 0.05) / e).multiplyScalar(k), pointe: 0 }
  }
  b.poserPieds({ L: pied(0), R: pied(0.5) })
  b.racine.updateMatrixWorld(true)
}

/**
 * Les mains à plat et les pas. `face` : le milieu de la face poussée, à hauteur des mains (monde) ; `vers` : le sens de la
 * poussée ; `ecart` : entre les deux mains ; `fait` : le chemin déjà parcouru (mètres), qui cadence les pas.
 */
export function pousser(b: Personnage, o: { face: Vector3; vers: Vector3; ecart: number; fait: number; k: number; pas?: number }): void {
  if (o.k <= 0.001) return
  const vers = o.vers.clone().setY(0).normalize()
  const cote = new Vector3(0, 1, 0).cross(vers)                                  // la gauche de qui pousse
  // Le buste un peu en arrière : le bec et le museau restent hors du meuble. La page le fait regarder de côté.
  b.ajouter('chest', new Vector3(1, 0, 0), -0.1 * o.k)
  petitsPas(b, o.fait, o.k, o.pas)
  const paume = vers.clone().applyQuaternion(b.racine.getWorldQuaternion(new Quaternion()).invert())
  for (const [m, s] of [['L', 1], ['R', -1]] as const) {
    mainVers(b, m, o.face.clone().addScaledVector(cote, (s * o.ecart) / 2), paume, new Vector3(-s * 0.18, 1, 0), o.k)
    b.fermer(m, { doigts: [0.08, 0.05, 0.08].map((x) => x * o.k), pouce: 0.1 * o.k })
  }
  b.racine.updateMatrixWorld(true)
}

/** Où la béquille se tient : le long, du bout vers le coussin (repère de l'objet : fabriquée penchée, poste_bequille.py). */
const LONG = new Vector3(0, 0.78, -0.2), HAUT = LONG.length()
LONG.normalize()

/**
 * Pousser du bout de la béquille : l'embout sur `cible` (monde), la main du flanc sur le manche. `d` : combien le bras recule
 * (0 : poussé à fond ; 1 : élan pris). La béquille part de `repos` (là où elle est rangée) et y retourne quand k revient à 0.
 */
export function pousserDeLaBequille(b: Personnage, bequille: Objet, o: { cible: Vector3; k: number; elan?: number; flanc?: 'L' | 'R'; repos: { pos: Vector3; q: Quaternion } }): void {
  const s = b.racine.scale.x || 1, H = HAUT * bequille.echelle
  // Le manche passe le long du flanc, sous le bras : le coussin dépasse derrière, rien n'entre dans le ventre.
  const flanc = o.flanc ?? 'R', f0 = flanc === 'L' ? 1 : -1
  const gros = Math.max(...(b.fiche.ancres.corps.rayons ?? [0.2]))
  const corps = b.position('chest').add(new Vector3(f0 * gros * 1.45, -gros * 0.75, gros * 0.75))
  const depuis = b.versMonde(corps), le = depuis.clone().sub(o.cible).normalize()
  const bout = o.cible.clone().addScaledVector(le, 0.09 * (o.elan ?? 0))
  // z de la béquille vers le haut : sa poignée et son coussin restent à plat.
  const y = le, z = new Vector3(0, 1, 0).addScaledVector(y, -y.y).normalize(), x = new Vector3().crossVectors(y, z)
  const tour = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
  const droite = new Quaternion().setFromUnitVectors(LONG, new Vector3(0, 1, 0))
  const q = tour.clone().multiply(droite)
  const kk = entre(o.k, 0, 1)
  bequille.racine.position.copy(o.repos.pos).lerp(bout, kk)
  bequille.racine.position.y += 0.12 * Math.sin(Math.PI * kk)
  bequille.racine.quaternion.copy(o.repos.q).slerp(q, kk)
  bequille.racine.updateMatrixWorld(true)
  if (o.k <= 0.001) return
  // Une seule main, celle du flanc : l'autre bras est trop court pour contourner le ventre.
  const axe = LONG.clone().applyQuaternion(bequille.racine.quaternion).applyQuaternion(b.racine.getWorldQuaternion(new Quaternion()).invert())
  const c = flanc, part = 0.62, r = 0.018, g = f0
  const p = b.duMonde(LONG.clone().multiplyScalar((H / bequille.echelle) * part).applyMatrix4(bequille.racine.matrixWorld))
  // La paume vient par le dehors et par-dessous ; les doigts s'enroulent, le manche en travers de la main.
  const paume = new Vector3(-g * 0.75, 0.6, 0)
  paume.addScaledVector(axe, -paume.dot(axe)).normalize()
  const doigts = new Vector3().crossVectors(axe, paume).normalize()
  if (doigts.y * 0.6 + doigts.x * -g < 0) doigts.negate()
  const m = b.fiche.mains[c], libre = b.mainLibre(c)
  const centre = p.addScaledVector(paume, -(r / s + m.demiEpaisseur + 0.002))
  const pole = libre.coude.clone().lerp(new Vector3(g * 0.8, -0.6, -0.3), kk).normalize()
  b.poserMain(c, libre.centre.clone().lerp(centre, kk), libre.repere.clone().slerp(b.repereMain(doigts, paume), kk), pole)
  const f = b.fermeturePour(c, r / s, 0.002)
  b.fermer(c, { doigts: f.doigts.map((v) => v * kk), pouce: f.pouce * kk })
  b.racine.updateMatrixWorld(true)
}
