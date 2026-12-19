import { describe, expect, it } from 'vitest'
import { petiteHistoire } from '../epreuves/petite-histoire'
import type { Histoire } from './types'
import { verify, type Jeu } from './verificateur'

const jeu: Jeu = { compagnons: ['plain', 'costaud'], vestiaire: ['sac', 'lampe'] }

/** Rend les erreurs d'une copie de la petite histoire, abîmée exprès. */
function errorsAfter(abime: (h: Histoire) => void): string[] {
  const h = structuredClone(petiteHistoire())
  abime(h)
  return verify(h, jeu).erreurs.map((e) => `${e.ou} : ${e.quoi}`)
}

describe('vérificateur', () => {
  it('passe sur une histoire saine', () => {
    expect(verify(petiteHistoire(), jeu)).toEqual({ erreurs: [], manques: [] })
  })

  const cas: [string, (h: Histoire) => void, RegExp][] = [
    ['identifiant avec accent', (h) => { h.lieux[1].id = 'bé' }, /identifiant invalide/],
    ['identifiant en double', (h) => { h.objets.push({ id: 'cle', nom: 'x', encombrant: false }) }, /en double/],
    ['fait inconnu dans une condition', (h) => { h.lieux[0].sorties[0].si = { fait: 'fenetre', vaut: 'ouverte' } }, /fait inconnu : fenetre/],
    ['valeur impossible', (h) => { h.lieux[0].sorties[0].si = { fait: 'porte', vaut: 'entrouverte' } }, /valeur impossible/],
    ['valeur jamais écrite', (h) => { h.moments[1].pas = [{ t: 'geste', geste: 'toucher', sur: 'porte-el', issues: [{ id: 'bon', effets: [{ recompense: 'r1' }] }] }] }, /ne prend jamais la valeur ouverte/],
    ['défaire ce qui ne se défait jamais', (h) => { h.moments.push({ id: 'casse', tranche: 1, fois: 'une', pas: [{ t: 'effets', effets: [{ mettre: 'porte', a: 'fermee' }] }] }) }, /ne se défait jamais/],
    ['événement jamais écrit', (h) => { h.moments[2].si = { evenement: 'fantome' } }, /événement jamais écrit/],
    ['sortie sans retour', (h) => { h.lieux[1].sorties = [] }, /pas de sortie de retour/],
    ['lieu inaccessible', (h) => { h.lieux.push({ id: 'c', region: 'r', tranche: 1, sorties: [{ vers: 'a', sensUnique: true }] }) }, /aucun chemin/],
    ['vue en boucle', (h) => { h.vues[0].regles.push({ si: { vue: 'pain', vaut: 'rare' }, vaut: 'lente' }) }, /elle-même/],
    ['état visible qui cache les suivants', (h) => { h.elements[0].etats = [{ id: 'x' }, { id: 'y' }] }, /cache les suivants/],
    ['objet encombrant dans la sacoche', (h) => { h.moments[0].pas = [{ t: 'effets', effets: [{ donner: 'bloc' }, { donner: 'cle' }] }] }, /encombrant/],
    ['capacité par un compagnon inconnu', (h) => { h.capacites[0].donnePar.push({ compagnon: 'licorne-de-mer' }) }, /compagnon inconnu/],
    ['récompense ni unique ni plafonnée', (h) => { h.recompenses[0].uneFois = false }, /ni donnée une seule fois/],
    ['effet avant un geste', (h) => { h.moments[1].pas.unshift({ t: 'effets', effets: [{ evenement: 'tot' }] }) }, /avant un geste/],
    ['scène qui change le monde', (h) => { h.moments.push({ id: 'vu', tranche: 1, lieu: 'b', fois: 'une', scene: true, pas: [{ t: 'dit', qui: 'x', texte: 'parce que', parceQue: true }, { t: 'effets', effets: [{ mettre: 'vanne', a: 'fermee' }] }] }) }, /ne change rien/],
    ['scène sans « parce que »', (h) => { h.moments.push({ id: 'vu', tranche: 1, lieu: 'b', fois: 'une', scene: true, pas: [{ t: 'dit', qui: 'x', texte: 'tiens' }] }) }, /parce que/],
    ['moment d’une tranche qui dépend d’une tranche suivante', (h) => { h.moments[1].tranche = 2; h.moments[2].si = { joue: 'ouvrir' } }, /tranche suivante/],
    ['geste sur un élément qui n’est pas dans le lieu du moment', (h) => { h.moments[1].lieu = 'b' }, /n’est pas dans b/],
    ['geste sur un élément, dans un moment sans lieu', (h) => { delete h.moments[1].lieu }, /n’a pas de lieu/],
    ['geste sur un personnage qui ne vient jamais là', (h) => { h.personnages[0].ou = { matin: 'b' }; h.moments[1].pas = [{ t: 'geste', geste: 'glisser', sur: 'x', issues: [{ id: 'bon', effets: [{ mettre: 'porte', a: 'ouverte' }] }] }] }, /ne vient jamais dans a/],
    ['aide qui change le monde', (h) => { const p = h.moments[1].pas[0]; if (p.t === 'geste') p.issues[1].effets = [{ retirer: 'cle' }] }, /jamais de punition/],
    ['garantie non tenue', (h) => { h.garanties[0] = { type: 'ouvre', moment: 'fermer-vanne', alors: { fait: 'porte', vaut: 'ouverte' }, libelle: 'x' } }, /pas tenue/],
  ]
  for (const [nom, abime, attendu] of cas) {
    it(`refuse : ${nom}`, () => {
      const erreurs = errorsAfter(abime)
      expect(erreurs.some((e) => attendu.test(e)), erreurs.join('\n') || 'aucune erreur').toBe(true)
    })
  }

  describe('défis de lecture', () => {
    const avecDefi = (h: Histoire) => {
      h.personnages.push({ id: 'y', nom: 'Y', espece: 'pie' })
      h.defis.push({
        id: 'pancarte',
        tranche: 1,
        but: 'lire la pancarte',
        attendu: { type: 'un', parmi: ['a', 'b'], bon: 'a' },
        consigne: 'imprimerie',
        reponse: 'geste',
        constantes: ['porte'],
        versions: { P1: { texte: 'Ouvre la porte.' }, P3: { texte: 'Ouvre vite la porte.' }, P5: { aEcrire: 'version longue' } },
      })
      h.moments.push({ id: 'lire', tranche: 1, lieu: 'a', fois: 'une', pas: [{ t: 'defi', defi: 'pancarte' }] })
    }
    it('liste ce qui reste à écrire sans le compter comme une erreur', () => {
      const h = petiteHistoire()
      avecDefi(h)
      const r = verify(h, jeu)
      expect(r.erreurs).toEqual([])
      expect(r.manques).toEqual([{ ou: 'defi pancarte P5 (tranche 1)', quoi: 'version longue' }])
    })
    it('refuse un texte de défi dit à voix haute', () => {
      expect(errorsAfter((h) => { avecDefi(h); h.moments.push({ id: 'bavard', tranche: 1, lieu: 'a', fois: 'une', pas: [{ t: 'dit', qui: 'y', texte: 'Ouvre vite la porte.' }] }) }).join()).toMatch(/dit à voix haute/)
    })
    it('refuse des versions qui ne disent pas les mêmes faits', () => {
      expect(errorsAfter((h) => { avecDefi(h); h.defis[0].versions.P3 = { texte: 'Ouvre vite la fenêtre.' } }).join()).toMatch(/mêmes faits/)
    })
    it('refuse une réponse dans la même écriture que la consigne', () => {
      expect(errorsAfter((h) => { avecDefi(h); h.defis[0].reponse = 'etiquette-imprimerie' }).join()).toMatch(/même écriture/)
    })
    it('refuse une bonne réponse absente du choix', () => {
      expect(errorsAfter((h) => { avecDefi(h); h.defis[0].attendu = { type: 'un', parmi: ['b'], bon: 'a' } }).join()).toMatch(/pas proposée/)
    })
    const avecGeste = (h: Histoire, issues: { id: string; aide?: boolean }[]) => {
      avecDefi(h)
      h.moments.push({ id: 'choisir', tranche: 1, lieu: 'a', fois: 'une', pas: [{ t: 'geste', geste: 'toucher', sur: 'porte-el', defi: 'pancarte', issues }] })
    }
    it('accepte un geste dont les issues sont les réponses du défi', () => {
      const h = petiteHistoire()
      avecGeste(h, [{ id: 'a' }, { id: 'b', aide: true }])
      expect(verify(h, jeu).erreurs).toEqual([])
    })
    it('refuse un geste dont les issues ne sont pas les réponses du défi', () => {
      expect(errorsAfter((h) => avecGeste(h, [{ id: 'a' }, { id: 'c', aide: true }])).join()).toMatch(/ne sont pas les réponses du défi/)
    })
    it('refuse un geste qui fait avancer avec la mauvaise réponse', () => {
      expect(errorsAfter((h) => avecGeste(h, [{ id: 'a', aide: true }, { id: 'b' }])).join()).toMatch(/n’est pas la bonne réponse/)
    })
    it('refuse un moment qui utilise un défi d’une tranche suivante', () => {
      expect(errorsAfter((h) => { avecDefi(h); h.defis[0].tranche = 2 }).join()).toMatch(/défi pancarte, d’une tranche suivante/)
    })
    it('refuse un défi que personne n’utilise', () => {
      expect(errorsAfter((h) => { avecDefi(h); h.moments.pop() }).join()).toMatch(/aucun moment/)
    })
  })
})
