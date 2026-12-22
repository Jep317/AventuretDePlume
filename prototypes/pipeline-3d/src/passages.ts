// Le passage que seule une mascotte peut ouvrir (choix de Jérémie, 22/12 : « Une aventure par mascotte », document
// « Une aventure par mascotte : répliques, voix et passages »). Toujours la même forme : un endroit fermé que tout le
// monde voit et dont on parle ; la mascotte qui sait l'ouvrir y trouve un petit coin caché, un mot à lire et un SOUVENIR
// à rapporter. Jamais obligatoire. Commun ici, parce que les sept en ont besoin : qui ouvre quoi, garder le souvenir,
// le montrer (en grand quand on le gagne, puis dans l'album de Barnabé, à la page du lieu). Le décor et les gestes d'un
// passage restent dans son tableau (Pistache : src/salle-peinte.ts et grottes-jeu.ts).
import { annexes, type PageAlbum } from './annexes'
import { HEROS } from './heros'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { SOUVENIR_GAGNE } from './passages.textes'

export interface Passage {
  id: string
  souvenir: {
    titre: string
    /** La page de l'album où il se range, et où le chercher tant qu'on ne l'a pas (l'enfant le lit). */
    page: PageAlbum
    ou: string
    /** Son dessin (l'intérieur d'un svg de 64 × 64). */
    dessin: string
  }
}
/** Une mascotte sans passage encore fait n'est pas dans la liste. */
export const PASSAGES: Record<string, Passage> = {
  pistache: {
    id: 'brasero',
    souvenir: {
      titre: 'La pierre rose', page: 'rive-est', ou: 'Souffle sur le vieux brasero, dans les grottes.',
      dessin: '<ellipse cx="32" cy="52" rx="22" ry="5" fill="#000" opacity=".15"/><path d="M10 40 18 20 34 11 50 20 56 38 46 51 20 52z" fill="#EE8FB4"/><path d="M18 20 34 11 50 20 33 27z" fill="#F9C3D7"/><path d="M33 27 50 20 56 38 46 51z" fill="#D96C98"/>',
    },
  },
  boulon: {
    id: 'machine',
    souvenir: {
      titre: 'La petite roue', page: 'port', ou: 'Branche-toi à la vieille machine, au bout du quai.',
      dessin: `<ellipse cx="32" cy="56" rx="20" ry="4" fill="#000" opacity=".15"/>${[0, 45, 90, 135].map((a) => `<rect x="26" y="7" width="12" height="46" rx="3" fill="#C79A45" transform="rotate(${a} 32 30)"/>`).join('')}<circle cx="32" cy="30" r="18" fill="#E0B75E"/><circle cx="32" cy="30" r="12.5" fill="#C79A45"/><circle cx="32" cy="30" r="5.5" fill="#6B4A1E"/><path d="M19 24a15 15 0 0 1 9-8" fill="none" stroke="#FFF1C9" stroke-width="3" stroke-linecap="round"/>`,
    },
  },
  gribouille: {
    id: 'rocher',
    souvenir: {
      titre: 'La fleur de la cascade', page: 'riviere', ou: 'Pousse le gros rocher, derrière le moulin.',
      dessin: `<path d="M32 34Q36 46 32 60" fill="none" stroke="#62904A" stroke-width="4" stroke-linecap="round"/>${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M32 26Q42 16 38 6 32 1 26 6 22 16 32 26z" fill="${a % 120 ? '#C85A3E' : '#DB7257'}" transform="rotate(${a} 32 26)"/>`).join('')}<circle cx="32" cy="26" r="7" fill="#E0B040"/>`,
    },
  },
}
/** Le passage de celui qui joue (null : aucun, ou pas encore fait). */
export const monPassage = (): Passage | null => PASSAGES[HEROS] ?? null
/** Celui qui joue sait-il ouvrir ce passage ? */
export const saitOuvrir = (id: string): boolean => monPassage()?.id === id

// Le registre est déjà à part pour chaque mascotte (src/annexes.ts) : une seule trace suffit.
const CLE = 'souvenir'
export const aLeSouvenir = (): boolean => annexes.trace(CLE, (t): t is string => typeof t === 'string') === monPassage()?.id && !!monPassage()

export function dessinSouvenir(s: Passage['souvenir'], gagne = true): string {
  return `<svg class="timbre${gagne ? '' : ' vide'}" viewBox="0 0 64 77" role="img" aria-label="Souvenir : ${gagne ? s.titre : 'à trouver'}"><g transform="translate(0 6)"${gagne ? '' : ' opacity="0.16" style="filter:brightness(0)"'}>${s.dessin}</g></svg>`
}
/** Le souvenir est à lui : gardé, et montré en grand ; rendu quand l'enfant continue. */
export function gagnerSouvenir(dire: Dire): Promise<void> {
  const s = monPassage()!.souvenir
  annexes.noter(CLE, monPassage()!.id)
  return new Promise((fini) => {
    const p = ouvrirPanneau({ titre: 'Tu gagnes un souvenir !', classe: 'gagne', dire })
    const img = element('div')
    img.innerHTML = dessinSouvenir(s)
    p.corps.append(img, element('p', 'annexe-titre', s.titre), bouton('Continuer ▶', () => { p.fermer(); fini() }, 'vert'))
    p.note(SOUVENIR_GAGNE.texte)
    void p.dire([SOUVENIR_GAGNE.qui, SOUVENIR_GAGNE.texte])
  })
}
