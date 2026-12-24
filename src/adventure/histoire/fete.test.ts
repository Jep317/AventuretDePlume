import { describe, expect, it } from 'vitest'
import { begin, leave, listActions, open, step, waiting } from '../noyau/actions'
import { repairGame, visibleState } from '../noyau/etat'
import { wander } from '../noyau/robot'
import { wordToDictate } from '../noyau/textes'
import type { Contexte, Etat, Valeur } from '../noyau/types'
import { sanitizeAdventure } from '../sauvegarde'
import {
  CARREFOURS, CARTONS, composerFete, FAITS_ATTENDUS, LUMIERES_DE_LA_LANTERNE, lumieresDeLaLanterne, MAX_PARCE_QUE, MOMENTS_FETE, PARCE_QUE, PARCE_QUE_DES_JEUX,
  type SouvenirsDeLaFete,
} from './fete'
import { avancerLaFete } from './fete-partie'
import { AVENTURE as h } from './index'
import { MOTS_D_ACTION } from './mots'
import laHaut from './parties-types/la-haut/la-haut-2026-12-22.json?raw'

/**
 * La fête de la Grande Lanterne (lot FM, 24/12). La promesse à tenir : TOUTE combinaison donne une fête. Deux façons de le
 * vérifier : la composition, sur toutes les combinaisons (fonction pure) ; le moteur, joué jusqu'au bout sur chaque valeur
 * et sur un échantillon de combinaisons tirées au sort (toujours les mêmes).
 */
const ctx: Contexte = { compagnon: 'robot', portes: [], outils: [], dictables: ['cadeau'] }
type Faits = Record<string, Valeur>

/** Tout ce que la fête lit, avec toutes ses valeurs. */
const CHOIX: Record<string, Valeur[]> = {
  'riviere.voie': ['aucune', 'augustin', 'firmin', 'partagee'],
  'tempete.bilan.observatoire': ['aucun', 'protege', 'abime'],
  'fete.lumiere': ['aucune', 'rose', 'guirlande'],
  'tempete.bilan.remise': ['aucun', 'protege', 'abime'],
  'tempete.bilan.alpage': ['aucun', 'protege', 'abime'],
  chevrette: ['aucune', 'clochette', 'au-sommet'],
  'gisele.promet-le-lait': [false, true],
  'rosalie.a-retrouve-sa-recette': [false, true],
  'mystere.devine': [false, true],
  'mystere.resolu': [false, true],
  'secret.barnabe': [false, true],
  'rosalie.tarte-offerte': [false, true],
  'pepin.rencontre': [false, true],
  'pepin.poeme': ['aucun', 'sans-nom', 'signe'],
  'horloge.etat': ['arretee', 'juste', 'lente'],
  'fete.heure': [false, true],
}
const CLES = Object.keys(CHOIX)
/** La vraie partie de robot, la journée « Là-haut » finie, à la poste un matin (partie type du 22/12), après la nuit de guet. */
const LENDEMAIN = repairGame(h, sanitizeAdventure(JSON.parse(laHaut)).parties.robot).etat
const matin = (faits: Faits = {}): Etat => open(h, { ...structuredClone(LENDEMAIN), faits: { ...LENDEMAIN.faits, ...Object.fromEntries(CLES.map((c) => [c, CHOIX[c][0]])), 'guet.fait': true, ...faits } }, ctx)
const etape = (e: Etat) => e.faits['fete.etape']
const jusqua = (e: Etat, a: string, reponses = {}) => avancerLaFete(h, e, ctx, (x) => etape(x) === a && !x.enCours, reponses)
const finie = (e: Etat) => e.faits['fete.faite'] === true && !e.enCours
const jouables = (e: Etat) => listActions(h, e, ctx).flatMap((a) => (a.type === 'jouer' ? [a.moment] : []))
const jouer = (e: Etat, moment: string) => begin(h, e, ctx, { type: 'jouer', moment, branches: [] })
/** Passe ce qui se montre et se dit, jusqu'au prochain geste ou choix ; rend aussi les répliques entendues. */
function ecouter(e: Etat): { e: Etat; dits: string[] } {
  const dits: string[] = []
  for (;;) {
    const w = waiting(h, e, ctx)
    if (!w || w.pas.t === 'geste' || w.pas.t === 'choix') return { e, dits }
    if (w.pas.t === 'dit') dits.push(w.pas.cle!)
    e = step(h, e, ctx)
  }
}
/** Un tirage toujours pareil. */
function tirage(graine: number) {
  let n = graine
  return () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648)
}
const melange = (n: number): Faits[] => { const t = tirage(2412); return Array.from({ length: n }, () => Object.fromEntries(CLES.map((c) => [c, CHOIX[c][Math.floor(t() * CHOIX[c].length)]]))) }

