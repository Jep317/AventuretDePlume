// Jeu annexe 4, Mirabou en couleurs (rue de Mirabou, après la tempête, lot JA6). Lili a des pinceaux et n'ose pas demander
// aux voisins : l'enfant lit le mot d'un habitant, choisit les pots (mur, volets, porte), la maison se repeint pour de
// bon. Aucune couleur n'est fausse. Aux enseignes, il écrit les mots qui manquent (des mots de ses dictées).
// Trace (`facades`) : { maisons, enseignes } ; toute page qui montre le village la relit (src/peindre.ts).
import { annexes } from './annexes'
import { gagnerTimbre } from './album'
import { montrerBoutons } from './boutons'
import { choisirCarte } from './cartes'
import { ecrireMot } from './ecrire'
import { insecable } from './etiquette'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { couleurs, type Maison } from './peindre'
import { proposer } from './proposer'
import * as T from './facades.textes'
import { ENSEIGNES, HABITANTS, MAISON_DE, MOTS, NOM_ROLE, POTS, REACTIONS, ROLES, type Enseigne, type Habitant, type Pot, type Role } from './facades.textes'
import type { Replique } from './gouter.textes'

export const JEU = 'facades'
/** Combien de maisons repeintes pour gagner le timbre (et ouvrir l'enseigne de l'auberge). */
export const POUR_LE_TIMBRE = 3

/** Trois mots à lire : d'abord les maisons encore sales ; quand tout est peint, on peut recommencer. */
export function aPeindre(peintes: Partial<Record<Habitant, unknown>>, tour = 0): Habitant[] {
  const sales = HABITANTS.filter((h) => !peintes[h])
  if (sales.length) return sales.slice(0, 3)
  return [0, 1, 2].map((i) => HABITANTS[(tour * 3 + i) % HABITANTS.length])
}
export function reaction(h: Habitant, m: Maison): Replique {
  const mis = ROLES.map((r) => m[r]), r = REACTIONS[h]
  return mis.some((p) => MOTS[h].craint.includes(p)) ? r.oups : mis.some((p) => MOTS[h].aime.includes(p)) ? r.bien : r.autre
}

export interface HoteFacades {
  dire: Dire
  taire(): void
  approcher(): Promise<void>
  lireEnsemble(texte: string): void
  /** Lili et Plume vont devant la maison (dans un autre lieu s'il le faut) ; l'image montre la façade. */
  devant(h: Habitant): Promise<void>
  /** La couleur monte sur la maison. */
  peindre(h: Habitant, r: Role, p: Pot): Promise<void>
  /** Remettre la maison comme le registre le dit (l'enfant a arrêté au milieu). */
  remettre(h: Habitant): void
  /** L'habitant se réjouit, on voit la maison entière. */
  admirer(h: Habitant): Promise<void>
  /** Devant l'enseigne ; puis elle s'écrit. */
  versEnseigne(e: Enseigne): Promise<void>
  ecrireEnseigne(e: Enseigne): Promise<void>
}

/** Les pots, sous la façade qu'on voit : rend les trois couleurs, ou null si l'enfant arrête. */
export function choisirPots(h: Habitant, o: { dire: Dire; peindre: (r: Role, p: Pot) => void; deja?: Maison }): Promise<Maison | null> {
  return new Promise((rendre) => {
    const mis: Partial<Maison> = {}
    let role: Role = 'mur'
    const p = ouvrirPanneau({ titre: MAISON_DE[h], classe: 'peinture', dire: o.dire, arreter: () => { p.fermer(); rendre(null) } })
    const mot = element('p', 'peinture-mot', insecable(`« ${MOTS[h].texte} »`))
    mot.hidden = true
    const relire = bouton('📜 Son mot', () => { mot.hidden = !mot.hidden; relire.setAttribute('aria-pressed', String(!mot.hidden)) }, 'peinture-relire')
    p.boite.querySelector('.annexe-haut')!.append(relire)
    p.boite.prepend(mot)
    const onglets = element('div', 'peinture-roles'), pots = element('div', 'peinture-pots')
    const roles = ROLES.map((r) => { const b = bouton('', () => { role = r; peindre() }); b.dataset.role = r; return b })
    const suite = bouton('', () => {
      const reste = ROLES.find((r) => !mis[r])
      if (reste) { role = reste; peindre() } else { p.fermer(); rendre(mis as Maison) }
    }, 'vert')
    onglets.append(...roles)
    const liste = (Object.keys(POTS) as Pot[]).map((k) => {
      const b = bouton('', () => { mis[role] = k; o.peindre(role, k); peindre() }, 'pot')
      b.dataset.pot = k
      const c = element('span', 'pot-couleur')
      c.style.background = POTS[k].teinte
      b.append(c, element('span', 'pot-nom', POTS[k].nom))
      return b
    })
    pots.append(...liste)
    p.corps.append(onglets, pots, suite)
    function peindre(): void {
      roles.forEach((b, i) => {
        const r = ROLES[i], c = mis[r]
        b.textContent = NOM_ROLE[r] + (c ? ' ✓' : '')
        b.classList.toggle('choisi', r === role)
      })
      liste.forEach((b) => b.classList.toggle('choisi', mis[role] === b.dataset.pot))
      const reste = ROLES.find((r) => !mis[r])
      suite.disabled = !mis[role]
      suite.textContent = !reste || (reste === role && ROLES.every((r) => r === role || mis[r])) ? 'J’ai fini' : reste === role ? 'Ensuite ▶' : `${NOM_ROLE[reste]} ▶`
    }
    peindre()
  })
}

