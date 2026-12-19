import type { Dictee, Hint } from '../engine/types'

/** Raccourci : texte affiché + version orale (lettres en majuscules pour être épelées). */
const h = (text: string, speech?: string): Hint => (speech ? { text, speech } : { text })

/**
 * Dictées fournies avec le jeu. L'espace parent permet d'en ajouter d'autres :
 * elles sont alors enregistrées dans la sauvegarde, sans modifier ce fichier ni le moteur.
 *
 * Les indices sont rédigés à la main et vérifiés : ils décrivent uniquement
 * des faits orthographiques exacts sur le mot.
 */
/**
 * Lettres muettes, en trois indices successifs (un par essai raté) :
 * 1. où se trouve la lettre muette, 2. un choix de lettres, 3. la lettre elle-même.
 */
const muette = (letter: string, choices: string[], where = 'à la fin du mot', who = ''): Hint[] => {
  const up = (c: string) => c.toUpperCase()
  const list = (cs: string[], f = (c: string) => c) => cs.slice(0, -1).map(f).join(', ') + ' ou ' + f(cs[cs.length - 1])
  const sub = who ? `Dans « ${who} », il` : 'Il'
  return [
    h(`${sub} y a une lettre muette ${where}.`, `${sub} y a une lettre muette, qu\u2019on n\u2019entend pas, ${where}.`),
    h(`La lettre muette est ${list(choices)}.`, `Est-ce la lettre ${list(choices, up)} ?`),
    h(`La lettre muette est ${letter}.`, `C\u2019est la lettre ${up(letter)}.`),
  ]
}
/** Deux lettres muettes à la fin du mot, même progression. */
const muettes2 = (a: string, b: string, choices: string[]): Hint[] => [
  h('Il y a deux lettres muettes à la fin du mot.', 'Il y a deux lettres muettes, qu\u2019on n\u2019entend pas, à la fin du mot.'),
  h(`Ce sont deux lettres parmi : ${choices.join(', ')}.`, `Ce sont deux lettres parmi ${choices.map((c) => c.toUpperCase()).join(', ')}.`),
  h(`Les lettres muettes sont ${a} puis ${b}.`, `Ce sont les lettres ${a.toUpperCase()}, puis ${b.toUpperCase()}.`),
]

