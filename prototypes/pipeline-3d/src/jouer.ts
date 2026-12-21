// Le prologue d'un bout à l'autre (jouer.html) : la traversée et l'arrivée au quai, la poste (sacoche, tri), puis la
// tournée du village jusqu'au choix du soir ; puis, le lendemain matin, le pont du moulin (lot PF1 : découverte et pont réparé). Chaque tableau garde sa page (arrivee, tri, tournee) : il est chargé ici
// dans un cadre plein écran, en mode enchaîné (src/enchaine.ts : rien que l'image, il prévient quand il a fini).
// Le tableau suivant se charge pendant que l'écran est noir ; il ne part qu'au toucher de l'enfant sur cette page :
// ce toucher rend la voix permise dans le cadre (même origine) et garde le plein écran.
// Sans plein écran possible (iPhone), la page s'ajoute à l'écran d'accueil pour être jouée sans barre.
import './jouer.css'

// `enchaine` : le tableau d'avant finit par un toucher de l'enfant DANS L'IMAGE (l'arrivée : il touche le panneau ou la
// rue de la poste, navigation commune) ; pas de bouton entre les deux, l'écran reste noir le temps que celui-ci se
// charge, puis il part seul (la voix y est permise : le cadre a `allow="autoplay"` et la page a déjà été touchée).
// Son `bouton` ne sert que si l'on commence par lui (`#tableau=tri`).
const TABLEAUX: { page: string; bouton: string; titre?: string; enchaine?: boolean }[] = [
  { page: 'arrivee.html', bouton: '⛵ Monter à bord' },
  { page: 'tri.html', bouton: 'Aller à la poste ▶', enchaine: true },
  { page: 'tournee.html', bouton: 'Continuer ▶' },
  { page: 'pont.html', bouton: 'Aller voir le pont ▶', titre: 'Le lendemain matin…' },
]
// La maison : le jeu, à côté de cette page (index.html), ou l'adresse donnée par `#maison=…`.
const params = new URLSearchParams(location.hash.slice(1))
const MAISON = params.get('maison') ?? 'index.html'
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!

let rang = 0
let cadre: HTMLIFrameElement | null = null
let pret = false
let seul = false                 // ce tableau part sans bouton (enchaîné au toucher de l'enfant dans le précédent)

function charger(i: number): void {
  rang = i
  pret = false
  seul = false
  cadre?.remove()
  cadre = document.createElement('iframe')
  cadre.allow = 'autoplay; fullscreen; microphone'
  cadre.title = 'Le prologue'
  cadre.src = `${TABLEAUX[i].page}#partie&attendre${location.hash.length > 1 ? '&' + location.hash.slice(1) : ''}`
  $('#scene').append(cadre)
  const b = $<HTMLButtonElement>('#aller')
  b.disabled = true
  b.textContent = 'Un instant…'
}

function ecran(titre: string | null, quitter = false): void {
  $('#carte').hidden = false
  $('#carte').classList.toggle('noir', rang > 0 || quitter)
  $('.titre').textContent = titre ?? ''
  $('.titre').hidden = !titre
  $('#aller').hidden = quitter
  document.querySelectorAll('#carte .fin').forEach((e) => e.remove())
  if (quitter) {
    const p = document.createElement('div')
    p.className = 'fin'
    const ile = document.createElement('button'); ile.textContent = "🏝️ Retour à l'île"; ile.onclick = () => location.assign(MAISON)
    const encore = document.createElement('button'); encore.textContent = '↻ Rejouer'; encore.className = 'clair'; encore.onclick = () => { ecran('Les aventures de Plume'); charger(0) }
    p.append(ile, encore)
    $('.boite').append(p)
  }
}

addEventListener('message', (e) => {
  if (e.source !== cadre?.contentWindow) return
  const m = e.data as { plume?: boolean; pret?: boolean; fin?: boolean }
  if (!m?.plume) return
  if (m.pret) {
    pret = true
    if (seul) return partir()
    const b = $<HTMLButtonElement>('#aller')
    b.disabled = false
    b.textContent = TABLEAUX[rang].bouton
  }
  if (m.fin) {
    if (rang + 1 < TABLEAUX.length) {
      charger(rang + 1)
      seul = !!TABLEAUX[rang].enchaine
      ecran(TABLEAUX[rang].titre ?? null)
      if (seul) $('#aller').hidden = true
    }
    else { cadre?.remove(); cadre = null; ecran('À suivre !', true) }
  }
})

// Le toucher de l'enfant : plein écran (couché sur un téléphone), puis le tableau part.
$('#aller').onclick = () => { pleinEcran(); partir() }
function partir(): void {
  if (!pret || !cadre) return
  seul = false
  $('#carte').hidden = true
  cadre.contentWindow?.postMessage({ go: true }, '*')
  cadre.focus()
}

const peutPlein = !!document.documentElement.requestFullscreen
function pleinEcran(): void {
  if (!peutPlein || document.fullscreenElement) return
  document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => {})
}
$('#plein').hidden = !peutPlein
$('#plein').onclick = () => (document.fullscreenElement ? void document.exitFullscreen() : pleinEcran())
$('#maison').onclick = () => location.assign(MAISON)

// `#tableau=pont` : commencer à ce tableau (pour essayer le dernier sans rejouer tout le prologue).
const depart = Math.max(0, TABLEAUX.findIndex((t) => t.page === `${params.get('tableau')}.html`))
ecran(depart ? TABLEAUX[depart].titre ?? null : 'Les aventures de Plume')
charger(depart)

// Pour le robot (outils/jouer-prologue.cjs).
declare global { interface Window { prologue: unknown } }
window.prologue = { etat: () => ({ rang, page: TABLEAUX[rang].page, pret, carte: !$('#carte').hidden, bouton: $('#aller').textContent, fin: !!document.querySelector('#carte .fin') }) }
