// Le prologue d'un bout à l'autre (jouer.html) : la traversée et l'arrivée au quai, la poste (sacoche, tri), puis la
// tournée du village jusqu'au choix du soir ; puis, le lendemain matin, le pont du moulin (lot PF1 : découverte et pont réparé). Chaque tableau garde sa page (arrivee, tri, tournee) : il est chargé ici
// dans un cadre plein écran, en mode enchaîné (src/enchaine.ts : rien que l'image, il prévient quand il a fini).
// Le tableau suivant se charge pendant que l'écran est noir ; il ne part qu'au toucher de l'enfant sur cette page :
// ce toucher rend la voix permise dans le cadre (même origine) et garde le plein écran.
// Sans plein écran possible (iPhone), la page s'ajoute à l'écran d'accueil pour être jouée sans barre.
import './jouer.css'
import { lireDAvance, suspendre } from './avance'
import { HEROS } from './heros'
import { pourHeros } from './heros-textes'

// `enchaine` : le tableau d'avant finit par un toucher de l'enfant DANS L'IMAGE (l'arrivée : il touche le panneau ou la
// rue de la poste, navigation commune) ; pas de bouton entre les deux, l'écran reste noir le temps que celui-ci se
// charge, puis il part seul (la voix y est permise : le cadre a `allow="autoplay"` et la page a déjà été touchée).
// Son `bouton` ne sert que si l'on commence par lui (`#tableau=tri`).
type Tableau = { page: string; bouton: string; titre?: string; enchaine?: boolean }
const TABLEAUX: Tableau[] = [
  { page: 'arrivee.html', bouton: '⛵ Monter à bord' },
  { page: 'tri.html', bouton: 'Aller à la poste ▶', enchaine: true },
  { page: 'tournee.html', bouton: 'Continuer ▶' },
  { page: 'pont.html', bouton: 'Aller voir le pont ▶', enchaine: true },
]
// Après le pont, la suite dépend de la partie (lot TR, 22/12) : chaque tableau dit en finissant comment il a fini
// (signalerFin(suite)). Le pont : par où Plume traverse → la rive est (rive-est.html#arrivee=pont|passerelle|radeau) ;
// la rive est, au soir du baromètre → la nuit de tempête (nuit.html#voie=… d'après la voie de la rivière) ; la nuit, si
// Augustin et Firmin ont veillé ensemble et que la dispute est encore ouverte → le matin à la rivière
// (pont.html#apres-tempete) ; puis la journée là-haut (montagne.html, réunion 2) selon ce que la nuit a laissé à
// l'alpage et à l'observatoire. Les grottes (grottes-jeu) et le bateau des loutres (bateau) finissent à la rive est :
// on les commence par `#tableau=grottes-jeu` ou `#tableau=bateau` (le pont n'y mène pas encore).
const VOIE_NUIT: Record<string, string> = { augustin: 'A', firmin: 'B', partagee: 'passe', aucune: 'aucune' }
let voieRiviere = 'aucune'
let avecPlan = false
/** Ce que la nuit a laissé là-haut (alpage, observatoire : protege | abime) et si la pomme de Lucie est dans la sacoche. */
let laHaut = ''
const montagne = (): Tableau => ({ page: `montagne.html#voie=${VOIE_NUIT[voieRiviere] ?? 'aucune'}${laHaut}`, bouton: 'Monter là-haut ▶', titre: 'La journée là-haut' })
function suite(page: string, s: Record<string, string> | undefined): Tableau | null {
  const nom = page.split('#')[0]
  if (page.includes('apres-tempete')) { voieRiviere = s?.voie ?? voieRiviere; return montagne() }
  if (nom === 'montagne.html') return null   // le retour à la poste : fin du lien pour l'instant
  if (nom === 'nuit.html') laHaut = (['alpage', 'observatoire', 'pomme'] as const).map((k) => (s?.[k] ? `&${k}=${s[k]}` : '')).join('')
  if (s?.vers === 'rive-est') {
    voieRiviere = s.voie ?? 'aucune'
    avecPlan = s.plan === '1'
    return { page: `rive-est.html#arrivee=${s.arrivee ?? 'pont'}`, bouton: 'Continuer ▶', titre: 'Sur la rive est…' }
  }
  if (nom === 'grottes-jeu.html') return { page: 'rive-est.html#arrivee=grottes', bouton: 'Continuer ▶' }
  if (nom === 'bateau.html') return { page: 'rive-est.html#arrivee=crique', bouton: 'Continuer ▶' }
  if (s?.vers === 'nuit') return { page: `nuit.html#voie=${VOIE_NUIT[voieRiviere] ?? 'aucune'}`, bouton: '▶ Rentrer à la poste', titre: 'La nuit de tempête' }
  if (nom === 'nuit.html' && s?.ensemble === '1' && voieRiviere === 'aucune')
    return { page: `pont.html#apres-tempete${avecPlan ? '=plan' : ''}`, bouton: 'Aller à la rivière ▶', titre: 'Le lendemain matin…' }
  if (nom === 'nuit.html') return montagne()
  return null
}
let liste: Tableau[] = [...TABLEAUX]

