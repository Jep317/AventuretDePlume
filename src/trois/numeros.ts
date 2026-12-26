import type { Numero } from './acteur'
import { choisirVolte, V, type Equipement } from './voltes'
import { cloche, elastique, pas, plateau, ressort, saut } from './pose'

/**
 * Les numéros communs à toutes les mascottes : les réactions pendant les exercices, et les briques des scènes
 * de la maison. Chacun part de la pose debout et y revient.
 */
const TOUR = Math.PI * 2
const balance = (t: number, v: number) => Math.sin(t * v)

export const N = {
  /** Un grand saut, bras en l'air. */
  saute: {
    duree: 1.15,
    pose(p, t) {
      const u = saut(p, t, 0, 0.75, 0.24)
      p.bras({ cote: 2.2, pli: 0.2 }, plateau(t, 0.12, 0.3, 0.75, 1.1))
      p.jambes.L = p.jambes.R = 0.5 * cloche(u, 0.05, 0.95)
      p.joie(1)
    },
    moments: [[0.75, (a) => a.effets?.jeter('fumee', a.racine.position.clone(), { n: 4, taille: 0.1 })]],
  },
  /** Un petit bond de pierre en pierre (la carte le déplace pendant ce temps). */
  bond: {
    duree: 0.5,
    pose(p, t) {
      p.q = -0.16 * plateau(t, 0, 0.05, 0.06, 0.1) + 0.14 * cloche(t, 0.06, 0.3) - 0.2 * cloche(t, 0.38, 0.5)
      p.bras({ cote: 1.7 }, plateau(t, 0.04, 0.14, 0.36, 0.5))
      p.jambes.L = 0.7 * cloche(t, 0.08, 0.42)
      p.jambes.R = -0.5 * cloche(t, 0.08, 0.42)
      p.oreilles = 0.35 * cloche(t, 0.05, 0.45)
      p.joie(1)
    },
  },
  /** Un salto arrière, et il en est tout étonné. */
  salto: {
    duree: 1.7,
    pose(p, t) {
      const u = saut(p, t, 0.05, 1.0, 0.3)
      p.rx = -TOUR * pas(u, 0.08, 0.92)
      p.bras({ avant: 1.4, pli: 0.6 }, cloche(u, 0, 1))
      p.jambes.L = p.jambes.R = 0.9 * cloche(u, 0.05, 0.95)
      p.bras({ cote: 2.3 }, plateau(t, 1.05, 1.2, 1.5, 1.7))
      p.humeur = t < 1 ? { surpris: 0.7 } : { content: 1 }
    },
    moments: [[1.0, (a) => a.effets?.jeter('etoile', a.os('head'), { n: 8 })]],
  },
  /** Une toupie : il tourne si vite qu'il en a la tête qui tourne. */
  toupie: {
    duree: 2.3,
    pose(p, t) {
      const u = pas(t, 0.15, 1.25)
      p.ry = TOUR * 3 * u
      p.y = 0.06 * plateau(t, 0.2, 0.4, 1, 1.2)
      p.q = 0.1 * plateau(t, 0.2, 0.5, 1, 1.2)
      p.bras({ cote: 1.3 }, plateau(t, 0.1, 0.4, 1.0, 1.4))
      // étourdi : il chavire, puis se reprend
      const k = plateau(t, 1.2, 1.35, 2.0, 2.25)
      p.rz = 0.16 * k * balance(t - 1.2, 7)
      p.tete.z = 0.3 * k * balance(t - 1.35, 7)
      p.oreilles = 0.4 * u * (1 - pas(t, 1.2, 1.5))
      p.humeur = t < 1.3 ? { content: 1 } : { surpris: 0.4 * k, content: 1 - k }
      p.yeux = 0.35 * k
    },
    moments: [[1.25, (a) => a.effets?.jeter('spirale', a.os('head').setY(a.os('head').y + 0.35), { n: 3 })]],
  },
  /** La danse : hanches à gauche, à droite, les bras qui moulinent. */
  danse: {
    duree: 2.6,
    pose(p, t) {
      danser(p, t, plateau(t, 0, 0.2, 2.3, 2.6))
    },
    moments: [[0.4, (a) => a.effets?.jeter('note', a.os('head'), { n: 2 })], [1.3, (a) => a.effets?.jeter('note', a.os('head'), { n: 2 })]],
  },
  /** Il applaudit en sautillant. */
  applaudit: {
    duree: 1.6,
    pose(p, t) {
      const w = plateau(t, 0, 0.2, 1.35, 1.6)
      const c = Math.abs(Math.sin(t * 13))
      p.y = 0.05 * Math.abs(Math.sin(t * 9)) * w
      p.q = -0.05 * Math.cos(t * 18) * w
      p.bras({ avant: 1.25, pli: 0.75 + 0.35 * c }, w)
      p.tete.z = 0.12 * balance(t, 9) * w
      p.joie(1)
    },
  },
  /** « Allez, tu vas y arriver ! » : le poing, deux fois. */
  encourage: {
    duree: 1.7,
    pose(p, t) {
      const w = plateau(t, 0, 0.18, 1.4, 1.7)
      const c = cloche(t, 0.2, 0.65) + cloche(t, 0.7, 1.15)
      p.R.avant = 1.5 * w
      p.R.cote = 0.8 * c
      p.R.pli = (1.5 - 0.9 * c) * w
      p.q = 0.07 * c
      p.y = 0.035 * c
      p.buste.y = -0.15 * w
      p.humeur = { content: 0.8 * w }
    },
  },
  /** Raté : tout se dégonfle, un gros soupir, puis il relève la tête. */
  soupir: {
    duree: 2.4,
    pose(p, t) {
      const w = plateau(t, 0.45, 0.9, 1.7, 2.3)
      p.q = 0.07 * cloche(t, 0, 0.5) - 0.13 * w
      p.large = 0.03 * w
      p.tete.x = -0.15 * cloche(t, 0, 0.5) + 0.38 * w
      p.buste.x = 0.12 * w
      p.oreilles = -0.55 * w
      p.bout = 1.1 * w
      p.queue.x = -0.4 * w
      p.bras({ avant: 0.25 }, w)
      p.bouche = 0.35 * cloche(t, 0.5, 1.4)
      p.humeur = { triste: Math.max(w, 0.2) }
    },
    moments: [[0.7, (a) => a.effets?.jeter('fumee', a.gueule(), { n: 2, v: [0.2, -0.05, 0.4], large: 0.06, taille: 0.09 })]],
  },
  /** Il sursaute, les bras écartés, et retombe en tremblant. */
  sursaut: {
    duree: 1.3,
    pose(p, t) {
      p.y = 0.14 * cloche(t, 0.02, 0.36)
      p.q = 0.28 * cloche(t, 0, 0.36) - 0.2 * cloche(t, 0.36, 0.55) + 0.07 * ressort(t, 0.5, 24, 6)
      p.bras({ cote: 1.5 }, plateau(t, 0, 0.08, 0.6, 1.1))
      p.jambes.L = 0.6 * cloche(t, 0.02, 0.36)
      p.jambes.R = -0.4 * cloche(t, 0.02, 0.36)
      p.oreilles = 0.5 * plateau(t, 0, 0.08, 0.6, 1.1)
      p.bout = -0.5 * plateau(t, 0, 0.08, 0.6, 1.1)
      p.humeur = { surpris: 1 }
    },
  },
  /** Il fait coucou de toute l'aile. */
  coucou: {
    duree: 1.8,
    pose(p, t) {
      const w = plateau(t, 0, 0.22, 1.45, 1.8)
      p.R.cote = (2.0 + 0.3 * balance(t, 13)) * w
      p.R.pli = 0.35 * w
      p.rz = -0.07 * w * balance(t, 6.5)
      p.tete.z = 0.14 * w
      p.joie(w)
    },
  },
  /** Il réfléchit : la tête penche, le pied bat, un doigt au menton. */
  reflechit: {
    duree: 2.8,
    pose(p, t) {
      const w = plateau(t, 0, 0.35, 2.4, 2.8)
      p.R.avant = 1.25 * w
      p.R.pli = 1.75 * w
      p.R.cote = -0.1 * w
      p.L.avant = 0.5 * w
      p.L.pli = 1.3 * w
      p.tete.z = 0.2 * w + 0.05 * balance(t, 3) * w
      p.tete.x = -0.1 * w
      p.q = 0.012 * Math.abs(balance(t, 6)) * w
      p.humeur = { surpris: 0.25 * w }
    },
  },
  /** Il écoute : l'aile en cornet, tout le corps penché. */
  ecoute: {
    duree: 1.9,
    pose(p, t) {
      const w = plateau(t, 0, 0.25, 1.5, 1.9)
      p.R.cote = 1.7 * w
      p.R.pli = 1.5 * w
      p.rz = -0.13 * w
      p.tete.z = -0.16 * w
      p.oreilles = 0.3 * w
      p.bout = -0.3 * w
      p.humeur = { surpris: 0.2 * w, content: 0.3 * w }
    },
  },
  /** Il rit aux éclats, plié en deux, en tapant du pied. */
  rit: {
    duree: 1.9,
    pose(p, t) {
      const w = plateau(t, 0, 0.2, 1.5, 1.9)
      const c = Math.abs(balance(t, 11))
      p.buste.x = (0.18 + 0.1 * c) * w
      p.tete.x = (-0.25 + 0.2 * c) * w
      p.y = 0.025 * c * w
      p.q = (-0.05 + 0.06 * c) * w
      p.bras({ avant: 0.75, pli: 1.2 }, w)
      p.bouche = (0.5 + 0.5 * c) * w
      p.yeux = 0.75 * w
      p.oreilles = 0.2 * balance(t, 22) * w
      p.joie(1)
    },
  },
  /** Le câlin : il ouvre grand les bras, bondit vers nous et s'écrase contre la vitre, tout plat. */
  calin: {
    duree: 3.9,
    pose(p, t) {
      const pret = plateau(t, 0, 0.3, 0.55, 0.7)
      p.bras({ cote: 1.4 }, plateau(t, 0.05, 0.35, 3.2, 3.7))
      p.accroupi = 0.8 * plateau(t, 0.35, 0.55, 0.6, 0.72)
      p.q = 0.05 * pret
      const vol = pas(t, 0.6, 0.95)
      const retour = pas(t, 3.1, 3.55)
      const la = vol * (1 - retour)
      p.z = CONTRE.z * la
      p.y = CONTRE.y * la + 0.18 * cloche(t, 0.6, 0.95) + 0.12 * cloche(t, 3.1, 3.55)
      // contre la vitre : écrasé, puis il glisse lentement, la joue collée, et frotte
      const colle = plateau(t, 0.93, 1.02, 2.95, 3.12)
      const glisse = pas(t, 1.5, 2.95)
      p.large += 0.24 * colle + 0.1 * ressort(t, 1.0, 20, 6) * colle
      p.y -= 0.12 * glisse * colle
      p.q += (-0.16 + 0.2 * glisse) * colle + 0.2 * cloche(t, 0.6, 0.93)
      p.rz = 0.1 * balance(t - 1, 5) * colle
      p.tete.z = 0.2 * colle * Math.sin((t - 1) * 5)
      p.jambes.L = p.jambes.R = 0.4 * colle
      p.yeux = colle
      p.humeur = { content: 1 }
      p.q -= 0.2 * cloche(t, 3.5, 3.7)
    },
    moments: [
      [0.98, (a) => a.effets?.jeter('coeur', a.os('head'), { n: 10, large: 0.7, taille: 0.1 })],
      [1.9, (a) => a.effets?.jeter('coeur', a.os('head'), { n: 5, taille: 0.09 })],
      [2.6, (a) => a.effets?.jeter('coeur', a.os('head'), { n: 5, taille: 0.09 })],
    ],
  },
} satisfies Record<string, Numero>