export const DEFAULT_DICTEES: Dictee[] = [
  {
    id: 'd1',
    number: 1,
    title: 'Sons [a] et [i]',
    titleSpeech: 'les sons « a » et « i »',
    words: [
      {
        id: 'il-y-a',
        text: 'il y a',
        sentence: 'Il y a un chat dans le jardin.',
        hints: [h('Ce sont trois petits mots : il, y, a.', 'Ce sont trois petits mots : il, puis la lettre Y, puis la lettre A.')],
      },
      {
        id: 'repas',
        text: 'repas',
        sentence: 'Un bon repas.',
        hints: muette('s', ['s', 't', 'x']),
      },
      { id: 'mardi', text: 'mardi', sentence: 'Mardi, je vais à l\u2019école.' },
      {
        id: 'lit',
        text: 'lit',
        sentence: 'Je dors dans mon lit.',
        hints: muette('t', ['t', 'd', 's']),
      },
      {
        id: 'ane',
        text: 'âne',
        sentence: 'Un âne gris.',
        hints: [h('Le a porte un accent circonflexe : â. Le mot finit par un e.', 'Le A porte un accent circonflexe, comme un petit chapeau. Et le mot finit par la lettre E.')],
      },
      {
        id: 'avec',
        text: 'avec',
        sentence: 'Je joue avec toi.',
        hints: [h('À la fin, le son [k] s\u2019écrit c.', 'À la fin, le son « keu » s\u2019écrit avec la lettre C.')],
      },
    ],
  },
  {
    id: 'd2',
    number: 2,
    title: 'Sons [u] et [ou]',
    titleSpeech: 'les sons « u » et « ou »',
    words: [
      {
        id: 'rue',
        text: 'rue',
        sentence: 'La rue est longue.',
        hints: muette('e', ['e', 's', 't']),
      },
      {
        id: 'plus',
        text: 'plus',
        sentence: 'Je n\u2019en veux plus.',
        hints: muette('s', ['s', 't', 'x']),
      },
      {
        id: 'tout-a-coup',
        text: 'tout à coup',
        sentence: 'Tout à coup, il pleut.',
        hints: [
          h('Ce sont trois mots : tout, à, coup.', 'Ce sont trois mots : tout, à, et coup.'),
          h('À prend un accent grave.', 'Le petit mot à prend un accent grave.'),
          ...muette('t', ['t', 'd', 's'], 'à la fin', 'tout'),
          ...muette('p', ['p', 't', 's'], 'à la fin', 'coup'),
        ],
      },
      {
        id: 'ecouter',
        text: 'écouter',
        sentence: 'J\u2019aime écouter des histoires.',
        hints: [
          h('Le é du début a un accent aigu. Le son [ou] s\u2019écrit ou.', 'Le É du début a un accent aigu. Le son « ou » s\u2019écrit O, U.'),
          h('À la fin, le son [é] s\u2019écrit er.', 'À la fin, le son « é » s\u2019écrit E, R.'),
        ],
      },
      {
        id: 'jour',
        text: 'jour',
        sentence: 'Le jour se lève.',
        hints: [h('Le son [ou] s\u2019écrit ou.', 'Le son « ou » s\u2019écrit O, U.')],
      },
      {
        id: 'beaucoup',
        text: 'beaucoup',
        sentence: 'Merci beaucoup.',
        hints: [
          h('Le son [o] s\u2019écrit eau.', 'Le son « o » s\u2019écrit avec trois lettres : E, A, U.'),
          h('Le son [k] s\u2019écrit c, puis ou.', 'Le son « keu » s\u2019écrit C, puis O, U.'),
          ...muette('p', ['p', 't', 's']),
        ],
      },
    ],
  },
  {
    id: 'd3',
    number: 3,
    title: 'Sons [l] et [r]',
    titleSpeech: 'les sons « l » et « r »',
    text:
      '[Un garçon arrive] à l\u2019école [avec son ballon]. Éléna a un livre [sur la nature]. Alors, elle le montre à Naël. ' +
      'Nélya a une [belle robe] [avec des fleurs].',
    words: [
      {
        id: 'ballon',
        text: 'ballon',
        sentence: 'Un garçon arrive avec son ballon.',
        hints: [h('Il y a deux l.', 'Il y a deux L.'), h('Le son [on] s\u2019écrit on.', 'Le son « on » s\u2019écrit O, N.')],
      },
      {
        id: 'alors',
        text: 'alors',
        sentence: 'Alors, elle le montre à Naël.',
        hints: muette('s', ['s', 't', 'd']),
      },
      {
        id: 'belle',
        text: 'belle',
        sentence: 'Une belle robe.',
        hints: [h('Il y a deux l, et le mot finit par un e.', 'Il y a deux L, et le mot finit par la lettre E.')],
      },
      {
        id: 'fleur',
        text: 'fleur',
        sentence: 'Une jolie fleur.',
        hints: [
          h('Le son [eu] s\u2019écrit avec deux lettres.', 'Le son « eu » s\u2019écrit avec deux lettres.'),
          h('Le son [eu] s\u2019écrit eu.', 'Le son « eu » s\u2019écrit E, U.'),
          h('Le mot finit par r, sans e après.', 'Le mot finit par la lettre R, sans E après.'),
        ],
      },
      {
        id: 'nature',
        text: 'nature',
        sentence: 'Un livre sur la nature.',
        hints: [h('Le mot finit par un e.', 'Le mot finit par la lettre E.')],
      },
      {
        id: 'arriver',
        text: 'arriver',
        sentence: 'Il va arriver à l\u2019école.',
        hints: [h('Il y a deux r.', 'Il y a deux R.'), h('À la fin, le son [é] s\u2019écrit er.', 'À la fin, le son « é » s\u2019écrit E, R.')],
      },
      {
        id: 'garcon',
        text: 'garçon',
        sentence: 'Un garçon arrive à l\u2019école.',
        hints: [h('Le c porte une cédille : ç.', 'Le C porte une cédille, une petite queue en dessous.'), h('Le son [on] s\u2019écrit on.', 'Le son « on » s\u2019écrit O, N.')],
      },
    ],
  },
  {
    id: 'd4',
    number: 4,
    title: 'Sons [o] et [ò]',
    titleSpeech: 'le son « o »',
    text:
      'Une fille regarde [un beau bateau] [et un garçon] regarde une [belle auto]. [L\u2019eau] coule [beaucoup trop vite] [dans la rue]. ' +
      'J\u2019ai des boutons [sur le corps].',
    words: [
      {
        id: 'auto',
        text: 'auto',
        sentence: 'Une belle auto.',
        hints: [h('Au début, le son [o] s\u2019écrit au. À la fin, il s\u2019écrit o.', 'Au début, le son « o » s\u2019écrit A, U. À la fin, il s\u2019écrit avec la lettre O.')],
      },
      {
        id: 'beau',
        text: 'beau',
        sentence: 'Un beau bateau.',
        hints: [h('Le son [o] s\u2019écrit eau.', 'Le son « o » s\u2019écrit avec trois lettres : E, A, U.')],
      },
      {
        id: 'trop',
        text: 'trop',
        sentence: 'L\u2019eau coule trop vite.',
        hints: muette('p', ['p', 't', 's']),
      },
      {
        id: 'bateau',
        text: 'bateau',
        sentence: 'Une fille regarde un bateau.',
        hints: [h('À la fin, le son [o] s\u2019écrit eau.', 'À la fin, le son « o » s\u2019écrit avec trois lettres : E, A, U.')],
      },
      {
        id: 'eau',
        text: 'eau',
        sentence: 'L\u2019eau coule dans la rue.',
        hints: [h('Le son [o] s\u2019écrit avec trois lettres : e, a, u.', 'Le son « o » s\u2019écrit avec trois lettres : E, A, U.')],
      },
      {
        id: 'corps',
        text: 'corps',
        sentence: 'J\u2019ai des boutons sur le corps.',
        hints: muettes2('p', 's', ['p', 's', 't', 'd']),
      },
    ],
  },
  {
    id: 'd5',
    number: 5,
    title: 'Son [an]',
    titleSpeech: 'le son « an »',
    text:
      '[Le temps] [est encore beau] ; [les trente enfants], des garçons et des filles et [les parents] arrivent en auto ' +
      'pour [trente jours] [de vacances] [dans la nature].',
    words: [
      {
        id: 'vacances',
        text: 'vacances',
        sentence: 'Trente jours de vacances.',
        hints: [
          h('Le son [an] s\u2019écrit an.', 'Le son « an » s\u2019écrit A, N.'),
          h('Ensuite, le son [s] s\u2019écrit c, et le mot finit par es.', 'Ensuite, le son « sss » s\u2019écrit avec la lettre C. Et le mot finit par E, S.'),
        ],
      },
      {
        id: 'encore',
        text: 'encore',
        sentence: 'Le temps est encore beau.',
        hints: [h('Le son [an] s\u2019écrit en. Le mot finit par un e.', 'Le son « an » s\u2019écrit E, N. Et le mot finit par la lettre E.')],
      },
      {
        id: 'temps',
        text: 'temps',
        sentence: 'Le temps est beau.',
        hints: [
          h('Le son [an] s\u2019écrit em.', 'Le son « an » s\u2019écrit E, M.'),
          ...muettes2('p', 's', ['p', 's', 't', 'd']),
        ],
      },
      {
        id: 'enfant',
        text: 'enfant',
        sentence: 'Un enfant joue.',
        hints: [
          h('Au début, le son [an] s\u2019écrit en. À la fin, il s\u2019écrit an.', 'Au début, le son « an » s\u2019écrit E, N. À la fin, il s\u2019écrit A, N.'),
          ...muette('t', ['t', 'd', 's']),
        ],
      },
      {
        id: 'trente',
        text: 'trente',
        sentence: 'Les trente enfants.',
        hints: [h('Le son [an] s\u2019écrit en. Le mot finit par te.', 'Le son « an » s\u2019écrit E, N. Et le mot finit par T, E.')],
      },
      {
        id: 'parents',
        text: 'parents',
        plural: true,
        sentence: 'Les parents arrivent en auto.',
        hints: [
          h('Le son [an] s\u2019écrit en.', 'Le son « an » s\u2019écrit E, N.'),
          ...muettes2('t', 's', ['t', 's', 'd', 'p']),
        ],
      },
    ],
  },
  {
    id: 'd6',
    number: 6,
    title: 'Son [ch]',
    titleSpeech: 'le son « che »',
    text:
      'Karim [cherche son chien]. [Il le retrouve] [dans la rue]. Alice [va chez] Abdel pour voir son [cheval]. ' +
      '[Les enfants] ont [trop chaud] [pour chanter].',
    words: [
      {
        id: 'chanter',
        text: 'chanter',
        sentence: 'Les enfants aiment chanter.',
        hints: [
          h('Le son [ch] s\u2019écrit ch. Le son [an] s\u2019écrit an.', 'Le son « che » s\u2019écrit C, H. Le son « an » s\u2019écrit A, N.'),
          h('À la fin, le son [é] s\u2019écrit er.', 'À la fin, le son « é » s\u2019écrit E, R.'),
        ],
      },
      {
        id: 'chercher',
        text: 'chercher',
        sentence: 'Karim va chercher son chien.',
        hints: [
          h('Le son [ch] s\u2019écrit ch, deux fois.', 'Le son « che » s\u2019écrit C, H, et on l\u2019entend deux fois.'),
          h('À la fin, le son [é] s\u2019écrit er.', 'À la fin, le son « é » s\u2019écrit E, R.'),
        ],
      },
      {
        id: 'chaud',
        text: 'chaud',
        sentence: 'Il fait chaud.',
        hints: [
          h('Le son [ch] s\u2019écrit ch. Le son [o] s\u2019écrit au.', 'Le son « che » s\u2019écrit C, H. Le son « o » s\u2019écrit A, U.'),
          ...muette('d', ['d', 't', 's']),
        ],
      },
      {
        id: 'chaude',
        text: 'chaude',
        sentence: 'La soupe est chaude.',
        hints: [
          h('Le son [ch] s\u2019écrit ch. Le son [o] s\u2019écrit au.', 'Le son « che » s\u2019écrit C, H. Le son « o » s\u2019écrit A, U.'),
          h('Le mot finit par de.', 'Le mot finit par D, E.'),
        ],
      },
      {
        id: 'chez',
        text: 'chez',
        sentence: 'Alice va chez Abdel.',
        hints: [h('Le son [ch] s\u2019écrit ch. Le son [é] s\u2019écrit ez.', 'Le son « che » s\u2019écrit C, H. Le son « é » s\u2019écrit E, Z.')],
      },
      {
        id: 'chien',
        text: 'chien',
        sentence: 'Karim cherche son chien.',
        hints: [h('Le son [ch] s\u2019écrit ch. La fin du mot s\u2019écrit ien, comme dans bien.', 'Le son « che » s\u2019écrit C, H. La fin du mot s\u2019écrit I, E, N, comme dans bien.')],
      },
      {
        id: 'chienne',
        text: 'chienne',
        sentence: 'La chienne joue dans le jardin.',
        hints: [h('C\u2019est chien, puis nne à la fin.', 'C\u2019est comme chien, avec N, N, E à la fin.')],
      },
      {
        id: 'cheval',
        text: 'cheval',
        sentence: 'Abdel a un cheval.',
        hints: [h('Le son [ch] s\u2019écrit ch, suivi d\u2019un e.', 'Le son « che » s\u2019écrit C, H, suivi de la lettre E.')],
      },
    ],
  },
  {
    id: 'd7',
    number: 7,
    title: 'Son [k]',
    titleSpeech: 'le son « keu »',
    text:
      '[Qui a trop chaud] [avec un anorak], [quand le temps] [est beau] ? Tout le monde ! ' +
      '[Quinze garçons] [et cinquante filles] cherchent [le sac] de Tom.',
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
          { text: 'Le son [an] s’écrit an.', speech: 'Le son « an » s’écrit A, N.' },
          ...muette('d', ['d', 't', 's']),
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
  {
    // Liste de mots donnée en plus par la maîtresse : branche facultative depuis la dictée 7.
    id: 'd7-plus',
    number: 7,
    kind: 'liste',
    branchOf: 'd7',
    title: 'Mots en plus',
    titleSpeech: 'la liste de mots en plus',
    words: [
      {
        id: 'beau',
        text: 'beau',
        sentence: 'Il fait beau aujourd’hui.',
        hints: [h('Le son [o] s’écrit eau.', 'Le son « o » s’écrit avec trois lettres : E, A, U.')],
      },
      {
        id: 'tableaux',
        text: 'tableaux',
        plural: true,
        say: 'les tableaux',
        sentence: 'Les tableaux sont accrochés au mur.',
        hints: [
          h('À la fin, le son [o] s’écrit eau.', 'À la fin, le son « o » s’écrit avec trois lettres : E, A, U.'),
          ...muette('x', ['s', 'x', 't']),
        ],
      },
      {
        id: 'chambre',
        text: 'chambre',
        sentence: 'Je range ma chambre.',
        hints: [
          h('Au début, le son [ch] s’écrit ch.', 'Au début, le son « che » s’écrit avec deux lettres : C, H.'),
          h('Le son [an] s’écrit am, car il y a un b juste après.', 'Le son « an » s’écrit A, M, parce qu’il y a un B juste après.'),
        ],
      },
      {
        id: 'beaucoup',
        text: 'beaucoup',
        sentence: 'J’aime beaucoup les gâteaux.',
        hints: [
          h('Le son [o] s’écrit eau.', 'Le son « o » s’écrit avec trois lettres : E, A, U.'),
          h('Le son [ou] s’écrit ou.', 'Le son « ou » s’écrit O, U.'),
          ...muette('p', ['p', 't', 's']),
        ],
      },
      {
        id: 'bien',
        text: 'bien',
        sentence: 'Tu as bien travaillé.',
        hints: [h('À la fin, on entend [in] : ça s’écrit i, e, n.', 'À la fin, on entend « iin » : ça s’écrit I, E, N.')],
      },
      {
        id: 'jardin',
        text: 'jardin',
        sentence: 'Les fleurs poussent dans le jardin.',
        hints: [h('À la fin, le son [in] s’écrit in.', 'À la fin, le son « in » s’écrit I, N.')],
      },
      {
        id: 'cadeau',
        text: 'cadeau',
        sentence: 'J’ai reçu un cadeau.',
        hints: [
          h('Au début, le son [k] s’écrit c.', 'Au début, le son « keu » s’écrit avec la lettre C.'),
          h('À la fin, le son [o] s’écrit eau.', 'À la fin, le son « o » s’écrit avec trois lettres : E, A, U.'),
        ],
      },
      {
        id: 'dessus',
        text: 'dessus',
        sentence: 'Le chat monte dessus.',
        hints: [h('Au milieu, le son [s] s’écrit avec deux s.', 'Au milieu, le son « sss » s’écrit avec deux lettres S.'), ...muette('s', ['s', 't', 'x'])],
      },
      {
        id: 'dehors',
        text: 'dehors',
        sentence: 'On joue dehors.',
        hints: [
          h('Il y a deux lettres muettes : une au milieu du mot, une à la fin.', 'Il y a deux lettres muettes, qu’on n’entend pas : une au milieu du mot, et une à la fin.'),
          h('Au milieu, la lettre muette est h.', 'Au milieu, c’est la lettre H.'),
          h('À la fin, la lettre muette est s.', 'À la fin, c’est la lettre S.'),
        ],
      },
      {
        id: 'devant',
        text: 'devant',
        sentence: 'Je me mets devant la porte.',
        hints: [h('Le son [an] s’écrit an.', 'Le son « an » s’écrit A, N.'), ...muette('t', ['t', 'd', 's'])],
      },
    ],
  },
  {
    id: 'd8',
    number: 8,
    title: 'Sons [d] et [t]',
    titleSpeech: 'les sons « de » et « te »',
    text:
      '[Sur la Terre] [dans la nature], [dehors], le chat [attrape] les souris. ' +
      'Jules [demande] : J’ai trente-deux [dents] ?',
    words: [
      {
        id: 'attraper',
        text: 'attraper',
        sentence: 'Le chat veut attraper la souris.',
        hints: [
          h('Il y a une lettre double.', 'Il y a une lettre double : deux fois la même lettre.'),
          h('La lettre double est t : on écrit tt.', 'La lettre double, c’est le T : on écrit deux T.'),
          h('À la fin, le son [é] s’écrit er.', 'À la fin, le son « é » s’écrit E, R.'),
        ],
      },
      {
        id: 'lunettes',
        text: 'lunettes',
        sentence: 'Je mets mes lunettes pour lire.',
        hints: [
          h('Il y a une lettre double.', 'Il y a une lettre double : deux fois la même lettre.'),
          h('La lettre double est t : on écrit tt.', 'La lettre double, c’est le T : on écrit deux T.'),
          ...muette('s', ['s', 't', 'x']),
        ],
      },
      {
        id: 'dent',
        text: 'dent',
        sentence: 'J’ai mal à une dent.',
        hints: [h('Le son [an] s’écrit en.', 'Le son « an » s’écrit E, N.'), ...muette('t', ['t', 'd', 's'])],
      },
      {
        id: 'terre',
        text: 'terre',
        sentence: 'Le ver de terre vit dans la terre.',
        hints: [
          h('Il y a une lettre double.', 'Il y a une lettre double : deux fois la même lettre.'),
          h('La lettre double est r : on écrit rr.', 'La lettre double, c’est le R : on écrit deux R.'),
          h('Le mot finit par un e qu’on n’entend pas.', 'Le mot finit par la lettre E, qu’on n’entend pas.'),
        ],
      },
      {
        id: 'dehors',
        text: 'dehors',
        sentence: 'Le chat joue dehors.',
        hints: [
          h('Il y a deux lettres muettes : une au milieu du mot, une à la fin.', 'Il y a deux lettres muettes, qu’on n’entend pas : une au milieu du mot, et une à la fin.'),
          h('Au milieu, la lettre muette est h.', 'Au milieu, c’est la lettre H.'),
          h('À la fin, la lettre muette est s.', 'À la fin, c’est la lettre S.'),
        ],
      },
      {
        id: 'demander',
        text: 'demander',
        sentence: 'Jules va demander à sa maman.',
        hints: [
          h('Le son [an] s’écrit an.', 'Le son « an » s’écrit A, N.'),
          h('À la fin, le son [é] s’écrit er.', 'À la fin, le son « é » s’écrit E, R.'),
        ],
      },
    ],
  },
  {
    id: 'd9',
    number: 9,
    title: 'Sons [p] et [b]',
    titleSpeech: 'les sons « pe » et « be »',
    text:
      'Nous avons deux [bras]. [Pendant] le repas tu ne chantes pas, tu chantes [après]. ' +
      'Le chien [apporte une branche] [dans la chambre].',
    words: [
      {
        id: 'bras',
        text: 'bras',
        sentence: 'Nous avons deux bras.',
        hints: muette('s', ['s', 't', 'd']),
      },
      {
        id: 'apporter',
        text: 'apporter',
        sentence: 'Le chien va apporter une branche.',
        hints: [
          h('Il y a une lettre double.', 'Il y a une lettre double : deux fois la même lettre.'),
          h('La lettre double est p : on écrit pp.', 'La lettre double, c’est le P : on écrit deux P.'),
          h('À la fin, le son [é] s’écrit er.', 'À la fin, le son « é » s’écrit E, R.'),
        ],
      },
      {
        id: 'apres',
        text: 'après',
        sentence: 'Tu chantes après le repas.',
        hints: [
          h('Le son [è] s’écrit è, avec un accent grave.', 'Le son « è » s’écrit avec la lettre E et un accent grave.'),
          ...muette('s', ['s', 't', 'x']),
        ],
      },
      {
        id: 'pendant',
        text: 'pendant',
        sentence: 'Pendant le repas, on ne chante pas.',
        hints: [
          h('On entend deux fois [an], mais il s’écrit de deux façons.', 'On entend deux fois « an », mais il s’écrit de deux façons différentes.'),
          h('Le premier [an] s’écrit en, le deuxième an.', 'Le premier « an » s’écrit E, N. Le deuxième s’écrit A, N.'),
          ...muette('t', ['t', 'd', 's']),
        ],
      },
      {
        id: 'chambre',
        text: 'chambre',
        sentence: 'Le chien entre dans la chambre.',
        hints: [
          h('Au début, le son [ch] s’écrit ch.', 'Au début, le son « che » s’écrit avec deux lettres : C, H.'),
          h('Le son [an] s’écrit am, car il y a un b juste après.', 'Le son « an » s’écrit A, M, parce qu’il y a un B juste après.'),
        ],
      },
      {
        id: 'branche',
        text: 'branche',
        sentence: 'Le chien apporte une branche.',
        hints: [
          h('Le son [an] s’écrit an.', 'Le son « an » s’écrit A, N.'),
          h('Le son [ch] s’écrit ch.', 'Le son « che » s’écrit avec deux lettres : C, H.'),
          h('Le mot finit par un e qu’on n’entend pas.', 'Le mot finit par la lettre E, qu’on n’entend pas.'),
        ],
      },
    ],
  },
  {
    id: 'd10',
    number: 10,
    title: 'Son [é]',
    titleSpeech: 'le son « é »',
    text:
      'Vous arrivez à l’école et [vous entrez] [dans la classe]. [Pour la journée], ' +
      'vous avez quatre [cahiers] dans votre sac mais [pas de téléphone].',
    words: [
      {
        id: 'telephone',
        text: 'téléphone',
        sentence: 'Je n’ai pas de téléphone dans mon sac.',
        hints: [
          h('Les deux sons [é] s’écrivent é, avec un accent aigu.', 'Les deux sons « é » s’écrivent avec la lettre E et un accent aigu.'),
          h('Le son [f] s’écrit ph.', 'Le son « fff » s’écrit avec deux lettres : P, H.'),
          h('Le mot finit par un e qu’on n’entend pas.', 'Le mot finit par la lettre E, qu’on n’entend pas.'),
        ],
      },
      {
        id: 'entrer',
        text: 'entrer',
        sentence: 'Vous allez entrer dans la classe.',
        hints: [
          h('Au début, le son [an] s’écrit en.', 'Au début, le son « an » s’écrit E, N.'),
          h('À la fin, le son [é] s’écrit er.', 'À la fin, le son « é » s’écrit E, R.'),
        ],
      },
      {
        id: 'nez',
        text: 'nez',
        sentence: 'J’ai un nez au milieu du visage.',
        hints: [
          h('Le son [é] s’écrit avec deux lettres, sans accent.', 'Le son « é » s’écrit avec deux lettres, sans accent.'),
          h('Le son [é] s’écrit ez.', 'Le son « é » s’écrit E, Z.'),
        ],
      },
      {
        id: 'cahier',
        text: 'cahier',
        sentence: 'J’écris dans mon cahier.',
        hints: [
          ...muette('h', ['h', 's', 't'], 'au milieu du mot').slice(0, 1),
          h('La lettre muette du milieu est h.', 'C’est la lettre H.'),
          h('À la fin, le son [é] s’écrit er.', 'À la fin, le son « é » s’écrit E, R.'),
        ],
      },
      {
        id: 'journee',
        text: 'journée',
        sentence: 'Pour la journée, j’ai mon sac.',
        hints: [
          h('Le son [ou] s’écrit ou.', 'Le son « ou » s’écrit O, U.'),
          h('À la fin, le son [é] s’écrit é, avec un accent aigu.', 'À la fin, le son « é » s’écrit avec la lettre E et un accent aigu.'),
          h('Après le é, il y a un e qu’on n’entend pas.', 'Après le É, il y a encore un E, qu’on n’entend pas.'),
        ],
      },
      {
        id: 'annee',
        text: 'année',
        sentence: 'Bonne année !',
        hints: [
          h('Il y a une lettre double.', 'Il y a une lettre double : deux fois la même lettre.'),
          h('La lettre double est n : on écrit nn.', 'La lettre double, c’est le N : on écrit deux N.'),
          h('À la fin : é, puis un e qu’on n’entend pas.', 'À la fin, il y a É avec un accent aigu, puis un E qu’on n’entend pas.'),
        ],
      },
    ],
  },
]
