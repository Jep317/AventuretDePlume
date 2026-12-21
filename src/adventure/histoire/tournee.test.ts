import { describe, expect, it } from 'vitest'
import { mayBeSpoken, speechOf } from '../noyau/voix'
import { QUI_CASE, type Pas } from '../noyau/types'
import { AVENTURE } from './index'
import { ARRIVEES_PROLOGUE } from './prologue'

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
    expect(ARRIVEES_PROLOGUE.map((a) => [a.lieu, a.dit.cle])).toEqual([['village.place', 'V3'], ['village.rue-de-mirabou', 'V5']])
    for (const a of ARRIVEES_PROLOGUE) expect(mayBeSpoken(AVENTURE, a.dit.texte)).toBe(true)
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