/** Où est la vitre pour le câlin (réglé par la scène : devant la caméra). */
export const CONTRE = { z: 1.1, y: 0.1 }

/** La danse, à garder aussi longtemps qu'on veut (la fête). */
export function danser(p: Parameters<Numero['pose']>[0], t: number, w: number, style = 0): void {
  const v = 6.6
  const s = Math.sin(t * v)
  const c = Math.abs(Math.cos(t * v))
  p.x += 0.05 * s * w
  p.rz += -0.13 * s * w
  p.buste.z += 0.22 * s * w
  p.tete.z += -0.25 * s * w
  p.q += (0.05 - 0.1 * c) * w
  p.y += 0.035 * (1 - c) * w
  p.queue.y += 0.6 * s * w
  p.oreilles += 0.25 * Math.sin(t * v * 2) * w
  p.bout += 0.5 * Math.sin(t * v * 2 - 1) * w
  p.ailes += 0.5 * Math.sin(t * v * 2) * w
  p.joie(w)
  if (style % 4 === 0) {
    p.L.cote += (1.2 + 1.0 * s) * w
    p.R.cote += (1.2 - 1.0 * s) * w
    p.bras({ pli: 0.4 }, w)
  } else if (style % 4 === 1) {
    // le moulinet
    p.L.avant += (1.3 + 0.5 * Math.sin(t * v * 2)) * w
    p.R.avant += (1.3 - 0.5 * Math.sin(t * v * 2)) * w
    p.bras({ pli: 1.2 }, w)
  } else if (style % 4 === 2) {
    // le doigt en l'air, à droite, à gauche
    const g = Math.sin(t * v * 0.5) > 0
    ;(g ? p.L : p.R).cote += 2.3 * w
    ;(g ? p.R : p.L).cote += 0.4 * w
    ;(g ? p.R : p.L).pli += 1.4 * w
  } else {
    // il tourne sur lui-même tous les deux temps
    p.ry += TOUR * elastique((t * v) / (TOUR * 2) % 1, 0, 0.6) * w
    p.bras({ cote: 1.6 }, w)
  }
}