// La maison : le jeu, à côté de cette page (index.html), ou l'adresse donnée par `#maison=…`.
const params = new URLSearchParams(location.hash.slice(1))
const MAISON = params.get('maison') ?? 'index.html'
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!

// ─── Une aventure par mascotte, chacune gardée (choix de Jérémie, 22/12) ───
// Le dernier tableau commencé par chaque mascotte, sur l'appareil, à part de la sauvegarde du jeu. On reprend au DÉBUT de ce
// tableau. « Recommencer » n'efface rien tout de suite : la partie gardée n'est remplacée qu'au deuxième tableau atteint.
const CLE = 'plume.aventure3d'
interface Gardee { tableau: Tableau; voieRiviere: string; avecPlan: boolean; laHaut: string }
const gardees = (): Record<string, Gardee> => { try { return JSON.parse(localStorage.getItem(CLE) ?? '{}') ?? {} } catch { return {} } }
function garder(): void {
  if (!rang || params.has('tableau') || params.has('seulement')) return
  try { localStorage.setItem(CLE, JSON.stringify({ ...gardees(), [HEROS]: { tableau: liste[rang], voieRiviere, avecPlan, laHaut } satisfies Gardee })) } catch { /* stockage refusé : on joue sans garder */ }
}
/** Se remet au tableau gardé ; faux s'il n'y en a pas (ou s'il vient d'une page qui n'existe plus). */
function reprendre(): boolean {
  const g = gardees()[HEROS]
  if (!g?.tableau?.page || !/^[a-z-]+\.html(#[\w=&.-]*)?$/.test(g.tableau.page)) return false
  const i = TABLEAUX.findIndex((t) => t.page === g.tableau.page)
  if (i === 0) return false
  liste = i > 0 ? [...TABLEAUX] : [...TABLEAUX, g.tableau]
  rang = i > 0 ? i : liste.length - 1
  voieRiviere = g.voieRiviere; avecPlan = g.avecPlan; laHaut = g.laHaut
  return true
}
function duDebut(): void {
  if (!params.has('seulement')) liste = [...TABLEAUX]
  voieRiviere = 'aucune'; avecPlan = false; laHaut = ''
  rang = 0
  ecran(TITRE)
  charger(0)
}

const TITRE = pourHeros('Les aventures de Plume')
let rang = 0
let cadre: HTMLIFrameElement | null = null
let pret = false
/** Le tableau gardé qu'on propose de continuer (son bouton le dit). */
let reprise = ''
let seul = false                 // ce tableau part sans bouton (enchaîné au toucher de l'enfant dans le précédent)

function charger(i: number): void {
  suspendre()                    // la lecture d'avance (src/avance.ts) laisse la ligne au tableau qui se charge
  rang = i
  pret = false
  seul = false
  cadre?.remove()
  cadre = document.createElement('iframe')
  cadre.allow = 'autoplay; fullscreen; microphone'
  cadre.title = 'Le prologue'
  const [fichier, propre] = liste[i].page.split('#')
  cadre.src = `${fichier}#partie&attendre${propre ? '&' + propre : ''}${location.hash.length > 1 ? '&' + location.hash.slice(1) : ''}`
  $('#scene').append(cadre)
  const b = $<HTMLButtonElement>('#aller')
  b.disabled = true
  b.textContent = 'Un instant…'
}

function ecran(titre: string | null, quitter = false): void {
  reprise = ''
  document.querySelector('#du-debut')?.remove()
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
    const encore = document.createElement('button'); encore.textContent = '↻ Rejouer'; encore.className = 'clair'; encore.onclick = duDebut
    p.append(ile, encore)
    $('.boite').append(p)
  }
}

addEventListener('message', (e) => {
  if (e.source !== cadre?.contentWindow) return
  const m = e.data as { plume?: boolean; pret?: boolean; fin?: boolean; suite?: Record<string, string> }
  if (!m?.plume) return
  if (m.pret) {
    pret = true
    if (seul) return partir()
    const b = $<HTMLButtonElement>('#aller')
    b.disabled = false
    b.textContent = reprise === liste[rang].page ? '▶ Continuer l’aventure' : liste[rang].bouton
  }
  if (m.fin) {
    if (rang + 1 >= liste.length && !params.has('seulement')) { const t = suite(liste[rang].page, m.suite); if (t) liste.push(t) }
    if (rang + 1 < liste.length) {
      charger(rang + 1)
      seul = !!liste[rang].enchaine
      ecran(liste[rang].titre ?? null)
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
  garder()
  cadre.contentWindow?.postMessage({ go: true }, '*')
  cadre.focus()
  void lireDAvance(liste[rang].page)   // pendant que l'enfant joue, la suite se lit d'avance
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
// Les tableaux d'après le pont : `#tableau=rive-est&arrivee=radeau`, `#tableau=nuit&voie=B`, `#tableau=montagne`, `#tableau=grottes-jeu`,
// `#tableau=bateau` (le reste de l'adresse est passé au tableau).
const demande = params.get('tableau')
let depart = Math.max(0, TABLEAUX.findIndex((t) => t.page === `${demande}.html`))
if (demande && !depart && demande !== 'arrivee' && ['rive-est', 'nuit', 'montagne', 'grottes-jeu', 'bateau'].includes(demande)) {
  liste = [...TABLEAUX, { page: `${demande}.html`, bouton: 'Commencer ▶' }]
  depart = liste.length - 1
  if (demande === 'nuit') voieRiviere = Object.entries(VOIE_NUIT).find(([, v]) => v === params.get('voie'))?.[0] ?? 'augustin'
}
// `&seulement` : rien que ce tableau, puis « À suivre » (essayer une mascotte sur un tableau, src/heros.ts).
if (params.has('seulement')) { liste = [liste[depart]]; depart = 0 }
if (!demande && !params.has('seulement') && reprendre()) {
  // Une partie gardée : le grand bouton la continue, l'autre recommence du début.
  const page = liste[rang].page
  ecran(TITRE)
  $('#carte').classList.remove('noir')
  charger(rang)
  reprise = page
  const b = document.createElement('button'); b.id = 'du-debut'; b.className = 'clair'; b.textContent = '↻ Recommencer du début'
  b.onclick = duDebut
  $('.boite').append(b)
} else {
  ecran(depart ? liste[depart].titre ?? null : TITRE)
  charger(depart)
}

// Pour le robot (outils/jouer-prologue.cjs).
declare global { interface Window { prologue: unknown } }
window.prologue = { etat: () => ({ rang, page: liste[rang].page, pret, carte: !$('#carte').hidden, bouton: $('#aller').textContent, fin: !!document.querySelector('#carte .fin') }) }