describe('composerFete : toute combinaison donne une fête', () => {
  it('sur toutes les combinaisons (les faits qui n’ont rien à voir entre eux sont croisés aussi)', () => {
    let n = 0
    const problemes: string[] = []
    // Le produit complet de ce que la composition lit (fete.heure et mystere.resolu ne changent rien à la fête : essayés plus bas).
    const lus = CLES.filter((c) => c !== 'fete.heure' && c !== 'mystere.resolu' && c !== 'tempete.bilan.remise')
    const essayer = (i: number, faits: Faits) => {
      if (i < lus.length) { for (const v of CHOIX[lus[i]]) { faits[lus[i]] = v; essayer(i + 1, faits) } return }
      n++
      const f = composerFete({ faits })
      const sujets = f.parceQue.map((p) => p.sujet)
      if (f.invites.length < 25 || !f.lumieres.includes('lentille') || !f.menu.gateau || f.parceQue.length > MAX_PARCE_QUE || !sujets.includes('mystere') || !sujets.includes('horloge') || new Set(sujets).size !== sujets.length)
        problemes.push(JSON.stringify(faits))
    }
    essayer(0, {})
    expect(n).toBe(lus.reduce((p, c) => p * CHOIX[c].length, 1))
    expect(problemes.slice(0, 3)).toEqual([])
  }, 60000)

  it('sans souvenir, ou avec un souvenir abîmé : on fait sans, jamais d’erreur', () => {
    const vide = composerFete()
    for (const x of [null, {}, { faits: null, jeux: null }, { faits: { chevrette: 3, 'horloge.etat': 'mauve', 'riviere.voie': null } }, { faits: [], jeux: 'non' }, { jeux: { constellations: 'x', facades: 'y', gourmandise: 4, piece: 'oui', chanson: [null] } }])
      expect(composerFete(x as unknown as SouvenirsDeLaFete)).toEqual(vide)
    expect(vide.lumieres).toEqual(['lentille'])
    expect(vide.decor).toMatchObject({ provisions: 'castors', barnabe: 'chaise', eclats: false })
    expect(vide.parceQue.map((p) => p.id)).toEqual(['mystere-surprise', 'horloge-arretee'])
  })

  it('ce que l’enfant a fait revient', () => {
    const f = composerFete({ faits: { 'riviere.voie': 'partagee', 'fete.lumiere': 'rose', chevrette: 'au-sommet', 'pepin.poeme': 'signe', 'pepin.rencontre': true, 'gisele.promet-le-lait': true, 'mystere.devine': true, 'secret.barnabe': true, 'horloge.etat': 'lente' } })
    expect(f.decor).toMatchObject({ provisions: 'deux-familles', barnabe: 'charrette' })
    expect(f.lumieres).toEqual([...LUMIERES_DE_LA_LANTERNE])
    expect(f.invites.find((i) => i.qui === 'chevrette')?.place).toBe('carrefour')
    expect(f.invites.find((i) => i.qui === 'pepin')?.place).toBe('estrade')
    expect([f.menu.gateau, f.musique.duo, f.revelation, f.horloge]).toEqual(['grand', true, { version: 'clin-d-oeil', barnabeSavait: true }, 'lente'])
    // Chevrette à l'abri : elle vient avec Gisèle. Elle ne manque jamais.
    expect(composerFete({ faits: { chevrette: 'clochette' } }).invites.find((i) => i.qui === 'chevrette')?.place).toBe('avec-les-autres')
    expect(composerFete({ faits: { 'fete.lumiere': 'guirlande', 'tempete.bilan.observatoire': 'abime' } })).toMatchObject({ lumieres: ['lentille'], decor: { eclats: true } })
  })

  it('huit « parce que » au plus, l’histoire d’abord, puis les jeux ; la chanson attend Pépin', () => {
    const jeux = { gourmandise: 'brioche', piece: true, constellations: ['ours'], facades: 3, chanson: ['a', 'b'], invention: true }
    const tout = composerFete({ faits: { 'riviere.voie': 'firmin', chevrette: 'clochette', 'pepin.poeme': 'sans-nom', 'gisele.promet-le-lait': true, 'rosalie.tarte-offerte': true }, jeux })
    expect(tout.parceQue.map((p) => p.sujet)).toEqual(['mystere', 'riviere', 'chevrette', 'pepin', 'horloge', 'gateau', 'tarte', 'jeux'])
    expect(tout.parceQue.at(-1)?.id).toBe('gourmandise')
    expect(tout.musique).toEqual({ flute: 'loin', chanson: ['a', 'b'], duo: false })
    const peu = composerFete({ jeux })
    expect(peu.parceQue.map((p) => p.id)).toEqual(['mystere-surprise', 'horloge-arretee', ...PARCE_QUE_DES_JEUX.map((p) => p.id)])
    expect(peu.musique).toMatchObject({ flute: 'aucune', chanson: null })
    for (const p of [...PARCE_QUE, ...PARCE_QUE_DES_JEUX]) expect(p.texte, p.id).toContain('parce que')
  })

  it('tous les invités ont une fiche, et ceux qui parlent un caractère', () => {
    const invites = new Set(composerFete({ faits: { 'pepin.poeme': 'signe' } }).invites.map((i) => i.qui))
    expect([...invites].filter((q) => !h.caracteres?.some((c) => c.id === q) && !h.personnages.some((p) => p.id === q))).toEqual([])
    expect(PARCE_QUE_DES_JEUX.filter((p) => !invites.has(p.qui))).toEqual([])
  })
})

