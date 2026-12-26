// Au pont, les rencontres : le gros rocher de la petite cascade (le passage de Gribouille), et Lino qui apprend à lire (jeu annexe 8 ; lino-lit.ts).
import { Vector3 } from 'three'
import { $, params, VERSION } from './page'
import { jouerSon } from './farces'
import { ecrire } from './lire'
import { Personnage } from './personnage'
import { leGrosRocher, type PageRocher } from './passage-rocher'
import { annexes, SANS_ANNEXES } from './annexes'
import { JEU as LINO_LIT, jouerLinoLit } from './lino-lit'
import { peutProposer, respirer } from './proposer'
import { VITE, type PagePont } from './pont-page'

export function monterRencontres(page: PagePont) {
  /** Plume quitte le pont pour une autre page (les grottes, le port). `jouer.html` garde le point de reprise d'ici : des
   *  grottes, on peut revenir à la rivière, et rien de ce qu'on y a fait n'est perdu. */
  // ─── Le gros rocher derrière le moulin et la petite cascade (le passage de Gribouille) ─────────────────────────────
  const VERS_ROCHER = params.has('rocher')
  let rocherVu = false
  /** Il se présente de lui-même une seule fois : le pont fini, juste AVANT de traverser, ou quand l'enfant se promène sur
   *  la rive (jamais avant d'avoir entendu la dispute) ; ensuite, il se touche quand on veut. Jamais une fois de l'autre
   *  côté : il ramenait Plume sur la rive qu'elle venait de quitter (Jérémie, 26/12). */
  const rocherAPresenter = () => !rocherVu && (VERS_ROCHER || (!SANS_ANNEXES && !page.propose('la-dispute') && !annexes.vu('passage.rocher')))
  async function auRocher(appeler: boolean): Promise<void> {
    rocherVu = true
    annexes.voir('passage.rocher')
    await leGrosRocher(pageRocher, VERSION === 'P5', appeler)
  }
  const rocherAvantDeTraverser = async (): Promise<void> => { if (rocherAPresenter()) await auRocher(true) }
  // ─── Lino lit (jeu annexe 8, lot JA7) : au bout du pont, dès que la dispute est entendue ─────────────────────────────
  const VERS_LINO_LIT = params.get('annexe') === LINO_LIT
  let linoVu = false
  let lacetDeLino: number | null = null
  /** Lino se touche pour qu'il lise ; il ne le demande de lui-même qu'une fois, quand une voie est finie. */
  const linoLa = () => !page.propose('la-dispute') && page.ici === 'riviere.rive-ouest' && page.B('lino').racine.visible
  const linoPropose = () => !linoVu && linoLa() && (VERS_LINO_LIT || (page.estOuvert() && peutProposer(LINO_LIT)))
  async function linoLit(): Promise<void> {
    linoVu = true
    const lino = page.B('lino'), [x, z] = page.PLACES.enfants[page.ENFANTS.indexOf('lino')], chezLui = new Vector3(x, page.PASSE_Y, z)
    const l0 = (lacetDeLino ??= page.lacets.get(lino) ?? lino.racine.rotation.y)          // (retouché pendant qu'il rentre, il est encore en chemin)
    // Entre ses frères et sœurs, il n'y a pas de place pour Plume : Lino vient au bout de la rangée, et elle à côté de lui
    // (Jérémie, 24/12 : elle se tenait dans Léo et les traversait tous).
    const p = new Vector3(-2.58, page.PASSE_Y, 0.98), aCote = new Vector3(p.x + 0.56, p.y, 0.86), VERS_NOUS = -0.5
    const fait = await jouerLinoLit({
      dire: Object.assign((qui: string, texte: string) => page.dire(qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      approcher: async () => {
        void page.cam.aller([p.x + 0.88, p.y + 0.85, p.z + 2.3, p.x + 0.35, p.y + 0.3, p.z, 40], 1.4 / VITE, { brute: true })
        // Elle passe d'abord ; il la suit.
        await page.sautiller(page.plume, [aCote], 0.4)
        page.lacets.set(page.plume, VERS_NOUS)          // de profil, une aile entrait dans le garde-corps
        await page.sautiller(lino, [new Vector3(chezLui.x, p.y, 0.8), new Vector3(p.x, p.y, 0.8), p.clone()], 0.3)
        page.tourner(lino, page.plume.racine.position)
      },
      fete: () => void page.gens.get('lino')!.vie.jouer('joie'),
    })
    respirer()
    void page.sautiller(lino, [new Vector3(p.x, p.y, 0.85), new Vector3(chezLui.x, p.y, 0.85), chezLui], 0.3).then(() => page.lacets.set(lino, l0))
    page.noter(fait ? 'Lino a lu son histoire' : 'Lino lit : une autre fois')
  }
  const lola = page.B('lola')
  let avantRocher: { plume: Vector3; lacet: number; lola: Vector3; lacetLola: number; visible: boolean; vue: number[] } | null = null
  const devantLeRocher = (): void => {
    page.ambiance('riviere.rive-ouest')
    const p = page.rocher.point(-1.15, 0.85), l = page.rocher.point(1.95, 1.2), m = page.rocher.point(0, 0)
    page.amener('plume', 'riviere.rive-ouest', p, Math.atan2(m.x - p.x, m.z - p.z))
    page.amener('lola', 'riviere.rive-ouest', l, Math.atan2(p.x - l.x, p.z - l.z))
    page.cam.poser(page.VUES.rocher)
  }
  const versLe = (b: Personnage, p?: Vector3) => { if (p) page.tourner(b, p) }
  const pageRocher: PageRocher = {
    rocher: page.rocher,
    dire: async (r, geste) => { await page.dire(r.qui, r.texte, false, geste) },
    toucher: page.attendreToucher,
    fermer: () => { page.nav.cacher(); page.pret = false; page.touche = null },
    occupee: () => !$('#bulle').hidden || !!page.aLu,
    lireAvec: (t) => { page.voix.couper(); if (t) void page.voix.dire('plume', t, { lireEnsemble: true }) },
    noter: page.noter,
    aller: async (points, r) => { await page.sautiller(page.plume, points.map((p) => page.auSol(p.x, p.z)), 0.35); versLe(page.plume, r) },
    vue: (v, duree = 1.4) => page.cam.aller(v, duree / VITE, { brute: true }),
    attendre: page.attendre,
    entrer: async (c, texte) => {
      await page.fondu(1)
      if (!c.ecrit.racine.userData.ecrit) { c.ecrit.racine.userData.ecrit = true; ecrire(page.R.renderer, c.ecrit, 'mots', texte, c.style, 3) }
      const L = page.LIEUX['riviere.cascade']
      if (!L.groupe.parent) page.R.monde.add(L.groupe)
      if (!c.groupe.parent) L.groupe.add(c.groupe)
      page.coin = c
      document.body.classList.add('en-boutique')
      page.ambiance('riviere.cascade')
      page.amener('plume', 'riviere.cascade', c.places.entree.clone(), Math.PI)
      page.cam.poser(c.vues.large)
      await page.fondu(0)
    },
    sortir: async () => {
      await page.fondu(1)
      page.coin = null
      document.body.classList.remove('en-boutique')
      devantLeRocher()
      await page.fondu(0)
    },
    geste: (nom) => void page.gens.get('plume')!.vie.jouer(nom),
    son: (nom) => { if (!params.has('muet')) jouerSon(nom) },
    mains: () => page.plume.racine.localToWorld(new Vector3(0, page.plume.fiche.taille * 0.45, page.plume.fiche.taille * 0.4)),
    direPanneau: Object.assign((qui: string, texte: string) => page.voix.dire(qui, texte, {}), { couper: () => page.voix.couper() }),
    devant: async (oui) => {
      await page.fondu(1)
      if (oui) {
        avantRocher = { plume: page.plume.racine.position.clone(), lacet: page.lacets.get(page.plume) ?? 0, lola: lola.racine.position.clone(), lacetLola: page.lacets.get(lola) ?? lola.racine.rotation.y, visible: lola.racine.visible, vue: page.cam.vue() }
        devantLeRocher()
      } else if (avantRocher) {
        const a = avantRocher
        avantRocher = null
        page.amener('plume', 'riviere.rive-ouest', a.plume, a.lacet)
        page.amener('lola', 'riviere.rive-ouest', a.lola, a.lacetLola)
        lola.racine.visible = a.visible
        page.cam.poser(a.vue)
      }
      await page.fondu(0)
    },
    cornes: (u) => { const v = page.gens.get('plume')!.vie; v.tenir('incliner', u, 0.35); v.tenir('accroupir', u * 0.5, 0.35) },
    pousser: (de, a, duree) => page.pendant(duree, (u) => {
      const k = de + (a - de) * page.lisse(u)
      page.rocher.pousser(k)
      page.plume.racine.position.copy(page.rocher.contre(Math.min(k, 0.45)))          // à la fin, il roule tout seul
    }),
  }

  return { rocherAPresenter, rocherAvantDeTraverser, auRocher, linoPropose, linoLit, linoLa }
}
