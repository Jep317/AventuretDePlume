// Les constellations d'Anatole (jeu annexe 7) : un mot des dictées, une figure. Commun au jeu (src/etoiles.ts, qui
// fait relier les étoiles) et au ciel des pages 3D (src/constellations.ts, qui les fait briller la nuit).
// Repère d'une figure : 200 × 100, y vers le bas (comme un SVG). `points` : une étoile par lettre, dans l'ordre du mot,
// posée sur le dessin ; deux étoiles sont toujours à 23 au moins l'une de l'autre (un doigt sur un téléphone).
// `pieges` : trois lettres en plus dans le ciel (celles qu'on confond dans ce mot). `traits` : le dessin (chemins SVG),
// qui n'apparaît qu'une fois le mot réussi. Ajouter une figure : une ligne ici, sa réplique dans etoiles.textes.ts.
export interface Figure { mot: string; points: [number, number][]; pieges: [string, string, string]; traits: string[] }

export const LARGE = 200, HAUT = 100

export const FIGURES: readonly Figure[] = [
  {
    mot: 'fleur', pieges: ['e', 'o', 'a'],
    points: [[100, 94], [100, 62], [73, 38], [100, 10], [127, 38]],
    traits: [
      'M100 94C98 82 100 72 100 50', 'M100 84C112 84 124 76 126 66C112 66 102 72 100 84', 'M100 78C90 78 78 72 75 62C88 62 98 68 100 78',
      'M100 27C88 20 90 4 100 4C110 4 112 20 100 27', 'M108 32C112 18 128 18 131 28C134 38 118 44 108 38', 'M92 32C88 18 72 18 69 28C66 38 82 44 92 38',
      'M106 42C120 44 124 56 114 60C104 62 98 52 101 44', 'M94 42C80 44 76 56 86 60C94 62 101 52 99 44', 'M91 35a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    ],
  },
  {
    mot: 'bateau', pieges: ['o', 'p', 'd'],
    points: [[36, 64], [60, 90], [140, 90], [164, 64], [104, 60], [104, 8]],
    traits: ['M36 64H164L140 90H60Z', 'M104 64V8', 'M98 14V56H56C76 46 92 32 98 14', 'M110 22C120 34 134 48 148 56H110Z', 'M104 8L118 12L104 16', 'M22 96q9 -7 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0'],
  },
  {
    mot: 'cheval', pieges: ['j', 'o', 'f'],
    points: [[28, 56], [52, 34], [58, 92], [116, 92], [120, 38], [158, 18]],
    traits: [
      'M52 34C72 30 98 40 120 34C128 26 134 14 144 8L147 2L151 8C156 12 160 16 168 24C170 29 166 33 161 31C154 30 149 30 146 34C142 46 136 56 126 62C124 72 124 82 122 92H112C113 82 112 74 108 66C96 70 84 70 74 66C72 74 68 82 66 92H54C57 80 54 70 50 62C44 54 44 42 52 34Z',
      'M52 34C36 30 24 40 26 66C34 58 36 50 48 48', 'M144 8C132 10 122 20 118 34', 'M154 15h0.1', 'M100 67C98 76 102 84 98 92', 'M82 68C82 76 78 84 80 92',
    ],
  },
  {
    mot: 'ballon', pieges: ['e', 'd', 'm'],
    points: [[100, 95], [100, 68], [70, 42], [84, 12], [118, 12], [130, 42]],
    traits: ['M100 62C80 60 68 46 68 32C68 14 82 4 100 4C118 4 132 14 132 32C132 46 120 60 100 62Z', 'M100 62L94 70H106Z', 'M100 70C92 78 108 86 100 95', 'M82 30C82 22 88 15 96 14'],
  },
  {
    mot: 'chien', pieges: ['s', 'a', 'm'],
    points: [[34, 20], [54, 42], [60, 92], [122, 92], [152, 34]],
    traits: [
      'M54 42C74 38 98 42 116 40C120 28 126 18 138 16C146 14 152 18 154 26L166 30C170 36 166 42 158 42C150 42 144 44 140 50C138 58 134 62 130 66C128 76 128 84 128 92H116C117 84 116 76 112 68C98 70 84 70 74 66C72 76 68 84 66 92H54C56 80 54 70 50 62C46 54 48 46 54 42Z',
      'M54 42C42 40 34 32 34 20C28 30 34 46 49 50', 'M136 17C126 18 122 30 126 42C134 42 140 32 138 20', 'M147 26h0.1', 'M165 31h0.1',
    ],
  },
  {
    mot: 'cadeau', pieges: ['o', 'q', 't'],
    points: [[60, 92], [56, 44], [100, 12], [144, 44], [140, 92], [100, 66]],
    traits: ['M60 54V92H140V54', 'M54 38H146V54H54Z', 'M92 38V92', 'M108 38V92', 'M100 38C78 36 68 22 78 14C88 8 98 22 100 38', 'M100 38C122 36 132 22 122 14C112 8 102 22 100 38'],
  },
  {
    mot: 'auto', pieges: ['e', 'l', 'd'],
    points: [[24, 62], [66, 24], [126, 24], [174, 62]],
    traits: ['M24 78V60C36 54 48 52 54 50C62 36 70 24 82 22H112C126 24 136 38 144 50C158 52 170 54 176 62V78H158', 'M42 78H24', 'M74 78H126', 'M42 78a16 16 0 1 0 32 0a16 16 0 1 0 -32 0', 'M126 78a16 16 0 1 0 32 0a16 16 0 1 0 -32 0', 'M66 48C70 38 76 30 84 30H96V48Z', 'M104 48V30H112C120 32 126 40 130 48Z'],
  },
  {
    mot: 'lunettes', pieges: ['m', 'a', 'r'],
    points: [[16, 26], [40, 44], [58, 82], [86, 60], [114, 60], [142, 82], [160, 44], [184, 26]],
    traits: ['M38 58a26 26 0 1 0 52 0a26 26 0 1 0 -52 0', 'M110 58a26 26 0 1 0 52 0a26 26 0 1 0 -52 0', 'M89 52C96 44 104 44 111 52', 'M40 46L16 26C10 22 8 30 12 34', 'M160 46L184 26C190 22 192 30 188 34', 'M50 52L60 42', 'M122 52L132 42'],
  },
]
export const figureDe = (mot: string) => FIGURES.find((f) => f.mot === mot)
/** Tout le ciel tient dans la trace : la liste des mots devenus constellations. */
export const estCiel = (t: unknown): t is string[] => Array.isArray(t) && t.every((m) => typeof m === 'string' && !!figureDe(m))
export const TRACE_CIEL = 'etoiles'

const ECART = 23
/** La distance d'une place au trait le plus proche de la constellation : un piège posé sur le trait semblerait relié. */
export function auTrait(f: Figure, x: number, y: number): number {
  return Math.min(...f.points.slice(1).map(([bx, by], i) => {
    const [ax, ay] = f.points[i], dx = bx - ax, dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    return Math.hypot(ax + t * dx - x, ay + t * dy - y)
  }))
}
/** Où sont les trois étoiles en plus : loin des lettres du mot et l'une de l'autre, toujours aux mêmes places. */
export function placesPieges(f: Figure): [number, number][] {
  const prises = [...f.points], places: [number, number][] = []
  for (let k = 0; k < f.pieges.length; k++) {
    let mieux: [number, number] = [0, 0], score = -1
    for (let x = 12; x <= 188; x += 8) for (let y = 12; y <= 90; y += 6) {
      if (auTrait(f, x, y) < 13) continue
      const d = Math.min(...prises.map(([a, b]) => Math.hypot(a - x, b - y)))
      // Assez loin des autres, mais près de la figure : une étoile à l'écart se devinerait.
      const s = d < ECART + 3 ? d - 100 : -Math.abs(d - 34) - Math.abs(x - 100) * 0.05 + ((x * 7 + y * 13 + k * 29) % 11)
      if (score === -1 || s > score) { score = s; mieux = [x, y] }
    }
    prises.push(mieux); places.push(mieux)
  }
  return places
}
