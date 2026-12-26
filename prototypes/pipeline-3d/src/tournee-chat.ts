// Dans la tournée : le chat qui dort dans toute l'île, et son carnet sur le banc de la place (jeu annexe 21 ; siestes.ts).
import { annexes, disponible, SANS_ANNEXES } from './annexes'
import { MORCEAUX } from './chat'
import { bancVide, enCours as siestesEnCours, JEU as SIESTES, LeChat, lireSonCarnet, petitCarnet, trouverLeChat } from './siestes'
import { Vector3 } from 'three'
import { COURRIER, type PageTournee } from './tournee-page'

export function monterChat(page: PageTournee) {
  const leChat = new LeChat(page.R), sonCarnet = petitCarnet()
  const siestesOuvertes = () => !SANS_ANNEXES && !COURRIER && page.etat.lieu === 'village.place' && !page.etat.enCours && !page.auMatin && !page.auDodo() && !bancVide() && disponible(SIESTES) && !annexes.aReussi(SIESTES)
  const lesBouts = ['chat', ...Object.keys(MORCEAUX).map((m) => `chat.${m}`)]
  async function installerLeChat(): Promise<void> {
    if (COURRIER) return
    await leChat.installer(page.decor!.groupe, page.etat.lieu)
    // Au jardin par le panneau de la place, le lieu reste « la place » mais le banc du chat n'est pas là (écran noir, 24/12).
    const chat = page.decor!.objet('chat')?.racine
    if (page.etat.lieu !== 'village.place' || !chat) return
    const la = !bancVide()
    for (const x of lesBouts) { const o = page.decor!.objet(x); if (o) o.racine.visible = la }
    chat.parent!.add(sonCarnet)
    sonCarnet.position.copy(chat.position).add(new Vector3(0.72, 0, 0.04))
    sonCarnet.rotation.y = 0.35
    sonCarnet.visible = la && !SANS_ANNEXES && !siestesEnCours() && !annexes.aReussi(SIESTES) && disponible(SIESTES)
  }
  const hoteSiestes = (n: number) => ({
    dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
    taire: () => page.voix.couper(),
    lireEnsemble: (texte: string) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
    noter: page.noter,
    approcher: () => {
      if (page.etat.lieu !== 'village.place') return page.suspendre(page.cam.aller(leChat.vue(page.R.camera.position), 1.1, { brute: true }))
      const p = page.decor!.objet('chat')!.racine.getWorldPosition(new Vector3())
      return page.suspendre(page.cam.aller([p.x + 1.1, p.y + 0.95, p.z + 2.1, p.x + 0.35, p.y - 0.3, p.z], 1.1))
    },
    partir: () => page.suspendre((async () => {
      sonCarnet.visible = false
      await page.fondu(1)
      await installerLeChat()
      await page.fondu(0)
      page.encore(n)
    })()),
  })
  async function chercherLeChat(n: number): Promise<void> {
    const fait = await page.suspendre(page.etat.lieu === 'village.place' ? lireSonCarnet(hoteSiestes(n)) : trouverLeChat(page.etat.lieu, hoteSiestes(n)))
    page.encore(n)
    page.noter(fait ? 'une sieste de plus' : 'le chat : une autre fois')
    await page.revenirEnVue(n)
  }

  return { leChat, sonCarnet, siestesOuvertes, chercherLeChat, hoteSiestes, installerLeChat }
}