describe('le moteur : la fête se joue jusqu’au bout, quoi qu’on ait vécu', () => {
  const cas: Faits[] = [{}, ...CLES.flatMap((c) => CHOIX[c].slice(1).map((v) => ({ [c]: v }))), ...melange(60)]
  it(`sur ${cas.length} parties : chaque valeur seule, puis des combinaisons tirées au sort`, () => {
    for (const [n, faits] of cas.entries()) {
      const note = JSON.stringify(faits), composee = composerFete({ faits })
      const lumiere = LUMIERES_DE_LA_LANTERNE[n % 3]
      const reponses = { 'on-y-va-quand-meme': 'on-y-va', 'choisir-la-lumiere': lumiere, 'qui-marche-devant': ['margot', 'gisele', 'mascotte'][n % 3], 'la-carte-postale': ['bois', 'fleurs', 'etoiles'][n % 3] }
      const fete = jusqua(matin(faits), 'allumee', reponses)
      // Ce que le moteur fait dire aux invités est exactement ce que la composition annonce.
      expect(jouables(fete).filter((m) => m.startsWith('parce-que.')).map((m) => m.slice(10)), note).toEqual(composee.parceQue.map((p) => p.id))
      const e = avancerLaFete(h, fete, ctx, finie, reponses)
      expect([e.lieu, e.moment, etape(e)], note).toEqual(['village.poste', 'matin', 'faite'])
      const lumieres = lumieresDeLaLanterne(e.faits)
      expect(lumieres[0], note).toBe(composee.lumieres.includes(lumiere) ? lumiere : composee.lumieres[0])
      expect(lumieres.every((l) => composee.lumieres.includes(l)) && new Set(lumieres).size === lumieres.length, note).toBe(true)
      expect(e.sacoche, note).toEqual(expect.arrayContaining(['clochette-des-gardiens', 'carte-postale-de-la-fete']))
      expect(e.journal.flatMap((x) => x.change).filter((c) => 'recompense' in c && c.recompense === 'fete-de-la-lanterne'), note).toHaveLength(1)
    }
  }, 120000)

  it('un enfant qui touche à tout finit quand même la fête, et ne reste jamais sans rien à faire', () => {
    for (let graine = 1; graine <= 12; graine++) {
      const [faits] = melange(graine).slice(-1)
      const perdu = wander(h, ctx, { graine, coups: 150, jourMax: LENDEMAIN.jour + 6, depuis: matin(faits), voir: (e) => { if (!waiting(h, e, ctx)) expect(listActions(h, e, ctx).length).toBeGreaterThan(0) } })
      expect(finie(avancerLaFete(h, perdu, ctx, finie)), `graine ${graine}`).toBe(true)
    }
  }, 120000)

  it('elle attend la nuit de guet, puis s’ouvre le lendemain matin', () => {
    expect(jouables(matin({ 'guet.fait': false }))).not.toContain('preparer-la-fete')
    const soirDuGuet = { ...matin({ 'guet.fait': false }), moment: 'soir' }
    const e = { ...soirDuGuet, faits: { ...soirDuGuet.faits, 'guet.fait': true }, depuis: { ...soirDuGuet.depuis, 'guet.fait': soirDuGuet.jour } }
    expect(jouables(e)).not.toContain('preparer-la-fete')
    const lendemain = ecouter(begin(h, e, ctx, { type: 'dormir' }))
    expect(lendemain.dits).toEqual(['FE1'])
    expect(jouables(lendemain.e)).toContain('preparer-la-fete')
  })
})

