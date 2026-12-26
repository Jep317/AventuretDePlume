// Ce qui se dit et s'écrit quand une mascotte joue à la place de Plume (src/heros.ts).
// Les fiches de l'histoire et les pages restent écrites pour Plume : la traduction se fait à la SORTIE, en un seul
// endroit, pour toutes les pages présentes et à venir :
//   - à l'écran : `suivreLaPage` (un observateur) traduit chaque texte au moment où il est posé, avant qu'il se voie ;
//   - à la voix (src/voix.ts) : la phrase dite est traduite ; sa version de Plume garde la règle du moteur (mayBeSpoken)
//     et, si rien n'a changé, l'enregistrement de Plume.
// Phrases et caractères : proposés dans « Une aventure par mascotte », validés par Jérémie le 22/12 (« Ça me plaît, fini tout »).
// Avec Plume, rien n'est touché. Une phrase nouvelle qui dit de lui « une chouette », « toute seule »… s'ajoute à `phrases`.
import { AILES, HEROS, MASCOTTES } from './heros'

interface Parler {
  /** « Un dragon », et le nom seul (« petit dragon »). */
  un: string; espece: string; feminin?: boolean
  /** Ses phrases à lui : au quai (il se présente) ou en mer (il voit l'île) ; quand c'est réussi ; quand il a peur du noir. */
  bonjour?: string; ile?: string; reussi: string; noir: string
  /** Ce que Barnabé ajoute en le voyant. */
  barnabe?: string
}
const PARLERS: Record<string, Parler> = {
  pistache: { un: 'Un dragon', espece: 'dragon', bonjour: 'Bonjour ! Je m’appelle Pistache. Grrr… non, je rigole !', reussi: 'Ça me fait des étincelles dans le ventre !', noir: 'Même ma petite flamme tremble…', barnabe: 'Ne brûle rien.' },
  boulon: { un: 'Un robot', espece: 'robot', bonjour: 'Bip bip ! Boulon est arrivé !', reussi: 'Bip ! Mission réussie !', noir: 'Bzzt… mes capteurs ne voient rien.' },
  gribouille: { un: 'Un tricératops', espece: 'tricératops', bonjour: 'Boum boum ! C’est moi ! Je m’appelle Gribouille.', reussi: 'Mes trois cornes sont contentes !', noir: 'Je préfère quand on voit les fougères…' },
  roussette: { un: 'Une renarde', espece: 'renarde', feminin: true, bonjour: 'Psst ! Me voilà ! Je m’appelle Roussette.', reussi: 'Ma queue fait des tourbillons !', noir: 'Psst… tu restes tout près ?' },
  rubis: { un: 'Un rouge-gorge', espece: 'rouge-gorge', ile: 'Cui cui ! Quelle belle île !', reussi: 'Ça mérite une chanson !', noir: 'Je chante tout bas, pour me donner du courage.' },
  caramel: { un: 'Un lapin', espece: 'lapin', ile: 'Hop hop ! On y va ?', reussi: 'Je fais trois bonds de joie !', noir: 'Mes oreilles entendent tout… même le noir.' },
  paillette: { un: 'Une licorne', espece: 'licorne', feminin: true, ile: 'Tadam ! C’est une île magique ?', reussi: 'Ça fait des paillettes partout !', noir: 'Ma corne brille un peu. Un tout petit peu.' },
}

/** Les morceaux de phrases qui changent plus que le prénom : [avec Plume, avec cette mascotte]. */
function phrases(h: string): [string, string][] {
  const p = PARLERS[h], f = !!p.feminin
  const l: [string, string][] = [
    ['Une chouette facteur ? … Bon. On n’a pas le choix.', `${p.un} facteur ? … Bon. On n’a pas le choix.${p.barnabe ? ' ' + p.barnabe : ''}`],
    ['petite chouette', `${f ? 'petite' : 'petit'} ${p.espece}`],
    ['Petite chouette', `${f ? 'Petite' : 'Petit'} ${p.espece}`],
    ['Une chouette est arrivée. Elle porte', `${p.un} est ${f ? 'arrivée. Elle' : 'arrivé. Il'} porte`],
    ['Cinq lettres remises !', `Cinq lettres remises ! ${p.reussi}`],
    ['Grande nouvelle : une chouette porte le courrier ! Elle a déjà', `Grande nouvelle : ${p.un.toLowerCase()} porte le courrier ! ${f ? 'Elle' : 'Il'} a déjà`],
    ['Cette nuit, une chouette a guidé', `Cette nuit, ${p.un.toLowerCase()} a guidé`],
    ['Il fait trop noir…', `Il fait trop noir… ${p.noir}`],
  ]
  if (p.bonjour) l.push(['Bonjour ! Je m’appelle Plume.', p.bonjour])
  if (p.ile) l.push(['Oh, qu’elle est jolie !', p.ile])
  // Sans ailes à lui, il saute.
  if (!AILES.has(h)) l.push(
    ['Je m’envole !', 'Je saute !'], ['trop lourde pour voler au-dessus de l’eau', 'trop lourde pour sauter par-dessus l’eau'],
    ['C’est quoi, sous ton aile ?', 'C’est quoi, dans ta sacoche ?'], ['Le vent souffle trop fort pour voler.', 'C’est trop loin pour moi.'],
  )
  if (h !== 'rubis') l.push(['plein les plumes', 'partout'], ['Mes plumes sentent le sel', 'Je sens bon le sel'])
  if (!f) l.push(
    ['tu es arrivée', 'tu es arrivé'], ['une vraie factrice', 'un vrai facteur'], ['Tiens, petite.', 'Tiens, petit.'], ['Merci, petite.', 'Merci, petit.'], ['Doucement, petite', 'Doucement, petit'], ['mon vieil album, petite', 'mon vieil album, petit'], ['si tu es gentille', 'si tu es gentil'], ['jamais allée', 'jamais allé'],
    ['passe la première', 'passe le premier'], ['Passe la première', 'Passe le premier'],
    ['aller toute seule', 'aller tout seul'], ['Je suis toute mouillée', 'Je suis tout mouillé'], ['Plume est sortie', 'Plume est sorti'],
  )
  return l
}

/** Le même texte, pour cette mascotte (Plume : inchangé). Le refaire sur un texte déjà traduit ne change rien. */
export function pourHeros(texte: string, h: string = HEROS): string {
  if (!(h in PARLERS)) return texte
  let t = texte
  for (const [avant, apres] of phrases(h)) if (t.includes(avant) && !(apres.includes(avant) && t.includes(apres))) t = t.replaceAll(avant, apres)
  // « Retour à l'île de Plume » : c'est le nom de l'île du jeu, il reste.
  return t.replace(/(?<!île de )\bPlume\b/g, MASCOTTES[h])
}

/** Traduit ce qui est écrit sur la page, et ce qui s'y écrira. Sans effet avec Plume. */
function suivreLaPage(): void {
  if (typeof document === 'undefined' || !(HEROS in PARLERS)) return
  const un = (n: Node): void => {
    if (n.nodeType === Node.TEXT_NODE) {
      const a = n.nodeValue ?? '', b = pourHeros(a)
      if (b !== a) n.nodeValue = b
    } else if (n.nodeName !== 'SCRIPT' && n.nodeName !== 'STYLE') n.childNodes.forEach(un)
  }
  un(document.body)
  document.title = pourHeros(document.title)
  new MutationObserver((l) => { for (const m of l) { if (m.type === 'characterData') un(m.target); else m.addedNodes.forEach(un) } })
    .observe(document.body, { subtree: true, childList: true, characterData: true })
}
suivreLaPage()