export type NomNumero = keyof typeof N
/** Une joie sur deux passe par une volte quand il a quelque chose à montrer dans le dos ou sur la tête, une sur trois sinon. */
const joyeuse = (e: Equipement): Numero | null => (Math.random() < (e.dos || e.chapeau ? 0.5 : 0.34) ? V[choisirVolte(e, null)] : null)
const auHasard = <T,>(l: T[]): T => l[Math.floor(Math.random() * l.length)]
/** La réaction à une humeur du jeu (les six humeurs du dessin 2D). */
export function reaction(mood: string, e: Equipement): Numero | null {
  switch (mood) {
    case 'joy': return joyeuse(e) ?? N[auHasard(['saute', 'salto', 'toupie', 'danse', 'applaudit'] as const)]
    case 'encourage': return N.encourage
    case 'surprised': return N.sursaut
    case 'sad': return N.soupir
    case 'smile': return N[auHasard(['applaudit', 'coucou', 'saute'] as const)]
    default: return N[auHasard(['ecoute', 'reflechit'] as const)]
  }
}
/** Ce que l'humeur laisse sur le visage. */
export const VISAGE: Record<string, Record<string, number>> = {
  neutral: { neutre: 1 }, smile: { content: 0.45 }, joy: { content: 0.9 }, encourage: { content: 0.6 }, surprised: { surpris: 0.8 }, sad: { triste: 0.8 },
}