describe('Barnabé demande une seule fois', () => {
  const preparer = (e: Etat, r = 'preparer') => ecouter(step(h, ecouter(jouer(e, 'preparer-la-fete')).e, ctx, r))
  const repondre = (e: Etat, r: string) => ecouter(step(h, ecouter(jouer(e, 'on-y-va-quand-meme')).e, ctx, r))
  it('ce qui reste ouvert est dit, puis « Pas encore » laisse la fête attendre ; au retour, il ne redemande pas', () => {
    const demande = preparer(ecouter(matin()).e)
    expect(demande.dits).toEqual(['FE2', 'FE3', 'FE4'])
    const attend = repondre(demande.e, 'pas-encore')
    expect([etape(attend.e), attend.dits]).toEqual(['pas-encore', ['FE5']])
    const encore = preparer(attend.e)
    expect([etape(encore.e), encore.dits]).toEqual(['preparatifs', ['FE6', 'FE7', 'FE8']])
  })
  it('il ne nomme que ce qui reste ; tout est fini : il ne demande rien', () => {
    expect(preparer(ecouter(matin({ 'mystere.resolu': true })).e).dits).toEqual(['FE3', 'FE4'])
    expect(preparer(ecouter(matin({ 'horloge.etat': 'lente' })).e).dits).toEqual(['FE2', 'FE4'])
    expect(preparer(ecouter(matin({ 'mystere.resolu': true, 'horloge.etat': 'juste' })).e).dits).toEqual(['FE6', 'FE7', 'FE8'])
    expect(etape(repondre(preparer(ecouter(matin()).e).e, 'on-y-va').e)).toBe('preparatifs')
    expect(etape(preparer(ecouter(matin()).e, 'plus-tard').e)).toBe('a-venir')
  })
})