/** Les mots d'une enseigne, l'un après l'autre ; vrai si elle est écrite. */
async function ecrireLEnseigne(h: HoteFacades, e: Enseigne): Promise<boolean> {
  const x = ENSEIGNES[e], faits: string[] = []
  const majuscule = (t: string) => (x.debut ? t : t[0].toUpperCase() + t.slice(1))
  for (const m of x.mots) {
    const trous = x.mots.map((y, i) => (i < faits.length ? majuscule(faits[i]) : '…'.repeat(y === m ? 3 : 2))).join(' ')
    if (!(await ecrireMot({ mot: m, qui: e === 'rosalie' ? 'rosalie' : 'lili', dire: h.dire, titre: `L’enseigne : « ${x.debut}${trous}${x.fin} »` }))) return false
    faits.push(m)
  }
  const t = couleurs()
  annexes.noter(JEU, { ...t, enseignes: [...new Set([...t.enseignes, e])] })
  await h.ecrireEnseigne(e)
  return true
}

export async function jouerFacades(h: HoteFacades): Promise<boolean> {
  const dit = (r: Replique) => Promise.resolve(h.dire(r.qui, r.texte))
  const deja = Object.keys(couleurs().maisons).length > 0
  if (!(await proposer({ jeu: JEU, qui: 'lili', repliques: (deja ? T.REPROPOSER : T.PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), oui: 'Je viens avec toi !', approcher: () => h.approcher() }))) { await dit(T.PLUS_TARD); return false }
  let fait = false
  for (let tour = 0; ; tour++) {
    void dit(T.LIRE)
    const carte = await choisirCarte({
      titre: 'Quelle maison veux-tu repeindre ?', prendre: 'On y va !', classe: 'mots', classeCarte: 'mot-doux', lireEnsemble: h.lireEnsemble,
      cartes: aPeindre(couleurs().maisons, tour).map((id) => ({ id, texte: MOTS[id].texte })),
      orner: (c, b) => b.append(element('span', 'signature', MAISON_DE[c.id].replace('La maison de ', '').replace('La maison d’', '').replace('La boulangerie', 'Rosalie'))),
    })
    h.taire()
    if (!carte) { await dit(T.PLUS_TARD); return fait }
    const qui = carte.id
    if (qui === 'rosalie') await dit(T.CHEZ_ROSALIE)
    await h.devant(qui)
    if (!tour) void dit(T.PEINDRE)
    const m = await choisirPots(qui, { dire: h.dire, peindre: (r, p) => void h.peindre(qui, r, p) })
    h.taire()
    if (!m) { h.remettre(qui); await dit(T.PLUS_TARD); return fait }
    const t = couleurs()
    annexes.noter(JEU, { ...t, maisons: { ...t.maisons, [qui]: m } })
    fait = true
    await h.admirer(qui)
    await dit(reaction(qui, m))
    if (!tour) await dit(T.TIMIDE)
    if (qui === 'rosalie' && !t.enseignes.includes('rosalie')) {
      await h.versEnseigne('rosalie')
      await dit(T.ENSEIGNE_ROSALIE)
      if (await ecrireLEnseigne(h, 'rosalie')) await dit(T.ENSEIGNE_ROSALIE_FAITE)
    }
    const n = Object.keys(couleurs().maisons).length
    if (n >= POUR_LE_TIMBRE && !annexes.aReussi(JEU)) { await dit(T.MERCI); await gagnerTimbre(JEU, h.dire) }
    const auberge = n >= POUR_LE_TIMBRE && !couleurs().enseignes.includes('auberge')
    const suite = await montrerBoutons([{ id: 'encore', texte: '🎨 Une autre maison' }, ...(auberge ? [{ id: 'auberge', texte: '✏️ L’enseigne de l’auberge' }] : []), { id: 'assez', texte: 'Une autre fois' }])
    if (suite === 'auberge') {
      await h.versEnseigne('auberge')
      await dit(T.ENSEIGNE_AUBERGE)
      if (await ecrireLEnseigne(h, 'auberge')) await dit(T.ENSEIGNE_AUBERGE_FAITE)
      return true
    }
    if (suite !== 'encore') { await dit(T.PLUS_TARD); return true }
  }
}
