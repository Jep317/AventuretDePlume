import type { CompanionId } from '../data/companions'
import type { Mood } from '../components/Plume'

/** La vie de la maison des compagnons : les places, ce que chacun aime, ce qu'on peut faire (écrans 2D et 3D). */
export type Activity = 'sleep' | 'read' | 'blocks' | 'window' | 'sofa' | 'fire' | 'snack' | 'cook' | 'swing' | 'water' | 'bubbles' | 'pond'

export interface Spot {
  id: Activity
  /** Pied du compagnon, dans le repère de la maison (1100 × 1110). */
  x: number
  y: number
  floor: 'up' | 'down' | 'garden'
  label: string
  /** Ce que dit le compagnon quand on le touche. */
  me: string
  mood?: Mood
}

export const SPOTS: Spot[] = [
  { id: 'sleep', x: 462, y: 556, floor: 'up', label: 'fait la sieste', me: 'Chut… je fais une petite sieste.', mood: 'joy' },
  { id: 'read', x: 625, y: 552, floor: 'up', label: 'lit un livre', me: 'Je lis une histoire passionnante !', mood: 'smile' },
  { id: 'blocks', x: 840, y: 556, floor: 'up', label: 'construit une tour', me: 'Je construis une très haute tour !', mood: 'smile' },
  { id: 'window', x: 1030, y: 556, floor: 'up', label: 'regarde par la fenêtre', me: 'Je regarde les oiseaux par la fenêtre.' },
  { id: 'sofa', x: 452, y: 798, floor: 'down', label: 'boit un chocolat chaud', me: 'Je bois un bon chocolat chaud.', mood: 'smile' },
  { id: 'fire', x: 572, y: 826, floor: 'down', label: 'se chauffe près du feu', me: 'Je me réchauffe près du feu.', mood: 'smile' },
  { id: 'snack', x: 850, y: 804, floor: 'down', label: 'goûte', me: 'C’est l’heure du goûter !', mood: 'smile' },
  { id: 'cook', x: 968, y: 826, floor: 'down', label: 'fait la cuisine', me: 'Je prépare une bonne soupe.' },
  { id: 'swing', x: 250, y: 772, floor: 'garden', label: 'fait de la balançoire', me: 'Youpi, la balançoire !', mood: 'joy' },
  { id: 'water', x: 300, y: 1080, floor: 'garden', label: 'arrose les fleurs', me: 'J’arrose les fleurs du jardin.' },
  { id: 'bubbles', x: 540, y: 1080, floor: 'garden', label: 'fait des bulles', me: 'Regarde mes bulles !', mood: 'smile' },
  { id: 'pond', x: 700, y: 1080, floor: 'garden', label: 'regarde les poissons', me: 'Je regarde les poissons du bassin.' },
]
export const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s])) as Record<Activity, Spot>

/** Ce que chaque compagnon aime : places plus probables, nourriture, jeu, action spéciale. */
export const LIKES: Record<CompanionId, { prefer: Activity[]; food: string; foodWord: string; ball: string; special: { icon: string; label: string; line: string } }> = {
  owl: {
    prefer: ['read', 'window'],
    food: '🍰',
    foodWord: 'Une part de gâteau aux noix, miam !',
    ball: 'Je l’attrape au vol !',
    special: { icon: '📖', label: 'Lire une histoire', line: 'Il était une fois une petite chouette qui adorait les mots.' },
  },
  dragon: {
    prefer: ['fire', 'cook'],
    food: '🫑',
    foodWord: 'Des poivrons ! C’est mon régal.',
    ball: 'Hop, un coup de queue !',
    special: { icon: '🔥', label: 'Souffler une flamme', line: 'Fffff ! Une toute petite flamme, pour réchauffer la maison.' },
  },
  robot: {
    prefer: ['blocks', 'window'],
    food: '🛢️',
    foodWord: 'Un peu d’huile… Je brille comme un sou neuf !',
    ball: 'Balle détectée. Attrapée !',
    special: { icon: '🔋', label: 'Se recharger', line: 'Recharge en cours… Batterie pleine ! Bip bip !' },
  },
  dino: {
    prefer: ['water', 'snack'],
    food: '🌿',
    foodWord: 'Des fougères toutes fraîches, merci !',
    ball: 'Je la pousse avec mes cornes !',
    special: { icon: '🥕', label: 'Creuser au potager', line: 'Regarde ce que j’ai trouvé : une carotte géante !' },
  },
  fox: {
    prefer: ['pond', 'swing'],
    food: '🍎',
    foodWord: 'Une pomme bien croquante, merci !',
    ball: 'Je saute très haut !',
    special: { icon: '🐚', label: 'Chercher un trésor', line: 'J’ai creusé… et j’ai trouvé un joli coquillage !' },
  },
  robin: {
    prefer: ['window', 'swing'],
    food: '🫐',
    foodWord: 'Des baies toutes rondes, cui cui, merci !',
    ball: 'Je la renvoie d’un coup d’aile !',
    special: { icon: '🎵', label: 'Chanter une chanson', line: 'Cui cui cui ! Je te chante ma plus jolie chanson.' },
  },
  rabbit: {
    prefer: ['water', 'snack'],
    food: '🥕',
    foodWord: 'Une carotte bien croquante, mon régal !',
    ball: 'Je bondis pour l’attraper !',
    special: { icon: '🐾', label: 'Faire de grands bonds', line: 'Boing, boing ! Regarde comme je saute haut !' },
  },
  unicorn: {
    prefer: ['bubbles', 'pond'],
    food: '🍓',
    foodWord: 'Des fraises sucrées, merci !',
    ball: 'Je la fais rebondir avec ma corne !',
    special: { icon: '🌈', label: 'Faire un arc-en-ciel', line: 'Et hop, des paillettes… et voilà un arc-en-ciel !' },
  },
}

