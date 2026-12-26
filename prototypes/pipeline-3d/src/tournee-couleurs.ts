// Dans la tournée, après la tempête : Mirabou en couleurs (facades.ts) et la boîte à souhaits (souhaits.ts).
import { params } from './page'
import { jouerFacades } from './facades'
import { ENSEIGNES, type Enseigne, type Habitant } from './facades.textes'
import { jouerSouhaits } from './souhaits'
import * as COIN from './souhaits-place'
import imageBalancoire from './attente/souhait-balancoire.webp'
import imageKiosque from './attente/souhait-kiosque.webp'
import imageTable from './attente/souhait-table.webp'
import { Vector3 } from 'three'
import { jalonner } from './navigation'
import { ecarter } from './ecart'
import { jouerSon } from './farces'
import { COURRIER, TEMPETE_PASSEE, type PageTournee } from './tournee-page'

export function monterCouleurs(page: PageTournee) {

  // ─── Mirabou en couleurs (jeu 4) ─────────────────────────────────────────────────────────────────────────────────
  /** Lili est là (dans la rue, ou venue avec nous repeindre ailleurs) : seulement après la tempête. Installée sur
   *  la place près de Lucie, elle profite : elle ne propose rien, et ne prend pas le doigt qui vise la poste derrière elle. */
  const facadesOuvert = () => TEMPETE_PASSEE && !page.etat.enCours && !!page.decor?.gens.has('lili') && (page.etat.lieu !== 'village.place' || liliSuit)
  /** Lili nous suit d'un lieu à l'autre pendant qu'on repeint ; où elle se met en arrivant. */
  let liliSuit = false
  const LILI: Record<string, [number, number, number]> = { 'village.boulangerie': [-0.7, 1.7, 0.7], 'village.place': [-0.75, 0.75, 0.6] }
  /** Aller dans un autre lieu du village sans le toucher (le jeu y mène) : le moteur suit les vrais chemins. */
  async function allerPourLeJeu(n: number, lieu: string): Promise<void> {
    if (page.etat.lieu === lieu) return
    await page.fondu(1)
    page.encore(n)
    for (const vers of ['village.place', lieu]) if (page.etat.lieu !== vers) page.etat = page.aller(page.etat, { type: 'aller', vers })
    liliSuit = true
    await page.arriver(n, lieu, null)
    liliSuit = false
    page.majDecor()
  }
  /** Couché, le panneau des pots est à droite : la maison à gauche de l'image ; debout, il est en bas : la maison en haut. */
  const cotePots = () => (innerWidth > innerHeight ? { x: 1, y: 0 } : { x: 0, y: -1.2 })
  async function devantLaMaison(n: number, h: Habitant): Promise<void> {
    await allerPourLeJeu(n, h === 'rosalie' ? 'village.boulangerie' : 'village.rue-de-mirabou')
    const p = page.facades.ou(h)!
    const k = cotePots()
    if (h === 'rosalie') return page.cam.aller([1.7 * k.x, 1.6, 4.6, 1.7 * k.x, 1.5 + k.y, -0.2], 1.2)          // devant la fontaine, pas derrière
    // Devant les boîtes aux lettres et le coin de la poste, qui avancent sur le trottoir ; et l'on change de maison par la
    // rue, Lili côté maisons, Plume côté rue : au ras des façades, elles traversaient les boîtes (Jérémie, 24/12).
    const Z = -1.0, RUE_LILI = -0.3, RUE_PLUME = 0.55
    const X = h === 'mila' ? p.x - 0.08 : p.x - 0.95          // chez Mila, à gauche, c'est le mur de la poste
    page.presX = null
    void page.cam.aller([p.x + 2 * k.x, 1.75, 2.0, p.x + 2 * k.x, 1.5 + k.y, p.z], 1.6)
    const de = page.plume.racine.position.clone().setY(0), lili = page.decor!.gens.get('lili')!.b, dl = lili.racine.position.clone().setY(0)
    const parLaRue = (d: Vector3, rue: number, x: number) => [d, new Vector3(d.x, 0, rue), new Vector3(x, 0, rue), new Vector3(x, 0, Z)]
    await Promise.all([
      page.sautiller(jalonner(parLaRue(de, RUE_PLUME, X), 0.45)),
      page.faireMarcher('lili', ecarter(parLaRue(dl, RUE_LILI, p.x + 0.95), lili, page.autour().filter((b) => b !== lili), 0.35).slice(1), Math.PI - 0.5),
    ])
    page.encore(n)
    page.lacet = Math.PI + 0.5
  }
  /** Devant l'enseigne d'une façade, sur sa normale. */
  async function devantLEnseigne(n: number, e: Enseigne): Promise<void> {
    await allerPourLeJeu(n, e === 'auberge' ? 'village.place' : 'village.boulangerie')
    if (e === 'auberge') { await page.cam.aller([1.7, 3.6, 0.6, 2.2, 3.2, -4.0], 1.3); return page.encore(n) }
    const o = page.decor!.T.meubles.get('boulangerie')!, x = o.fiche.etiquettes!.find((y) => y.nom === 'enseigne')!
    const c = o.racine.localToWorld(new Vector3(...x.centre)), l = c.clone().add(new Vector3(...x.normale).transformDirection(o.racine.matrixWorld).multiplyScalar(2.3 + x.largeur * 0.6))
    await page.cam.aller([l.x, l.y - 0.15, l.z, c.x, c.y - 0.1, c.z], 1.3)
    page.encore(n)
  }
  async function jouerLesFacades(n: number): Promise<void> {
    const fait = await page.suspendre(jouerFacades({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      // À côté d'elle, pas devant : elle est toute petite.
      approcher: () => page.suspendre((async () => {
        const v = page.tete(page.decor!.gens.get('lili')!.b), ou = new Vector3(v.x - 0.75, 0, v.z + 0.4), de = page.plume.racine.position.clone().setY(0)
        page.presX = null
        void page.cam.aller([v.x + 0.1, 1.0, v.z + 2.7, v.x - 0.2, 0.42, v.z], 1.4)
        // Lili est peut-être devant une autre maison : on la rejoint par la rue, pas en passant contre Hector.
        const parLaRue = page.etat.lieu === 'village.rue-de-mirabou' && Math.abs(ou.x - de.x) > 1.5
        await page.sautiller(jalonner([de, ...(parLaRue ? [de.x, ou.x].map((x) => new Vector3(x, 0, 0.55)) : [new Vector3(de.x, 0, Math.max(de.z, ou.z))]), ou], 0.45))
        page.encore(n)
        page.lacet = Math.atan2(v.x - ou.x, v.z - ou.z)
      })()),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      devant: (h) => page.suspendre(devantLaMaison(n, h)),
      peindre: async (h, r, p) => { if (!params.has('muet')) jouerSon('pschit'); void page.decor?.gens.get('lili')?.vie.jouer('saluer', 0.8); page.noter(`peint : ${h}, ${r}, ${p}`); await page.facades.peindre(h, r, p, 1.1) },
      remettre: (h) => page.facades.remettre(h),
      admirer: async (h) => { page.seRejouir(h); page.seRejouir('lili'); void page.feter('joie', 0.6); await page.attendre(1.2) },
      versEnseigne: (e) => page.suspendre(devantLEnseigne(n, e)),
      ecrireEnseigne: async (e) => { page.majEnseignes(); if (!params.has('muet')) jouerSon('scintille'); page.noter(`enseigne : ${ENSEIGNES[e].ecrit}`); await page.attendre(1.6) },
    }))
    page.encore(n)
    page.noter(fait ? 'Mirabou a de nouvelles couleurs' : 'les couleurs : une autre fois')
    await page.revenirEnVue(n)
  }

  // ─── La boîte à souhaits (jeu 13) ────────────────────────────────────────────────────────────────────────────────
  /** Lucie est venue près de la boîte quand la rue a eu ses lettres (pas le matin où l'on part au moulin). */
  const souhaitsOuverts = () => page.etat.lieu === 'village.place' && !page.etat.enCours && !page.auMatin && !page.auDodo() && !!page.decor?.gens.has('lucie')
  /** En arrivant : Lucie est sur la place (chez elle, il n'y a qu'elle : on l'invite), et chacun profite de ce qui est construit. */
  async function installerAnnexes(lieu: string): Promise<void> {
    page.majEnseignes()
    const d = page.decor!
    if (liliSuit && LILI[lieu]) { const [x, z, l] = LILI[lieu]; page.inviter('lili', await page.decorDe('village.rue-de-mirabou'), d, new Vector3(x, 0, z), l) }
    if (lieu !== 'village.place' || page.auMatin || COURRIER || !page.lettresDeLaRue()) return
    const rue = await page.decorDe('village.rue-de-mirabou')
    page.inviter('lucie', rue, d, new Vector3(COIN.LUCIE[0], 0, COIN.LUCIE[1]), COIN.LUCIE[2])
    if (TEMPETE_PASSEE && !liliSuit && page.coinSouhaits!.montre) page.inviter('lili', rue, d, new Vector3(COIN.LUCIE[0], 0, COIN.LUCIE[1]), 0)
    sInstaller()
  }
  const sInstaller = () => page.coinSouhaits!.installer(['lucie', ...(liliSuit ? [] : ['lili'])].flatMap((id) => { const g = page.decor!.gens.get(id); return g ? [g.b] : [] }))
  async function jouerLesSouhaits(n: number): Promise<void> {
    const pas = new Vector3(COIN.PLUME[0], 0, COIN.PLUME[1])
    const fait = await page.suspendre(jouerSouhaits({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      approcher: () => page.suspendre((async () => {
        void page.cam.aller(page.coinSouhaits!.montre ? COIN.VUE_COIN : COIN.VUE_BOITE, 1.4)
        await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), new Vector3(COIN.PASSAGE[0], 0, COIN.PASSAGE[1]), pas], 0.45))
        page.encore(n)
        page.lacet = Math.atan2(COIN.LUCIE[0] - pas.x, COIN.LUCIE[1] - pas.z)
      })()),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      images: { balancoire: imageBalancoire, kiosque: imageKiosque, table: imageTable },
      construire: (c) => page.suspendre((async () => {
        await page.fondu(1)
        page.encore(n)
        page.coinSouhaits!.liberer()
        page.coinSouhaits!.montrer(c)
        sInstaller()
        page.cam.poser(COIN.VUE_COIN)
        for (let k = 0; k < 4; k++) { if (!params.has('muet')) jouerSon(k % 2 ? 'toc' : 'trois-coups'); await page.attendre(0.55); page.encore(n) }
        page.lacet = Math.atan2(COIN.EN[0] - pas.x, COIN.EN[1] - pas.z)
        page.noter(`construit : ${c}`)
        await page.fondu(0)
        page.encore(n)
        void page.feter('joie', 0.6)
      })()),
    }))
    page.encore(n)
    page.noter(fait ? 'un souhait est exaucé' : 'les souhaits : une autre fois')
    await page.revenirEnVue(n, COIN.PASSAGE)
  }

  return { facadesOuvert, souhaitsOuverts, jouerLesFacades, jouerLesSouhaits, installerAnnexes }
}
