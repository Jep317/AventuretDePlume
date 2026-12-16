import type { Dictee } from '../engine/types'

/**
 * Dictées fournies avec le jeu. L'espace parent permet d'en ajouter d'autres :
 * elles sont alors enregistrées dans la sauvegarde, sans modifier ce fichier ni le moteur.
 *
 * Les indices sont rédigés à la main et vérifiés : ils décrivent uniquement
 * des faits orthographiques exacts sur le mot.
 */
export const DEFAULT_DICTEES: Dictee[] = [
  {
    id: 'd7',
    number: 7,
    title: 'Son [k]',
    titleSpeech: 'le son « keu »',
    text:
      'Qui a trop chaud avec un anorak, quand le temps est beau ? Tout le monde ! ' +
      'Quinze garçons et cinquante filles cherchent le sac de Tom.',
    words: [
      {
        id: 'anorak',
        text: 'anorak',
        sentence: 'Qui a trop chaud avec un anorak ?',
        hints: [
          {
            text: 'À la fin, le son [k] s’écrit avec la lettre k.',
            speech: 'À la fin, le son « keu » s’écrit avec la lettre K.',
          },
          {
            text: 'Il y a un seul n et un seul r.',
            speech: 'Il y a un seul N, et un seul R.',
          },
        ],
      },
      {
        id: 'quand',
        text: 'quand',
        sentence: 'Quand le temps est beau.',
        hints: [
          {
            text: 'Au début, le son [k] s’écrit qu.',
            speech: 'Au début, le son « keu » s’écrit avec deux lettres : Q, U.',
          },
          {
            text: 'Le son [an] s’écrit an, et il y a une lettre muette à la fin : d.',
            speech: 'Le son « an » s’écrit A, N. Et à la fin, il y a une lettre qu’on n’entend pas : la lettre D.',
          },
        ],
      },
      {
        id: 'qui',
        text: 'qui',
        sentence: 'Qui a trop chaud ?',
        hints: [
          {
            text: 'Le son [k] s’écrit qu, puis on entend [i].',
            speech: 'Le son « keu » s’écrit avec deux lettres : Q, U. Puis on entend « i ».',
          },
        ],
      },
      {
        id: 'quinze',
        text: 'quinze',
        sentence: 'Quinze garçons.',
        hints: [
          {
            text: 'Au début, le son [k] s’écrit qu.',
            speech: 'Au début, le son « keu » s’écrit avec deux lettres : Q, U.',
          },
          {
            text: 'Le son [in] s’écrit in. Le mot finit par z e.',
            speech: 'Le son « in » s’écrit I, N. Et le mot finit par Z, E.',
          },
        ],
      },
      {
        id: 'quarante',
        text: 'quarante',
        sentence: 'Quarante enfants.',
        hints: [
          {
            text: 'Au début, le son [k] s’écrit qu, comme dans quatre.',
            speech: 'Au début, le son « keu » s’écrit avec deux lettres : Q, U, comme dans quatre.',
          },
          {
            text: 'Le son [an] s’écrit an. Le mot finit par t e.',
            speech: 'Le son « an » s’écrit A, N. Et le mot finit par T, E.',
          },
        ],
      },
      {
        id: 'sac',
        text: 'sac',
        sentence: 'Le sac de Tom.',
        hints: [
          {
            text: 'À la fin, le son [k] s’écrit avec la lettre c.',
            speech: 'À la fin, le son « keu » s’écrit avec la lettre C.',
          },
        ],
      },
    ],
  },
]