/** Aperçu (build avec VITE_HOUSE_PREVIEW) : tous les compagnons, des cœurs, boutons d'essai. */
export const PREVIEW = !!import.meta.env.VITE_HOUSE_PREVIEW

/** Tire une place pour chaque compagnon : jamais la même que la fois d'avant, préférences, nuit. */
export function shuffle(who: CompanionId[], last: Partial<Record<CompanionId, Activity>>, night: boolean): Record<string, Activity> {
  const free = new Set<Activity>(SPOTS.map((s) => s.id))
  const out: Record<string, Activity> = {}
  const order = [...who].sort(() => Math.random() - 0.5)
  for (const c of order) {
    const cands = [...free].filter((a) => a !== last[c])
    const weight = (a: Activity) => {
      let w = 1
      if (LIKES[c].prefer.includes(a)) w *= 3
      if (night) {
        if (a === 'sleep') w *= 5
        else if (SPOT_BY_ID[a].floor === 'up') w *= 2
        else if (SPOT_BY_ID[a].floor === 'garden') w *= 0.1
      }
      return w
    }
    const total = cands.reduce((t, a) => t + weight(a), 0)
    let r = Math.random() * total
    let pick = cands[0]
    for (const a of cands) {
      r -= weight(a)
      if (r <= 0) {
        pick = a
        break
      }
    }
    out[c] = pick
    free.delete(pick)
  }
  return out
}

/** Action selon l'endroit (1 cœur) : elle relance l'animation de la place, en plus fort. */
export const HERE: Record<Activity, { icon: string; label: string; line: string }> = {
  sleep: { icon: '🌙', label: 'Border', line: 'Merci… bonne nuit. Fais de beaux rêves !' },
  read: { icon: '📖', label: 'Tourner la page', line: 'Et le petit dragon trouva enfin le trésor caché sous la lune.' },
  blocks: { icon: '🧱', label: 'Construire plus haut', line: 'Encore un cube… Regarde comme elle est haute !' },
  window: { icon: '👋', label: 'Faire coucou', line: 'Coucou les oiseaux ! Ils me répondent, tu as vu ?' },
  sofa: { icon: '☕', label: 'Resservir du chocolat', line: 'Encore un peu de chocolat chaud ? Oh oui, merci !' },
  fire: { icon: '🪵', label: 'Ajouter une bûche', line: 'Le feu crépite ! Il fait bien chaud maintenant.' },
  snack: { icon: '🍪', label: 'Donner un biscuit', line: 'Un biscuit au chocolat ! Mon préféré.' },
  cook: { icon: '🥄', label: 'Goûter la soupe', line: 'Mmm… il manque juste une pincée de sel. Parfait !' },
  swing: { icon: '🤲', label: 'Pousser la balançoire', line: 'Plus haut, plus haut ! Youpi, je vole !' },
  water: { icon: '💧', label: 'Arroser encore', line: 'Les fleurs ont bien bu, regarde comme elles se redressent !' },
  bubbles: { icon: '🫧', label: 'Une bulle géante', line: 'Oh, une bulle énorme ! Elle s’envole jusqu’au toit.' },
  pond: { icon: '🐟', label: 'Nourrir les poissons', line: 'Petits poissons, venez manger ! Ils sautent de joie !' },
}

export const PLANTS = [
  { kind: 'tournesol', name: 'un tournesol géant' },
  { kind: 'citrouille', name: 'une citrouille énorme' },
  { kind: 'fraisier', name: 'des fraises toutes rouges' },
  { kind: 'arc', name: 'une fleur arc-en-ciel' },
]

export const PLANT_ICON: Record<string, string> = { tournesol: '🌻', citrouille: '🎃', fraisier: '🍓', arc: '🌈' }
