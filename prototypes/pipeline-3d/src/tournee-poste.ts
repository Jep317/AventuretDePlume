// Dans la tournée, à la poste (lot JA4) : l'étagère des objets trouvés, que Milo vient tenir, et les cartes postales de Barnabé.
// Les jeux eux-mêmes : objets-trouves.ts et carte-postale.ts.
import { cartes, jouerCartePostale, lireLaReponse, relireLeMur, type HoteCarte } from './carte-postale'
import { carteObjet, reponseObjet } from './cartes-murales'
import { JEU as TROUVES, jouerObjetsTrouves } from './objets-trouves'
import { $ } from './page'
import { habillerTrouvailles, objetTrouve } from './trouves-objets'
import { peutProposer } from './proposer'
import { Group, Vector3 } from 'three'
import { waiting } from '../../../src/adventure/noyau/actions'
import { jalonner } from './navigation'
import { COURRIER, type PageTournee } from './tournee-page'

export function monterPoste(page: PageTournee) {
  /** Pas dans un moment de l'histoire (la question de Barnabé, « Ta tournée est finie ? », peut attendre). */
  const jeuxDeLaPoste = () => !COURRIER && page.etat.lieu === 'village.poste' && (!page.etat.enCours || waiting(page.H, page.etat, page.seance.ctx)?.pas.t === 'choix')
  const PRES_ETAGERE = new Vector3(0.45, 0, 0.3), SEUIL = new Vector3(2.35, 0, 0.03), DEVANT_PORTE = new Vector3(1.18, 0, 0.0)
  /** La place de Milo : contre le comptoir, à gauche de la porte vue d'ici. Devant l'étagère, il cachait la porte et prenait le doigt (Jérémie, 22/12). */
  /** Où s'arrête celui qui vient chercher son objet : devant Milo, sans le toucher (Hector est grand). */
  const A_L_ACCUEIL = new Vector3(1.22, 0, 0.24)
  const MILO_ICI = new Vector3(1.0, 0, -0.4), MILO_LACET = -0.45
  /** L'étagère de près, au bord droit de l'écran quelle que soit sa forme : l'annonce prend la gauche (debout, le haut). */
  function vueEtagere(): number[] {
    const forme = innerWidth / innerHeight, couche = forme > 1
    const haut = Math.max(1, (couche ? 1.95 : 1.08) / forme), large = haut * forme, d = Math.min(1.9, haut / 0.65)
    const z = 1.2 - (couche ? large / 2 - 0.53 : 0), y = couche ? 1.1 : 1.35
    return [page.MUR_DROIT - 0.1 - d, y + 0.06, z, page.MUR_DROIT - 0.1, y, z, (360 / Math.PI) * Math.atan(haut / 2 / d)]
  }
  /** Plume tournée vers la porte et vers Milo, sans nous tourner le dos. */
  const VERS_PORTE = 1.0
  const VUE_PORTE = [0.2, 1.0, 1.95, 0.95, 0.52, 0.2, 46]
  /** Milo tient l'étagère quand toute la rue a eu ses lettres, jusqu'au soir (la casquette de Barnabé est à eux deux). */
  async function installerMilo(): Promise<void> {
    if (COURRIER || page.etat.lieu !== 'village.poste' || !page.decor || !page.lettresDeLaRue() || page.etat.joues['fin-du-prologue'] || page.invites.has('milo')) return
    // S'il a encore à se présenter, il n'est pas déjà là : on le voit arriver (miloArrive).
    if (!page.etat.enCours && peutProposer(TROUVES)) return
    page.inviter('milo', await page.decorDe('village.rue-de-mirabou'), page.decor, MILO_ICI, MILO_LACET)
  }
  /** Milo pousse la porte et vient à sa place, sous nos yeux, avant de parler. */
  async function miloArrive(n: number): Promise<void> {
    const rue = await page.decorDe('village.rue-de-mirabou')
    page.encore(n)
    if (!page.inviter('milo', rue, page.decor!, SEUIL, -Math.PI / 2)) return
    rhabiller()
    page.noter('Milo arrive à la poste')
    page.lacet = VERS_PORTE
    void page.cam.aller(VUE_PORTE, 1.1)
    await page.suspendre(page.attendre(0.7))
    page.encore(n)
    await page.suspendre(page.faireMarcher('milo', [DEVANT_PORTE, MILO_ICI], MILO_LACET))
    page.encore(n)
  }
  async function miloRentre(): Promise<void> {
    if (!page.invites.has('milo')) return
    await page.faireMarcher('milo', [DEVANT_PORTE, SEUIL], Math.PI / 2)
    page.rentrer('milo')
  }
  /** Ce que chacun a retrouvé, mis (ou ôté : tout est reperdu), où qu'il soit. */
  const rhabiller = () => { for (const d of page.decors.values()) habillerTrouvailles([...d.gens.values()].map((g) => g.b)) }
  async function jouerLesTrouves(n: number): Promise<void> {
    const e = page.etagere!, d = page.decor!
    $('#fin-tournee').hidden = true          // la question de Barnabé attend ; elle revient après
    let porte: Group | null = null           // l'objet entre Plume et son propriétaire
    if (!page.invites.has('milo')) await miloArrive(n)
    const fait = await page.suspendre(jouerObjetsTrouves({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      approcher: async () => {
        void page.cam.aller(VUE_PORTE, 1.4)
        await page.suspendre(page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), PRES_ETAGERE], 0.36)))
        page.lacet = VERS_PORTE
      },
      ranger: (la) => { e.ranger(la); rhabiller() },
      voirEtagere: async () => { page.lacet = Math.PI / 2; await page.suspendre(page.cam.aller(vueEtagere(), 1.1, { brute: true })) },
      toucher: (la) => { const t = page.toucherZones(la.map((o) => `trouves#${o}`)); return { choix: t.choix.then((v) => v && v.slice(8)), annuler: t.annuler } },
      secouer: (o) => { const x = e.objets.get(o)!; void page.volants.animer(0.5, (u) => (x.rotation.z = 0.28 * Math.sin(u * Math.PI * 5) * (1 - u))) },
      appeler: async (qui, o) => {
        const x = e.objets.get(o)!
        porte = objetTrouve(o)
        x.getWorldPosition(porte.position)
        x.getWorldQuaternion(porte.quaternion)
        x.visible = false
        page.R.monde.add(porte)
        const vol = page.volants.voler(porte, page.devantDe('plume'), 0.9, 0.12)
        void page.cam.aller(VUE_PORTE, 1.1)
        if (qui !== 'milo') {
          page.inviter(qui, await page.decorDe('village.rue-de-mirabou'), d, SEUIL, -Math.PI / 2)
          rhabiller()
          await page.suspendre(page.faireMarcher(qui, [DEVANT_PORTE, A_L_ACCUEIL], -0.9))
        }
        await page.suspendre(vol)
        page.lacet = qui === 'milo' ? VERS_PORTE : Math.atan2(A_L_ACCUEIL.x - PRES_ETAGERE.x, A_L_ACCUEIL.z - PRES_ETAGERE.z) - 0.4
      },
      remettre: async (qui) => {
        await page.suspendre(page.volants.voler(porte!, page.devantDe(qui), 0.7, 0.2))
        porte!.removeFromParent()
        porte = null
        rhabiller()
        page.humeurs.set(qui, { content: 1 })
        page.seRejouir(qui)
      },
      raccompagner: async (qui) => {
        if (qui === 'milo') return
        await page.suspendre(page.faireMarcher(qui, [DEVANT_PORTE, SEUIL], Math.PI / 2))
        page.rentrer(qui)
      },
    }))
    page.encore(n)
    page.noter(fait ? 'les objets sont rendus' : 'les objets trouvés : une autre fois')
    await page.revenirEnVue(n)
  }
  const VUE_MUR = [0.35, 1.25, 1.5, -1.6, 1.1, 0.55, 44]
  async function jouerLesCartes(n: number, quoi: string): Promise<void> {
    const d = page.decor!, m = page.mur!
    $('#fin-tournee').hidden = true
    const h: HoteCarte = {
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      approcher: async () => { page.lacet = Math.atan2(-0.9, 1.2) },
      poster: async (c) => {
        const o = carteObjet(c.image), casier = d.T.meubles.get('casier')!.racine.getWorldPosition(new Vector3()).setY(0.85)
        o.position.copy(page.devantDe('plume'))
        page.R.monde.add(o)
        await page.suspendre(page.volants.voler(o, casier, 1.1, 0.25, 0.45))
        o.removeFromParent()
      },
      accrocher: async (c) => {
        m.ranger(cartes())
        const pose = m.objetDe(cartes(), c.recu)!, o = c.recu ? reponseObjet(c.a) : carteObjet(c.image)
        pose.visible = false
        void page.cam.aller(VUE_MUR, 1.2)
        o.position.copy(page.devantDe(c.recu ? 'plume' : 'barnabe'))
        o.rotation.y = Math.PI / 2
        page.R.monde.add(o)
        await page.suspendre(page.volants.voler(o, pose.getWorldPosition(new Vector3()), 1.3, 0.12))
        o.removeFromParent()
        pose.visible = true
        while (page.voix.parle) { await page.attendre(0.1); page.encore(n) }
        await page.attendre(0.6)
      },
    }
    if (quoi === 'mes-cartes') { await relireLeMur(h); return page.encore(n) }
    if (quoi === 'reponse') { page.reponseLa = false; await page.suspendre(lireLaReponse(h)); page.noter('la réponse est lue') } else page.noter((await page.suspendre(jouerCartePostale(h))) ? 'la carte est partie' : 'la carte postale : une autre fois')
    page.encore(n)
    await page.revenirEnVue(n)
  }

  return { jeuxDeLaPoste, jouerLesTrouves, jouerLesCartes, PRES_ETAGERE, VERS_PORTE, SEUIL, rhabiller, DEVANT_PORTE, A_L_ACCUEIL, installerMilo, miloRentre }
}
