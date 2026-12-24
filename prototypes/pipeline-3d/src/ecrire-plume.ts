// Écrire à la plume (chapitre du mystère, lot ED3) : une main pince la plume, le bec suit les lignes du papier, se lève
// d'une ligne à l'autre, trempe dans l'encrier. Mamie Bérénice assise à sa table, Pépin qui signe debout, n'importe qui.
// À appeler après vivre() (ou mouvoir + poserPieds) ; `k` (0 à 1) dose le trajet de la main depuis sa place.
// Le texte n'est pas ici : une étiquette (src/lire.ts) que `devoiler` découvre derrière le bec.
import { Matrix4, Quaternion, Vector3, type Mesh } from 'three'
import { entre, Pince } from './gestes'
import type { Cote, Personnage } from './personnage'
import type { Objet } from './tableau'

/** Où l'on écrit, dans le monde : le milieu des lignes, le sens de la lecture, le haut de la page, et leur taille. */
export interface Feuille { centre: Vector3; droite: Vector3; haut: Vector3; largeur: number; hauteur: number; lignes: number }

/** La feuille d'une étiquette vierge de l'objet. */
export function feuille(o: Objet, nom: string, lignes: number): Feuille {
  const e = o.fiche.etiquettes?.find((x) => x.nom === nom)
  if (!e) throw new Error(`« ${o.id} » n'a pas d'étiquette « ${nom} ».`)
  o.racine.updateMatrixWorld(true)
  const M = o.racine.matrixWorld, haut = new Vector3(...(e.haut ?? [0, 1, 0])).transformDirection(M)
  return {
    centre: new Vector3(...e.centre).applyMatrix4(M), haut, droite: haut.clone().cross(new Vector3(...e.normale).transformDirection(M)),
    largeur: e.largeur * o.echelle * 0.86, hauteur: e.hauteur * o.echelle * 0.8, lignes,
  }
}

/** Découvre une étiquette d'une seule ligne de gauche à droite (`u` de 0 à 1) : le nom qui s'écrit. */
export function devoiler(m: Mesh, u: number): void {
  const p = m.geometry.getAttribute('position'), t = m.geometry.getAttribute('uv')
  const g = (m.userData.gauche ??= Math.min(...Array.from({ length: p.count }, (_, i) => p.getX(i)))) as number
  for (let i = 0; i < p.count; i++) {
    const droite = i % 2 === 1                 // PlaneGeometry : gauche, droite, gauche, droite
    p.setX(i, droite ? g - 2 * g * u : g)
    t.setX(i, droite ? u : 0)
  }
  p.needsUpdate = t.needsUpdate = true
  m.visible = u > 0.001
}

export class EcrireALaPlume {
  private readonly pince: Pince
  /** Le point de la plume que la main serre, le long du tuyau depuis le bec. */
  private readonly prise: number
  private readonly bec = new Vector3()

  constructor(readonly b: Personnage, readonly plume: Objet, readonly cote: Cote = 'R', jeu = 0.0015) {
    const p = plume.prise('pince')
    this.pince = Pince.pour(b, cote, p.epaisseur ?? 0.007, jeu, p.profondeur ?? 0.012)
    this.prise = p.centre[1] * plume.echelle
  }

