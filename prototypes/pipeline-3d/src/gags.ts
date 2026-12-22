// Les petits gags sans paroles (22/12, Jérémie : « rajoute aussi parfois de l'humour dans les personnages »).
//
// Un gag est une courte suite d'étapes jouée par le repos vivant (src/vie.ts, Vivant) : un geste de la
// bibliothèque, une pose qui monte lentement, les paupières, une humeur. Il ne parle pas, ne montre rien et ne
// désigne rien : c'est du jeu de caractère, pour sourire.
//
// Règles (dans Vivant) :
//   - un personnage n'a un gag que si son modèle a le geste qu'il lui faut (p.gestes de sa description,
//     atelier/fabrique/mouvements.py, gags()) : rien à brancher dans les pages ;
//   - rare : jamais avant 25 s, puis un toutes les 45 à 85 s ;
//   - jamais quand quelqu'un parle (consigne, réplique), ni quand la page tient le personnage (libre = false) ;
//     s'il commence à parler pendant un gag, le gag s'arrête net et le personnage se remet ;
//   - jamais pour un personnage que la page veut immobile (répertoire vide).

export interface EtapeGag {
  /** quand (secondes depuis le début du gag) */
  a: number
  /** un geste de la bibliothèque à jouer une fois */
  geste?: string
  poids?: number
  /** une pose à tenir (u de 0 à 1), qui monte en `montee` secondes */
  pose?: string
  u?: number
  montee?: number
  /** les paupières (0 ouvertes, 1 fermées) et en combien de temps */
  yeux?: number
  yeuxMontee?: number
  /** une humeur du visage (expressions de la fiche), qui remplace la précédente du gag ; {} l'enlève */
  humeur?: Record<string, number>
}

export interface Gag {
  nom: string
  /** le geste (ou la pose) sans lequel le personnage ne peut pas le jouer */
  faut: string
  duree: number
  etapes: EtapeGag[]
}

export const GAGS: Gag[] = [
  // « Hmpf ! » : le nez en l'air, la tête détournée, les paupières mi-closes ; un coup d'œil en coin, puis rien.
  {
    nom: 'hmpf', faut: 'hmpf', duree: 3.5,
    etapes: [
      { a: 0, geste: 'hmpf', poids: 1, yeux: 0.45, yeuxMontee: 0.15, humeur: { fache: 0.35 } },
      { a: 1.45, yeux: 0.1, yeuxMontee: 0.1 },
      { a: 2.15, yeux: 0.45, yeuxMontee: 0.15 },
      { a: 3.0, yeux: 0, yeuxMontee: 0.3, humeur: {} },
    ],
  },
  // Il pique du nez : la tête tombe doucement, les yeux se ferment… sursaut ! Puis un haussement d'épaules, l'air de rien.
  {
    nom: 'pique-du-nez', faut: 'somnoler', duree: 8.2,
    etapes: [
      { a: 0, pose: 'somnoler', u: 1, montee: 3.2, yeux: 0.95, yeuxMontee: 2.6, humeur: { endormi: 0.8 } },
      { a: 4.8, pose: 'somnoler', u: 0, montee: 0.15, geste: 'sursauter', poids: 0.8, yeux: 0, yeuxMontee: 0.06, humeur: { surpris: 1 } },
      { a: 6.1, humeur: {} },
      { a: 6.4, geste: 'hausser', poids: 0.5 },
    ],
  },
  // « Ah… ah… tchoum ! » (la farine du moulin).
  {
    nom: 'atchoum', faut: 'eternuer', duree: 2.6,
    etapes: [
      { a: 0, geste: 'eternuer', poids: 1, yeux: 0.5, yeuxMontee: 0.35, humeur: { surpris: 0.5 } },
      { a: 1.08, yeux: 1, yeuxMontee: 0.05, humeur: {} },
      { a: 1.6, yeux: 0, yeuxMontee: 0.2 },
    ],
  },
  // Il s'ébroue, les yeux plissés.
  {
    nom: 'ebrouer', faut: 'ebrouer', duree: 1.9,
    etapes: [
      { a: 0, geste: 'ebrouer', poids: 1, yeux: 0.9, yeuxMontee: 0.1 },
      { a: 1.35, yeux: 0, yeuxMontee: 0.15 },
    ],
  },
]

/** Les gags qu'un personnage peut jouer (ceux dont son modèle a le geste). */
export function gagsPossibles(mouvements: { nom: string }[]): Gag[] {
  const a = new Set(mouvements.map((m) => m.nom))
  return GAGS.filter((g) => a.has(g.faut))
}
