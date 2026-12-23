import { describe, expect, it } from 'vitest'
import { mayBeSpoken, speechOf } from '../noyau/voix'
import { play, start } from '../noyau/actions'
import { evalCondition, newGame } from '../noyau/etat'
import { upToTranche } from '../noyau/tranche'
import { QUI_CASE, type Contexte, type Pas } from '../noyau/types'
import { AVENTURE } from './index'
import { LETTRES } from './monde'
import { ADRESSES_DES_LETTRES, ARRIVEES_PROLOGUE, BUTS_PROLOGUE, CHOIX_DE_LA_PLACE, RELANCES_PROLOGUE } from './prologue'

/**
 * La tournée du village (fin du prologue) : répliques V1 à V19, validées provisoirement par Jérémie le 21/12
 * (« Je verrai les répliques en phase de test. Valide pour le moment »).
 */
const H = upToTranche(AVENTURE, 1)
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
  it('en arrivant : la sacoche, et les petits indices de l’arbre, de la fenêtre et de la boulangerie', () => {
    expect(ARRIVEES_PROLOGUE.map((a) => [a.lieu, a.dit.cle])).toEqual([['village.rue-de-mirabou', 'V6a'], ['village.rue-de-mirabou', 'V2a'], ['village.place', 'V3b'], ['village.boulangerie', 'V12a']])
    expect(RELANCES_PROLOGUE.map((r) => [r.dit.cle, r.apres])).toEqual([['V2a', 0], ['V14b', 45]])
    for (const d of [...ARRIVEES_PROLOGUE, ...BUTS_PROLOGUE, ...RELANCES_PROLOGUE].map((x) => x.dit).concat(CHOIX_DE_LA_PLACE)) expect(mayBeSpoken(AVENTURE, d.texte)).toBe(true)
    // Une clé = une réplique dite une fois.
    const cles = [...ARRIVEES_PROLOGUE, ...BUTS_PROLOGUE].map((x) => x.dit.cle)
    expect(new Set(cles).size).toBe(cles.length)
  })
  it('pas à pas : à chaque étape, un seul but, et dans tous les lieux de la tournée', () => {
    const LIEUX = ['village.poste', 'village.place', 'village.rue-de-mirabou', 'village.boulangerie', 'port.quai', 'port.bout-du-quai']
    const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
    let e = start(H, newGame(H, 'owl', 7), ctx)
    const but = (lieu: string) => BUTS_PROLOGUE.find((b) => b.lieu === lieu && evalCondition(H, { ...e, lieu }, ctx, b.si))
    const va = (...lieux: string[]) => { for (const vers of lieux) e = play(H, e, ctx, { type: 'aller', vers }) }
    const joue = (moment: string, ...branches: string[]) => { e = play(H, e, ctx, { type: 'jouer', moment, branches }) }
    const place = () => but('village.place')?.dit.cle
    expect(place()).toBeUndefined()                         // avant le mot de Margot : rien
    va('village.place', 'village.poste')
    joue('la-sacoche', 'prise')
    for (const l of ['l1', 'l2', 'l3']) joue(`trier.${l}`, 'bonne-case')
    joue('fin-du-tri')
    for (const l of LIEUX) expect(but(l), l).toBeDefined()
    expect(but('village.poste')!.vers).toBe('village.place')
    expect([place(), but('village.place')!.vers]).toEqual(['G1.1.village.place', 'village.rue-de-mirabou'])
    va('village.place', 'village.rue-de-mirabou')
    for (const l of ['l1', 'l2', 'l3']) joue(`livrer.${l}`, 'bonne-boite')
    for (const l of LIEUX) expect(but(l), l).toBeDefined()
    expect([place(), but('village.place')!.mot]).toEqual(['G2.0.village.place', true])
    va('village.place')
    joue('lettre-sous-le-banc', 'dessous')
    expect(place()).toBe('G1.2.village.place')              // celle du banc est pour la rue
    va('village.rue-de-mirabou')
    joue('livrer.l4', 'bonne-boite')
    for (const l of LIEUX) expect(but(l), l).toBeDefined()
    expect([place(), but('village.place')!.vers]).toEqual(['G3.0.village.place', 'port.quai'])
    va('village.place', 'port.quai')
    joue('lettre-des-caisses', 'trouvee')
    expect([place(), but('village.place')!.vers]).toEqual(['G4.0.village.place', 'village.poste'])
    expect(but('village.poste')!.dit.cle).toBe('V5b.village.poste')
    // L'arbre, la fenêtre et le filet manqués : la tournée peut se finir quand même.
    va('village.place', 'village.poste')
    joue('remettre.l7', 'donnee')
    expect(place()).toBe('G5.0.village.place')
    expect(evalCondition(H, e, ctx, moment('tournee-finie').si!)).toBe(true)
    expect(['lettre-du-tilleul', 'lettre-de-la-fenetre', 'lettre-du-filet'].some((m) => e.joues[m])).toBe(false)
  })
  it('une lettre trouvée dit toujours où aller : une adresse sur chacune, un but pour Rosalie et le Capitaine', () => {
    expect(Object.keys(ADRESSES_DES_LETTRES).sort()).toEqual(Object.keys(LETTRES).sort())
    const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
    const e = { ...start(H, newGame(H, 'owl', 7), ctx), joues: { 'lettre-sous-le-banc': 1, 'lettre-des-caisses': 1 }, sait: ['indices-de-margot.lus'], enCours: null } as unknown as ReturnType<typeof newGame>
    const but = (lieu: string, l: string) => BUTS_PROLOGUE.find((b) => b.lieu === lieu && evalCondition(H, { ...e, lieu, sacoche: [l] }, ctx, b.si))
    for (const [l, chez] of [['lettre-recette', 'village.boulangerie'], ['lettre.l8', 'port.bout-du-quai']]) {
      expect(but(chez, l)?.dit.cle).toBe(`V5b.${chez}`)
      for (const lieu of ['village.place', 'village.poste', 'port.quai']) { expect(but(lieu, l)?.dit.cle, `${l} ${lieu}`).toBe(`G6.0.${lieu}`); expect(but(lieu, l)?.vers).toBe('') }
    }
  })
  it('la tournée ne se finit pas sans la lettre du banc et celle du port', () => {
    const si = JSON.stringify(moment('tournee-finie').si)
    expect(si).toContain('lettre-sous-le-banc')
    expect(si).toContain('lettre-des-caisses')
  })
  it('tout est remis : Barnabé félicite sans rien demander ; s’il en manque une, il pose sa question', () => {
    const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
    const tout = ['livrer.l1', 'livrer.l2', 'livrer.l3', 'livrer.l4', 'livrer.l5', 'remettre.l7', 'remettre.l8', 'remettre.recette']
    const seJoue = (sans?: string) => {
      const joues = Object.fromEntries([...tout.filter((m) => m !== sans), 'lettre-sous-le-banc', 'lettre-des-caisses'].map((m) => [m, 1]))
      const e0 = start(H, newGame(H, 'owl', 7), ctx)
      const e = { ...e0, lieu: 'village.poste', joues, enCours: null, journal: [...e0.journal, { ...e0.journal[0], evenements: tout.slice(0, 5).map(() => ({ id: 'lettre.livree' })) }] } as unknown as ReturnType<typeof newGame>
      return ['tournee-finie', 'tournee-complete'].filter((m) => evalCondition(H, e, ctx, moment(m).si!))
    }
    expect(seJoue()).toEqual(['tournee-complete'])
    for (const m of ['remettre.l8', 'remettre.recette']) expect(seJoue(m), m).toEqual(['tournee-finie'])
    expect(moment('tournee-complete').pas.map((x) => x.t)).toEqual(['dit', 'effets'])
    // La question est la dernière chose entendue avant les boutons.
    expect(moment('tournee-finie').pas.at(-2)).toMatchObject({ t: 'dit', cle: 'V18c', consigne: true })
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
