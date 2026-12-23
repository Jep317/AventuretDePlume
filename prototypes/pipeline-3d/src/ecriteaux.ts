// Ce qui est écrit dans le village, posé sur les étiquettes que l'atelier déclare (o.etiquette) : jamais peint.
// Né dans la page du village (lot H : noms des boîtes, enseignes, bras du poteau), commun depuis la tournée jouable
// (lot J, deuxième usage). Les mots viennent des fiches : les cases de l'élément « boites-aux-lettres » (les noms des
// habitants) et ECRITEAUX (monde.ts : enseignes et bras du poteau), en lettres d'imprimerie.
import { BoxGeometry, Mesh, MeshStandardMaterial, type WebGLRenderer } from 'three'
import { ECRITEAUX, ELEMENTS } from '../../../src/adventure/histoire/monde'
import { plaque, poser } from './etiquette'
import type { Objet } from './tableau'

/** Les façades de la place et le lieu dont elles portent le nom ; sa couleur de fond (null : peint sur le bandeau). */
const FACADES: Record<string, [string, string | null, string]> = {
  'facade.poste': ['village.poste', '#3E7DB8', '#FBF6EC'],
  'facade.auberge': ['auberge', '#2F6B5A', '#FBF6EC'],
  'facade.theatre': ['village.theatre', null, '#FFF3D2'],
  'facade.boulangerie': ['village.boulangerie', null, '#5A3418'],
}
/** Les bras du poteau (étiquettes « <bras>.avant|arriere ») et le lieu où ils mènent. */
const BRAS: Record<string, string> = { port: 'port.quai', rue: 'village.rue-de-mirabou', moulin: 'riviere.rive-ouest' }

/** Écrit (ou réécrit) l'enseigne d'une façade : ce que l'enfant a ajouté la remplace (jeu annexe 4). */
function nommer(renderer: WebGLRenderer, o: Objet, texte: string, encre: string, fond: string | null): void {
  const e = o.fiche.etiquettes!.find((x) => x.nom === 'enseigne')!
  o.racine.getObjectByName('enseigne')?.removeFromParent()
  const p = poser(plaque(renderer, texte, 'Andika', e.largeur, e.hauteur, encre, fond), e, 0.002)
  p.name = 'enseigne'
  o.racine.add(p)
}
/** Le nouveau nom d'une maison de la place (« facade.auberge ») ; `o` : ce meuble-là, ou le même dans un autre lieu. */
export function renommer(renderer: WebGLRenderer, id: string, o: Objet | undefined, texte: string): void {
  if (o) nommer(renderer, o, texte, FACADES[id][2], FACADES[id][1])
}

/** La planchette derrière le nom d'une boîte : un écriteau cloué sur sa face, qui la dépasse un peu. */
const BOIS = new MeshStandardMaterial({ color: '#7A5A3A', roughness: 0.85 })
function planchette(l: number, h: number, [x, y, z]: number[]): Mesh {
  const m = new Mesh(new BoxGeometry(l + 0.016, h + 0.016, 0.014), BOIS)
  m.position.set(x, y, z - 0.007)
  m.castShadow = m.receiveShadow = true
  return m
}

/** Écrit sur les meubles d'un lieu ce que les fiches disent (`meuble(id)` : le meuble de ce nom dans le lieu). */
export function ecrire(renderer: WebGLRenderer, meuble: (id: string) => Objet | undefined): void {
  const cases = ELEMENTS.find((e) => e.id === 'boites-aux-lettres')?.cases ?? [], noms = cases.flatMap((c) => c.etiquette ?? [])
  for (const c of cases) {
    const b = meuble(`boite.${c.id}`), e = b?.fiche.etiquettes?.find((x) => x.nom === 'nom')
    if (!b || !e || !c.etiquette) continue          // la sixième boîte n'a pas de nom : pas d'écriteau vide
    b.racine.add(poser(plaque(renderer, c.etiquette, 'Andika', e.largeur, e.hauteur, '#2A1E14', '#F3E6C8', 1, undefined, noms), e), planchette(e.largeur, e.hauteur, e.centre))
  }
  for (const [id, [lieu, fond, encre]] of Object.entries(FACADES)) {
    const o = meuble(id), e = o?.fiche.etiquettes?.find((x) => x.nom === 'enseigne')
    if (o && e && ECRITEAUX[lieu]) nommer(renderer, o, ECRITEAUX[lieu], encre, fond)
  }
  const poteau = meuble('poteau')
  for (const e of poteau?.fiche.etiquettes ?? []) {
    const mot = ECRITEAUX[BRAS[e.nom.split('.')[0]]]
    if (mot) poteau!.racine.add(poser(plaque(renderer, mot, 'Andika', e.largeur, e.hauteur, '#3A2A1A', null), e, 0.002))
  }
}
