// Le héros de la partie : Plume, ou la mascotte choisie au vestiaire (une aventure par mascotte, choix de Jérémie).
// Dans les tableaux, 'plume' est un RÔLE (celui que l'enfant joue) : les scènes, les places, les gestes et le moteur
// continuent de dire 'plume'. Seul le modèle change, ici, quand le tableau le charge (src/tableau.ts) et l'habille
// (src/rendu.ts). C'est possible parce que les mascottes ont le gabarit de Plume (atelier/personnages/mascotte.py).
// Le choix se lit dans l'adresse (`#heros=pistache`), celle de la page ou d'une page qui l'enchaîne (jouer, montagne,
// nuit : des cadres dans des cadres) ; sinon c'est le compagnon choisi au vestiaire du jeu (sa sauvegarde, `plume.save`,
// lue sans jamais y écrire). `#heros=plume` force Plume. Les modèles des mascottes ne sont pas dans les pages : `mascottes/`, à côté
// d'elles (outils/mascottes.ts), et seule celle qui joue est chargée.
import type { Ressources } from './tableau'

export const ROLE = 'plume'
/** Modèle 3D → nom dit et écrit. */
export const MASCOTTES: Record<string, string> = {
  pistache: 'Pistache', boulon: 'Boulon', gribouille: 'Gribouille', roussette: 'Roussette', rubis: 'Rubis', caramel: 'Caramel', paillette: 'Paillette',
}

/** Modèle 3D → identifiant du compagnon dans le jeu (src/data/companions.ts). */
export const COMPAGNONS: Record<string, string> = {
  plume: 'owl', pistache: 'dragon', boulon: 'robot', gribouille: 'dino', roussette: 'fox', rubis: 'robin', caramel: 'rabbit', paillette: 'unicorn',
}
/** La sauvegarde du jeu, en lecture ; {} si elle manque ou ne se lit pas. */
export function sauvegardeDuJeu(): { companion?: string; equipped?: unknown; outfits?: Record<string, unknown>; progress?: unknown } {
  try { return JSON.parse(localStorage.getItem('plume.save') ?? '{}') ?? {} } catch { return {} }
}
/** Le compagnon choisi au vestiaire du jeu. */
function duVestiaire(): string {
  const c = sauvegardeDuJeu().companion
  return Object.keys(COMPAGNONS).find((m) => COMPAGNONS[m] === c) ?? ROLE
}

function choisi(): string {
  if (typeof window === 'undefined') {                    // le contrôle sans navigateur : HEROS=pistache npx tsx outils/controle.ts …
    // Le jeu des exercices compile aussi ce fichier, sans les types de Node.
    const h = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.HEROS ?? ROLE
    return h in MASCOTTES ? h : ROLE
  }
  try {
    for (let w: Window = window; ; w = w.parent) {
      const h = new URLSearchParams(w.location.hash.slice(1)).get('heros')
      if (h) return h in MASCOTTES ? h : ROLE
      if (w === w.parent) return duVestiaire()
    }
  } catch { return duVestiaire() }                          // la page du dessus est d'un autre site
}
export const HEROS = choisi()
export const NOM_HEROS = MASCOTTES[HEROS] ?? 'Plume'

/** Qui a des ailes à lui, et s'envole pour se déplacer (src/envolee.ts). Les autres sautillent, sauf équipés pour voler. */
export const AILES = new Set(['plume', 'margot', 'pistache', 'rubis'])

/** Le modèle qui joue ce rôle : la mascotte à la place de Plume, les autres inchangés. */
export const modeleDe = (modele: string): string => (modele === ROLE ? HEROS : modele)
/** Une pièce taillée pour `pour` va-t-elle à `qui` ? Celles de Plume vont aux mascottes (même gabarit). */
export const vaA = (pour: string, qui: string): boolean => pour === qui || (pour === ROLE && qui in MASCOTTES)
/** L'image d'une mascotte (null : celle de la page). */
export const imageDuHeros = (modele: string): string | null => (modele in MASCOTTES ? `mascottes/${modele}.webp` : null)

async function fichier(nom: string): Promise<Response> {
  const r = await fetch('mascottes/' + nom)
  if (!r.ok) throw new Error(`mascottes/${nom} manque à côté de la page (outils/mascottes.ts)`)
  return r
}
/** D'où viennent la fiche et le modèle d'un personnage : de la page, ou de `mascottes/`. */
export const sourceDe = (modele: string, res: Ressources): Ressources =>
  typeof window !== 'undefined' && modele in MASCOTTES && modele === HEROS
    ? { glb: async () => (await fichier(modele + '.glb')).arrayBuffer(), fiche: async () => (await fichier(modele + '.json')).json() }
    : res
