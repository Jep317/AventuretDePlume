// Le grand plan de la nuit de tempête, à lire et à toucher (lot CR3, 22/12 ; critique : au téléphone, le plan du mur
// tenait sur moins de la moitié de l'écran et les portraits faisaient 20 points). Une table de papier posée devant
// l'image de la poste, en plein écran : les lieux en grand, chacun avec son petit mot d'appel (à LIRE, 28 points au
// moins sur 915 × 412) ; en bas, la bande des portraits, gros comme la sacoche ; quand on tient un portrait, son mot
// s'écrit en grand sur une ligne, entre les lieux et la bande. On touche un portrait, puis un lieu ; un portrait déjà posé se reprend de la même façon, et
// la bande le raccroche. Rien ne brille d'avance ; rien ne dit où va qui : c'est le mot qu'on lit.
// La table est dessinée pour 915 × 412 et mise à l'échelle de l'écran : ce qui se lit garde sa taille relative.
// Rien ici ne connaît le moteur : la page qui l'ouvre donne les lieux, les aides, les textes, et dit oui ou non à chaque pose.
import './plan-nuit.css'

/** « Il fait tout noir ici ! » : le point d'exclamation ne passe pas seul à la ligne. */
const coller = (t: string) => t.replace(/ ([!?])/g, '\u00a0$1')