  /** Le bec au point `bec` du monde, la plume penchée vers l'épaule qui écrit. */
  tenir(bec: Vector3, k = 1): void {
    const { b, cote } = this, s = cote === 'R' ? -1 : 1
    if (k <= 0.001) return
    // Dans le repère du personnage : la plume monte, part vers son épaule et un peu vers lui.
    const tige = new Vector3(s * 0.42, 0.86, -0.3).normalize()
    const entreDoigts = new Vector3(-s * 0.35, -0.42, 0.84)          // les doigts avancent vers la page, par-dessus
    const axe = new Vector3().crossVectors(tige, entreDoigts).normalize().multiplyScalar(s === -1 ? 1 : -1)
    if (axe.x * -s < 0) axe.negate()                                 // le pouce du côté du corps, les doigts dehors
    entreDoigts.addScaledVector(axe, -entreDoigts.dot(axe)).normalize()
    const but = b.duMonde(bec.clone()).addScaledVector(tige, this.prise / (b.racine.scale.x || 1))
    const m = this.pince.main(but, axe, entreDoigts), libre = b.mainLibre(cote)
    const pole = libre.coude.clone().lerp(new Vector3(s * 0.8, -0.55, -0.2), k).normalize()
    b.poserMain(cote, libre.centre.clone().lerp(m.centre, k), libre.repere.clone().slerp(m.repere, k), pole)
    const f = this.pince.fermeture
    b.fermer(cote, { doigts: f.doigts.map((x) => x * Math.min(1, 0.4 + 0.6 * k)), pouce: f.pouce * k })
    b.racine.updateMatrixWorld(true)
    // La plume suit la main : le point serré est vraiment entre les doigts, où que soit le bras.
    const q = b.racine.getWorldQuaternion(new Quaternion())
    const haut = tige.clone().applyQuaternion(q)
    const serre = b.versMonde(this.pince.serre())
    const z = axe.clone().applyQuaternion(q), x = new Vector3().crossVectors(haut, z).normalize()
    this.plume.racine.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, haut, new Vector3().crossVectors(x, haut)))
    this.plume.racine.position.copy(serre).addScaledVector(haut, -this.prise)
    this.plume.racine.updateMatrixWorld(true)
  }

  /** Une image de l'écriture : `u` de 0 à 1 le long de toutes les lignes ; rend où est le bec et s'il touche le papier. */
  ecrire(f: Feuille, u: number, t: number, k = 1): { bec: Vector3; touche: boolean; ligne: number; dansLaLigne: number } {
    const n = f.lignes, x = Math.min(Math.max(u, 0), 1) * n, ligne = Math.min(n - 1, Math.floor(x)), v = x - ligne
    // 85 % de la ligne écrit ; le reste ramène le bec au début de la suivante, en l'air.
    const ecrit = Math.min(1, v / 0.85), retour = ligne < n - 1 ? entre(v, 0.85, 1) : 0
    const haut = new Vector3().crossVectors(f.droite, f.haut).normalize()
    const y = (0.5 - (ligne + retour + 0.62) / n) * f.hauteur, h = f.hauteur / n
    this.bec.copy(f.centre).addScaledVector(f.droite, (ecrit * (1 - retour) - 0.5) * f.largeur)
    const mot = Math.sin(ecrit * Math.PI * 3.5) ** 2 < 0.03 && ecrit < 1   // les blancs entre les mots
    const trait = retour > 0 || ecrit >= 1 || mot ? 0 : 1
    this.bec.addScaledVector(f.haut, y + trait * h * (0.13 * Math.sin(t * 17) + 0.07 * Math.sin(t * 9.3)))
      .addScaledVector(f.droite, trait * 0.002 * Math.sin(t * 17 + 1.4))
      .addScaledVector(haut, 0.001 + 0.018 * Math.sin(Math.PI * retour) + (mot ? 0.003 : 0))
    this.tenir(this.bec, k)
    return { bec: this.bec.clone(), touche: trait === 1, ligne, dansLaLigne: ecrit }
  }

  /** Tremper le bec : `u` de 0 à 1, de `depuis` à l'encrier et retour (en passant au-dessus du bord). */
  tremper(depuis: Vector3, encrier: Vector3, u: number, k = 1): void {
    const a = u < 0.5 ? entre(u, 0, 0.42) : 1 - entre(u, 0.58, 1)
    const p = depuis.clone().lerp(encrier, entre(a, 0, 0.75))
    p.y += 0.05 * Math.sin(Math.PI * Math.min(1, a / 0.75)) + (a > 0.4 ? 0.035 * (1 - entre(a, 0.75, 1)) * entre(a, 0.4, 0.75) : 0)
    this.tenir(p, k)
  }
}