describe('les défis', () => {
  const pret = jusqua(matin({ 'mystere.resolu': true, 'horloge.etat': 'juste' }), 'preparatifs')
  it('les cartons : « soir » et « place » toujours ; le cadeau vient des dictées réussies, ou du mot de secours', () => {
    const mot = (c: keyof typeof CARTONS, dictables?: string[]) => wordToDictate(h, pret, { ...ctx, dictables }, `carton.${c}`)
    expect([mot('soir', []), mot('place', [])]).toEqual(['soir', 'place'])
    expect([mot('cadeau', ['repas']), mot('cadeau', ['cadeau', 'sac']), mot('cadeau', []), mot('cadeau', ['âne'])]).toEqual(['repas', 'cadeau', 'ballon', 'ballon'])
    // Sans une seule dictée réussie, les trois cartons s'écrivent.
    const sans: Contexte = { ...ctx, dictables: [] }
    expect(avancerLaFete(h, pret, sans, (e) => e.faits['fete.cartons'] === 3).faits['fete.cartons']).toBe(3)
  })

  const sentier = jusqua(pret, 'montee')
  it('les carrefours : le bon chemin est à gauche, à droite, au milieu ; une erreur ramène au panneau, rien n’est perdu', () => {
    expect(CARREFOURS.map((c) => c.planches.findIndex(([id]) => id === c.bon))).toEqual([0, 2, 1])
    for (const c of CARREFOURS) for (const [, mot] of c.planches) expect(Object.keys(MOTS_D_ACTION), mot).toContain(mot)
    let e = avancerLaFete(h, sentier, ctx, (x) => jouables(x).includes('carrefour.rocher'))
    e = ecouter(jouer(e, 'carrefour.rocher')).e
    for (const faux of ['lapins', 'savons']) {
      e = ecouter(step(h, e, ctx, faux)).e
      expect([waiting(h, e, ctx)?.moment.id, e.faits['montee.carrefour']]).toEqual(['carrefour.rocher', 0])
    }
    e = ecouter(step(h, e, ctx, 'sapins')).e
    expect(e.faits['montee.carrefour']).toBe(1)
    expect(jouables(e)).toEqual(expect.arrayContaining(['carrefour.pont', 'demander-de-l-aide.pont']))
    expect(jouables(e)).not.toContain('carrefour.rocher')
  })
  it('celui qui marche devant aide sans jamais dire un mot des planches', () => {
    for (const c of CARREFOURS) for (const [texte] of Object.values(c.aides)) for (const [, mot] of c.planches) expect(texte.toLowerCase(), `${c.id} : ${mot}`).not.toMatch(new RegExp(`(^|[^a-zà-ÿ])${mot.replace(/s$/, '')}s?([^a-zà-ÿ]|$)`))
    for (const d of ['margot', 'gisele', 'mascotte']) {
      const e = avancerLaFete(h, sentier, ctx, (x) => jouables(x).includes('carrefour.rocher'), { 'qui-marche-devant': d })
      expect(ecouter(jouer(e, 'demander-de-l-aide.rocher')).dits).toEqual([`FE27.rocher.${d}`])
      expect(jouables(ecouter(jouer(e, 'demander-de-l-aide.rocher')).e)).toContain('demander-de-l-aide.rocher')
    }
  })
  it('l’heure : à 8 heures on attend, à 8 heures et demie on y va ; l’horloge si elle est juste, sinon la montre d’Anatole', () => {
    for (const [horloge, cadran] of [['juste', 'horloge'], ['lente', 'montre-d-anatole'], ['arretee', 'montre-d-anatole']]) {
      let e = avancerLaFete(h, matin({ 'horloge.etat': horloge }), ctx, (x) => jouables(x).includes('est-ce-l-heure.trop-tot'), { 'on-y-va-quand-meme': 'on-y-va' })
      expect(visibleState(h, e, ctx, 'cadran-du-soir')).toBe(cadran)
      expect(jouables(e)).not.toContain('est-ce-l-heure.pile')
      e = ecouter(step(h, ecouter(jouer(e, 'est-ce-l-heure.trop-tot')).e, ctx, 'c-est-l-heure')).e
      expect(waiting(h, e, ctx)?.moment.id).toBe('est-ce-l-heure.trop-tot')
      e = ecouter(step(h, e, ctx, 'pas-encore')).e
      expect(jouables(e)).toContain('est-ce-l-heure.pile')
    }
  })
})

