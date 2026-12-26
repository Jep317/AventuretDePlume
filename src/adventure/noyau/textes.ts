import { indexOf } from './etat'
import type { Contexte, Defi, Etat, Histoire, Moment, VersionTexte } from './types'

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

/** Clé du texte gardé en toutes lettres dans la partie. */
export const wholeKey = (cle: string) => `${cle}#texte`

/** Le texte à montrer, sans rien changer : celui déjà montré s'il y en a un, sinon celui du palier. */
export function textToShow(h: Histoire, etat: Etat, defi: string, preferee: Version, objet?: string): { version: Version; texte: string } | null {
  const d = indexOf(h).defis.get(defi)
  if (!d) throw new Error(`Défi inconnu : ${defi}`)
  const o = perObject(d) ? objet : undefined
  const gardee = etat.textes[textKey(d, objet)] as Version | undefined
  // Un texte gardé en toutes lettres ne change plus, même si la fiche a été réécrite depuis.
  const entier = etat.textes[wholeKey(textKey(d, objet))]
  if (entier !== undefined) return { version: gardee && VERSIONS.includes(gardee) ? gardee : preferee, texte: entier }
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

/**
 * Garde dans la partie le texte lui-même, en toutes lettres (une lettre reçue
 * ne change plus). Rien n'est gardé tant que le texte n'est pas écrit. Modifie `etat`.
 */
export function freezeWhole(h: Histoire, etat: Etat, defi: string, preferee: Version) {
  const d = indexOf(h).defis.get(defi)
  if (!d) return
  const montre = textToShow(h, etat, defi, preferee)
  if (!montre) return
  etat.textes[textKey(d)] = montre.version
  etat.textes[wholeKey(textKey(d))] = montre.texte
}

// ─── Le mot dicté ───────────────────────────────────────────────────
const isDictation = (d: Defi | undefined): d is Defi => d?.attendu.type === 'ecrire-mot-dicte'

/** Les mots déjà dictés dans cette partie. */
const dictated = (h: Histoire, etat: Etat): string[] => h.defis.filter((d) => isDictation(d) && etat.textes[d.id] !== undefined).map((d) => etat.textes[d.id])

/**
 * Le mot que ce défi fait écrire : celui déjà dicté dans la partie s'il y en a
 * un (il ne change plus), sinon le moins sûr des mots de l'enfant qui n'a pas
 * encore été dicté, sinon le mot de secours du défi. `null` : le défi ne dicte rien, ou aucun mot n'est connu.
 */
export function wordToDictate(h: Histoire, etat: Etat, ctx: Contexte, defi: string): string | null {
  const d = indexOf(h).defis.get(defi)
  if (!isDictation(d)) return null
  const garde = etat.textes[d.id]
  if (garde !== undefined) return garde
  if (d.attendu.type === 'ecrire-mot-dicte' && d.attendu.impose) return d.attendu.parmi?.[0] ?? null
  // Un défi peut ne dicter que certains mots (ceux des dictées d'un colis).
  const parmi = d.attendu.type === 'ecrire-mot-dicte' ? d.attendu.parmi : undefined
  const mots = (ctx.dictables ?? []).filter((m) => !parmi || parmi.includes(m))
  const deja = dictated(h, etat)
  return mots.find((m) => !deja.includes(m)) ?? mots[0] ?? (d.attendu.type === 'ecrire-mot-dicte' ? d.attendu.secours : undefined) ?? null
}

/** Le mot déjà dicté pour ce défi dans cette partie (`null` : aucun). */
export function dictatedWord(h: Histoire, etat: Etat, defi: string): string | null {
  return isDictation(indexOf(h).defis.get(defi)) ? (etat.textes[defi] ?? null) : null
}

/** Note dans la partie le mot dicté (une fois pour toutes). Modifie `etat`. */
export function freezeDictation(h: Histoire, etat: Etat, ctx: Contexte, defi: string) {
  const mot = wordToDictate(h, etat, ctx, defi)
  if (mot !== null) etat.textes[defi] = mot
}

/** Un moment qui dicte un mot ne se joue que s'il y a un mot à dicter. */
export function canDictate(h: Histoire, etat: Etat, ctx: Contexte, m: Moment): boolean {
  if (ctx.dictables === undefined) return true
  return m.pas.every((p) => p.t !== 'defi' || !isDictation(indexOf(h).defis.get(p.defi)) || wordToDictate(h, etat, ctx, p.defi) !== null)
}
