// Une montre à gousset (lot HD2 de l'horloge détraquée, 24/12) : ses aiguilles, ses chiffres, et le couvercle qui s'ouvre.
// Les objets : `horloge_montre_hector` (couvercle à part, `horloge_montre_couvercle`, accroché sur la charnière) et
// `horloge_montre_capitaine` (sans couvercle). Les aiguilles sont celles du ponton, à l'échelle dite par la fiche de la montre
// (`cadran.aiguilles`). `pieces(...)` donne les entrées de décor à poser ; la page monte le tableau (src/decor.ts), puis crée la Montre.
import { Quaternion, Vector3, type WebGLRenderer } from 'three'
import { Aiguilles } from './aiguilles'
import type { Decor } from './decor'
import { ecrire, type Style } from './lire'
import type { Objet, Tableau } from './tableau'

/** Les aiguilles du ponton (0,17 m) ramenées à un cadran de 0,04 m : la même valeur que l'atelier (_horloge.py, AIGUILLES). */
const AIGUILLES = 0.235

/** Les entrées de décor d'une montre `id` : ses deux aiguilles, et son couvercle si elle en a un. `echelle` : celle de la montre. */
export function pieces(id: string, couvercle: boolean, echelle = 1): Decor[] {
  const sur = (nom: string, objet: string, accroche: string, e: number): Decor => ({ id: `${id}.${nom}`, objet, en: [0, 0], sur: id, accroche, echelle: e })
  return [
    sur('heures', 'ponton_aiguille_heures', 'heures', AIGUILLES * echelle),
    sur('minutes', 'ponton_aiguille_minutes', 'minutes', AIGUILLES * echelle),
    ...(couvercle ? [sur('couvercle', 'horloge_montre_couvercle', 'couvercle', echelle)] : []),
  ]
}

export class Montre {
  readonly aiguilles: Aiguilles
  private readonly couvercle: Objet | undefined
  private readonly q0 = new Quaternion()
  /** 0 fermé, 1 ouvert à plat. */
  ouverture = 1

  constructor(T: Tableau, readonly id: string, minutes: number) {
    const de = (nom: string) => T.meubles.get(nom) ?? T.objets.get(nom)
    this.aiguilles = new Aiguilles(de(id)!, de(`${id}.heures`)!, de(`${id}.minutes`)!)
    this.aiguilles.chiffres()
    this.aiguilles.regler(minutes)
    this.couvercle = de(`${id}.couvercle`)
    if (this.couvercle) this.q0.copy(this.couvercle.racine.quaternion)
  }

  /** Écrit le mot dans le couvercle. */
  mot(renderer: WebGLRenderer, texte: string, s: Style, lignes = 5): void {
    ecrire(renderer, this.couvercle!, 'mot', texte, s, lignes)
  }

  /** Ouvre ou ferme le couvercle : `k` de 0 (fermé, sur le cadran) à 1 (ouvert à plat, le mot se lit). */
  ouvrir(k: number): void {
    this.ouverture = k
    this.couvercle?.racine.quaternion.copy(this.q0).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -(1 - k) * Math.PI))
  }
}