describe('les scènes changent avec la partie', () => {
  const repliques = (faits: Faits) => {
    const dits: string[] = []
    let e = matin(faits)
    avancerLaFete(h, e, ctx, (x) => { const w = waiting(h, x, ctx); if (w?.pas.t === 'dit') dits.push(w.pas.cle!); e = x; return finie(x) }, { 'on-y-va-quand-meme': 'on-y-va' })
    return dits
  }
  it('le secret de Mamie en deux versions, avec Barnabé qui savait ou non', () => {
    expect(repliques({ 'mystere.devine': true, 'secret.barnabe': true })).toEqual(expect.arrayContaining(['FE21', 'FE32', 'FE33', 'FE35']))
    const surprise = repliques({})
    expect(surprise).toEqual(expect.arrayContaining(['FE20', 'FE32', 'FE34', 'FE36']))
    for (const c of ['FE21', 'FE33', 'FE35']) expect(surprise).not.toContain(c)
  })
  it('la lentille trouvée ou offerte, Chevrette retrouvée ou déjà là, la chaise ou la charrette', () => {
    expect(repliques({ 'tempete.bilan.remise': 'abime', chevrette: 'au-sommet', 'riviere.voie': 'augustin' })).toEqual(expect.arrayContaining(['FE11', 'FE17', 'FE28']))
    const autre = repliques({ chevrette: 'clochette', 'riviere.voie': 'firmin' })
    expect(autre).toEqual(expect.arrayContaining(['FE12', 'FE18']))
    expect(autre).not.toContain('FE28')
  })
  it('une seule lumière possible : on ne propose pas d’en ajouter ; deux possibles : on peut en garder une seule', () => {
    expect(jusqua(matin(), 'montee', { 'on-y-va-quand-meme': 'on-y-va' }).joues['une-autre-lumiere']).toBeUndefined()
    const une = avancerLaFete(h, matin({ 'pepin.rencontre': true }), ctx, finie, { 'on-y-va-quand-meme': 'on-y-va', 'choisir-la-lumiere': 'lucioles', 'une-autre-lumiere': 'une-seule' })
    expect(lumieresDeLaLanterne(une.faits)).toEqual(['lucioles'])
    expect(lumieresDeLaLanterne(matin().faits)).toEqual([])
  })
  it('après la fête : la carte est affichée, l’île reste ouverte, et le sommet se revisite', () => {
    const e = avancerLaFete(h, matin(), ctx, finie, { 'on-y-va-quand-meme': 'on-y-va' })
    expect(visibleState(h, e, ctx, 'carte-affichee')).toBe('affichee')
    expect(jouables(e)).not.toContain('preparer-la-fete')
    expect(listActions(h, { ...e, lieu: 'montagne.alpage' }, ctx)).toContainEqual({ type: 'aller', vers: 'montagne.sentier' })
    expect(listActions(h, { ...e, lieu: 'montagne.sentier' }, ctx)).toContainEqual({ type: 'aller', vers: 'montagne.sommet' })
  })
})

describe('les fiches de la fête', () => {
  it('chaque étape dit ce qu’il faut faire ensuite : chaque moment automatique, sauf les passages et les retrouvailles, finit par une consigne', () => {
    const sans = MOMENTS_FETE.filter((m) => m.auto && !m.pas.some((p) => p.t === 'dit' && p.consigne)).map((m) => m.id)
    expect(sans).toEqual(['chevrette-sur-le-panneau', 'au-dessus-des-nuages'])
  })
  it('personne ne fait lire Suzette, et les faits des autres chapitres ne sont jamais écrits ici', () => {
    expect(MOMENTS_FETE.flatMap((m) => m.pas).some((p) => p.t === 'dit' && p.qui === 'suzette')).toBe(false)
    const ecrits = [...JSON.stringify(MOMENTS_FETE).matchAll(/"(?:mettre|ajouter)":"([^"]+)"/g)].map((x) => x[1])
    expect(ecrits.filter((f) => FAITS_ATTENDUS.some((a) => a.id === f))).toEqual([])
  })
  it('un fait attendu, une fois déclaré par son chapitre, a les valeurs que la fête lit', () => {
    for (const a of FAITS_ATTENDUS) {
      const f = h.faits.filter((x) => x.id === a.id)
      expect(f, a.id).toHaveLength(1)
      expect([f[0].valeurs, f[0].depart, !!(f[0].pourLaFete || f[0].libelle)], a.id).toEqual([a.valeurs, a.depart, true])
    }
  })
  it('un moment se quitte tant qu’il n’a rien changé, et se rejoue', () => {
    const e = ecouter(jouer(jusqua(matin({ 'mystere.resolu': true, 'horloge.etat': 'juste' }), 'preparatifs'), 'carton.soir')).e
    expect(jouables(leave(h, e, ctx))).toContain('carton.soir')
  })
})
