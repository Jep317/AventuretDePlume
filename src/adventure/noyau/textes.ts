import { indexOf } from './etat'
import type { Defi, Etat, Histoire, VersionTexte } from './types'

/**
 * Les textes à lire : trois versions (courte, moyenne, longue) qui disent les
 * mêmes faits. La version montrée la première fois est gardée dans la partie :
 * un texte déjà lu ne change plus, même si l'enfant progresse entre-temps.
 */
export type Version = 'P1' | 'P3' | 'P5'
export const VERSIONS: Version[] = ['P1', 'P3', 'P5']

const textIn = (v: VersionTexte | undefined, objet?: string): string | undefined => (objet !== undefined && v?.parObjet ? v.parObjet[objet] : v?.texte)

/** Le défi a-t-il un texte par objet ? */
const perObject = (d: Defi) => VERSIONS.some((v) => d.versions[v]?.parObjet)

/** Clé du texte dans la partie : le défi, ou le défi et l'objet quand chaque objet a son texte. */
export const textKey = (d: Defi, objet?: string) => (objet !== undefined && perObject(d) ? `${d.id}/${objet}` : d.id)

/**
 * La version à montrer : la préférée si son texte est écrit ; sinon la plus
 * proche qui l'est, d'abord plus courte (jamais trop dur), puis plus longue.
 * `null` : aucun texte n'est encore écrit.
 */
export function chooseVersion(d: Defi, preferee: Version, objet?: string): Version | null {
  const o = perObject(d) ? objet : undefined
  const i = VERSIONS.indexOf(preferee)
  const ordre = [...VERSIONS.slice(0, i + 1).reverse(), ...VERSIONS.slice(i + 1)]
  return ordre.find((v) => textIn(d.versions[v], o) !== undefined) ?? null
}

/** Le texte à montrer, sans rien changer : celui déjà montré s'il y en a un, sinon celui du palier. */
export function textToShow(h: Histoire, etat: Etat, defi: string, preferee: Version, objet?: string): { version: Version; texte: string } | null {
  const d = indexOf(h).defis.get(defi)
  if (!d) throw new Error(`Défi inconnu : ${defi}`)
  const o = perObject(d) ? objet : undefined
  const gardee = etat.textes[textKey(d, objet)] as Version | undefined
  const version = gardee && textIn(d.versions[gardee], o) !== undefined ? gardee : chooseVersion(d, preferee, objet)
  const texte = version ? textIn(d.versions[version], o) : undefined
  return version && texte !== undefined ? { version, texte } : null
}

/** Note dans la partie la version montrée (une fois pour toutes). Modifie `etat`. */
export function freezeText(h: Histoire, etat: Etat, defi: string, preferee: Version, objet?: string) {
  const d = indexOf(h).defis.get(defi)
  if (!d) return
  const montre = textToShow(h, etat, defi, preferee, objet)
  if (montre) etat.textes[textKey(d, objet)] = montre.version
}