const IMAGES = import.meta.glob('../modele/portraits/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
/** L'image d'un portrait (modele/portraits, outils/portraits.cjs). */
export const portrait = (nom: string): string => IMAGES[`../modele/portraits/${nom}.png`] ?? ''

interface LieuDuPlan { id: string; nom: string; appel: string; de: string; portrait: string }
export interface AideDuPlan { id: string; nom: string; mot: string; portrait: string; lieu: string | null }
interface PlanNuit {
  /** Montre la table avec ce que le moteur sait (où est chacun). */
  ouvrir(lieux: LieuDuPlan[], aides: AideDuPlan[]): void
  /** Après une pose : où est chacun, maintenant. */
  regler(aides: AideDuPlan[]): void
  fermer(): void
  readonly ouvert: boolean
  /** Le portrait tenu (null : aucun). */
  readonly tenu: string | null
}

const L = 915, H = 412
/**
 * Monte la table (cachée). `placer` : l'enfant pose `aide` sur `lieu` (null : il le raccroche) ; rend faux si c'est
 * refusé. `partir` : il touche la porte. `voir` : il veut regarder la poste. `redire` : réentendre la consigne. `touche` : il a fait quelque chose (pour remettre les relances à zéro).
 */
export function planNuit(o: { placer(aide: string, lieu: string | null): boolean; partir(): void; voir(): void; redire(): void; touche?(): void }): PlanNuit {
  const fond = document.createElement('div')
  fond.id = 'plan-nuit'
  fond.hidden = true
  fond.innerHTML = `<div class="pn-table"><div class="pn-lieux"></div><p class="pn-mot vide"></p>
    <div class="pn-bande"><div class="pn-aides"></div>
    <div class="pn-boutons"><div class="pn-petits"><button id="pn-redire" aria-label="Réentendre">🔊</button><button id="pn-voir" aria-label="Regarder la poste">👀</button></div><button id="pn-partir"><span aria-hidden="true">🚪</span>Partir</button></div></div></div>`
  document.body.append(fond)
  const table = fond.querySelector<HTMLElement>('.pn-table')!
  const boiteLieux = fond.querySelector<HTMLElement>('.pn-lieux')!, boiteAides = fond.querySelector<HTMLElement>('.pn-aides')!, mot = fond.querySelector<HTMLElement>('.pn-mot')!
  // Dans le lien depuis le début, la page qui enchaîne garde deux ronds en bas à gauche (l'île, le plein écran) : la
  // bande leur laisse la place (112 points d'écran), pour qu'aucun portrait ne soit dessous.
  const reserve = document.documentElement.classList.contains('enchaine') ? 112 : 0
  const echelle = () => {
    const k = Math.min(innerWidth / L, innerHeight / H)
    table.style.transform = `translate(-50%, -50%) scale(${k})`
    fond.querySelector<HTMLElement>('.pn-bande')!.style.paddingLeft = `${Math.max(10, (reserve + 8 - (innerWidth - L * k) / 2) / k)}px`
  }
  addEventListener('resize', echelle)
  echelle()

  let aides: AideDuPlan[] = []
  let tenu: string | null = null
  function tenir(id: string | null): void {
    tenu = id
    const a = aides.find((x) => x.id === id)
    mot.classList.toggle('vide', !a)
    mot.textContent = coller(a?.mot ?? '')
    fond.querySelectorAll<HTMLElement>('[data-aide]').forEach((b) => b.classList.toggle('tenu', b.dataset.aide === id))
    fond.classList.toggle('tient', !!a)
  }
  function poser(lieu: string | null): void {
    const id = tenu
    if (!id) return
    const a = aides.find((x) => x.id === id)!
    tenir(null)
    if (a.lieu !== lieu) o.placer(id, lieu)
  }
  const bouton = (a: AideDuPlan, pose: boolean) => {
    const b = document.createElement('button')
    b.className = pose ? 'pn-pose' : 'pn-aide'
    b.dataset.aide = a.id
    b.setAttribute('aria-label', a.nom)
    b.innerHTML = `<img src="${a.portrait}" alt="" draggable="false">${pose ? '' : `<span>${a.nom.split(' ')[0]}</span>`}`
    b.onclick = (e) => {
      e.stopPropagation()
      o.touche?.()
      // Un portrait tenu, touché sur un autre déjà posé : il le rejoint (les portraits d'un lieu couvrent sa case).
      if (tenu && tenu !== a.id && pose) return poser(a.lieu)
      tenir(tenu === a.id ? null : a.id)
    }
    return b
  }
  function dessiner(): void {
    // Toute l'équipe est posée : le bouton « Partir » bat doucement (on guide la direction, pas une réponse à lire).
    fond.querySelector<HTMLElement>('#pn-partir')!.classList.toggle('pret', aides.length > 0 && aides.every((x) => x.lieu))
    // Personne n'est placé : « Partir » reste permis, mais petit et gris, ce n'est pas ce que l'écran propose d'abord (Jérémie, 26/12).
    fond.querySelector<HTMLElement>('#pn-partir')!.classList.toggle('seul', aides.every((x) => !x.lieu))
    boiteAides.innerHTML = ''
    for (const a of aides) {
      // La place de chacun reste dans la bande (vide quand il est posé) : on sait toujours combien ils sont.
      const place = document.createElement('div')
      place.className = 'pn-place'
      if (!a.lieu) place.append(bouton(a, false))
      boiteAides.append(place)
    }
    boiteLieux.querySelectorAll<HTMLElement>('.pn-lieu').forEach((c) => {
      const poses = c.querySelector<HTMLElement>('.pn-poses')!
      poses.innerHTML = ''
      for (const a of aides) if (a.lieu === c.dataset.lieu) poses.append(bouton(a, true))
    })
    tenir(aides.some((a) => a.id === tenu) ? tenu : null)
  }
  boiteAides.onclick = () => { o.touche?.(); poser(null) }
  fond.querySelector<HTMLElement>('#pn-partir')!.onclick = () => { tenir(null); o.partir() }
  fond.querySelector<HTMLElement>('#pn-voir')!.onclick = () => { tenir(null); o.voir() }
  fond.querySelector<HTMLElement>('#pn-redire')!.onclick = () => o.redire()

  return {
    ouvrir(lieux, a) {
      boiteLieux.innerHTML = ''
      for (const l of lieux) {
        const c = document.createElement('div')
        c.className = 'pn-lieu'
        c.dataset.lieu = l.id
        c.setAttribute('role', 'button')
        c.innerHTML = `<div class="pn-tete"><img src="${l.portrait}" alt="${l.de}" draggable="false"><b></b></div><p class="pn-appel"></p><div class="pn-poses"></div>`
        c.querySelector('b')!.textContent = l.nom
        c.querySelector('.pn-appel')!.textContent = coller(l.appel)
        c.onclick = () => { o.touche?.(); poser(l.id) }
        boiteLieux.append(c)
      }
      aides = a
      tenu = null
      dessiner()
      echelle()
      fond.hidden = false
    },
    regler(a) { aides = a; dessiner() },
    fermer() { tenir(null); fond.hidden = true },
    get ouvert() { return !fond.hidden },
    get tenu() { return tenu },
  }
}
