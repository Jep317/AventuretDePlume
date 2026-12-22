import { describe, expect, it } from 'vitest'
import { mayBeSpoken, speechOf } from '../noyau/voix'
import { QUI_CASE, type Pas } from '../noyau/types'
import { AVENTURE } from './index'
import { ARRIVEES_PROLOGUE, RELANCES_PROLOGUE } from './prologue'

/**
 * La tournée du village (fin du prologue) : répliques V1 à V19, validées provisoirement par Jérémie le 21/12
 * (« Je verrai les répliques en phase de test. Valide pour le moment »).
 */
const moment = (id: string) => AVENTURE.moments.find((m) => m.id === id)!
type Geste = Extract<Pas, { t: 'geste' }>
const geste = (id: string) => moment(id).pas.find((p) => p.t === 'geste') as Geste
const dits = (id: string) => moment(id).pas.flatMap((p) => (p.t === 'dit' ? [[p.cle ?? '', p.qui]] : []))

describe('tournée du village : les répliques V1 à V19', () => {
  it('fin du tri : Barnabé, Plume a vu les lettres voler (V0), Margot passe sans se poser (V1), puis Plume demande de lire le mot (V2) juste avant le défi', () => {
    expect(dits('fin-du-tri')).toEqual([['', 'barnabe'], ['V0', 'plume'], ['V1', 'margot'], ['V2', 'plume']])
    const p = moment('fin-du-tri').pas
    const v2 = p.findIndex((x) => x.t === 'dit' && x.cle === 'V2')
    expect(p[v2 + 1]).toMatchObject({ t: 'defi', defi: 'indices-de-margot' })
  })
  it('en arrivant : V3 sur la place (avant le banc), V5 dans la rue (avec une lettre à livrer)', () => {
    expect(ARRIVEES_PROLOGUE.map((a) => [a.lieu, a.dit.cle])).toEqual([
      ['village.place', 'V3'], ['village.rue-de-mirabou', 'V5'],
      // Les indices des lettres cachées (21/12) : retour sur la place, Rosalie qui appelle, la boulangerie, le quai.
      ['village.place', 'V3a'], ['village.place', 'V3b'], ['village.boulangerie', 'V12a'], ['port.quai', 'V14a'],
      // Cinq lettres remises : retour à la poste (une seule fois, où qu'on arrive dehors).
      ['village.place', 'V18a'], ['village.rue-de-mirabou', 'V18a'], ['village.boulangerie', 'V18a'], ['port.quai', 'V18a'], ['port.bout-du-quai', 'V18a'], ['village.rue-de-mirabou', 'V20'],
      // Une lettre pour quelqu'un d'ici.
      ['village.boulangerie', 'V5b.village.boulangerie'], ['port.bout-du-quai', 'V5b.port.bout-du-quai'], ['village.poste', 'V5b.village.poste'],
    ])
    for (const a of ARRIVEES_PROLOGUE) expect(mayBeSpoken(AVENTURE, a.dit.texte)).toBe(true)
    for (const r of RELANCES_PROLOGUE) expect(mayBeSpoken(AVENTURE, r.dit.texte)).toBe(true)
    expect(RELANCES_PROLOGUE.map((r) => [r.dit.cle, r.apres])).toEqual([['V2a', 0], ['V14b', 45]])
  })
  it('les indices ne disent rien avant leur heure, et se taisent une fois la lettre trouvée', () => {
    const quand = (cle: string) => ARRIVEES_PROLOGUE.find((a) => a.dit.cle === cle)!.si
    expect(JSON.stringify(quand('V3a'))).toContain('lettre-des-caisses')
    expect(JSON.stringify(quand('V3b'))).toContain('lettre-de-la-fenetre')
    expect(JSON.stringify(quand('V12a'))).toContain('lettre-de-la-fenetre')
    expect(JSON.stringify(quand('V14a'))).toContain('lettre-des-caisses')
    expect(JSON.stringify(RELANCES_PROLOGUE.find((r) => r.dit.cle === 'V14b')!.si)).toContain('lettre-des-caisses')
  })
  it('trouver une lettre : Plume le dit (V4, V6, V13, V15, V16)', () => {
    const trouve = (id: string) => geste(id).issues.find((o) => !o.aide)?.dit
    expect([trouve('lettre-sous-le-banc'), trouve('lettre-du-tilleul'), trouve('lettre-de-la-fenetre'), trouve('lettre-des-caisses'), trouve('lettre-du-filet')].map((d) => [d?.qui, d?.cle])).toEqual([
      ['plume', 'V4'], ['plume', 'V6'], ['plume', 'V13'], ['plume', 'V15'], ['plume', 'V16'],
    ])
  })
  it('livrer : chaque habitant remercie (V7 à V11) ; la mauvaise boîte, son habitant le dit (V12)', () => {
    expect(['l1', 'l2', 'l3', 'l4', 'l5'].map((l) => dits(`livrer.${l}`)[0])).toEqual([['V7', 'mila'], ['V8', 'lucien'], ['V9', 'hector'], ['V10', 'milo'], ['V11', 'lucie']])
    for (const l of ['l1', 'l2', 'l3', 'l4', 'l5']) expect(geste(`livrer.${l}`).issues.find((o) => o.aide)?.dit).toMatchObject({ qui: QUI_CASE, cle: 'V12' })
  })
  it('en main propre : Rosalie (V14), le capitaine (V17), Barnabé (V18) ; puis Plume au choix du soir (V19)', () => {
    expect(dits('remettre.recette')).toEqual([['V14', 'rosalie']])
    expect(dits('remettre.l8')).toEqual([['V17', 'capitaine']])
    expect(dits('remettre.l7')).toEqual([['V18', 'barnabe']])
    const p = moment('fin-du-prologue').pas
    expect(p[p.findIndex((x) => x.t === 'choix') - 1]).toMatchObject({ t: 'dit', qui: 'plume', cle: 'V19' })
  })
  it('la voix peut toutes les dire ; aucune ne dit où est une lettre avant que le mot de Margot soit lu', () => {
    for (const m of AVENTURE.moments) for (const p of m.pas) if (p.t === 'dit' && /^V\d+$/.test(p.cle ?? '')) expect(speechOf(AVENTURE, p)).not.toBeNull()
    const avantLecture = moment('fin-du-tri').pas.slice(0, moment('fin-du-tri').pas.findIndex((x) => x.t === 'defi'))
    expect(avantLecture.some((x) => x.t === 'dit' && /banc|arbre|tilleul|caisse|filet/i.test(x.texte))).toBe(false)
  })
})
