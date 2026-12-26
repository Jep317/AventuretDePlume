// Le dessin de la piste pantin 2D, en SVG.
//
// Les personnages reprennent les formes de `PlumeVolume` et `BarnabeVolume` du jeu, sur les mêmes
// repères que le vestiaire : le corps est un seul morceau (un œuf, le visage dessus), les bras
// sont en deux segments, les pattes sortent de sous le corps. Ce fichier ne décide d'aucun
// geste : il place les morceaux là où `pantin.ts` les a calculés, dans l'ordre que donne
// `couches.ts`. Unité du dessin : le centimètre, y vers le bas.
import { K, SIGNE, type Cote, type Pantin } from './corps2d'
import { couches } from './couches'
import type { P2 } from './pantin'
import type { Boite2, Moment2, Scene2 } from './plan2d'

const NS = 'http://www.w3.org/2000/svg'
const INK = '#2D3047'
type Attrs = Record<string, string | number>

function el<T extends SVGElement = SVGElement>(nom: string, attrs: Attrs = {}, parent?: Element, html?: string): T {
  const e = document.createElementNS(NS, nom) as T
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  if (html) e.innerHTML = html
  parent?.appendChild(e)
  return e
}
const n = (v: number) => (Math.round(v * 100) / 100).toString()
/** Un point de l'image (mètres, y vers le haut) dans le dessin (centimètres, y vers le bas). */
const cm = (p: P2): P2 => [p[0] * 100, -p[1] * 100]

// ─── Les personnages ─────────────────────────────────────────────────────────
const oeil = (cx: number, id: string, iris: string, lid: string) => `
  <circle cx="${cx}" cy="96" r="22.5" fill="#1F2133"/>
  <circle cx="${cx}" cy="96" r="19.5" fill="#fff"/>
  <path d="M${cx - 19.5} 96 A19.5 19.5 0 0 1 ${cx + 19.5} 96 Q${cx} 84 ${cx - 19.5} 96 Z" fill="${INK}" opacity="0.14"/>
  <g class="iris">
    <circle cx="${cx}" cy="98" r="14.5" fill="${iris}"/>
    <circle cx="${cx}" cy="98" r="14.5" fill="url(#${id}-oeil)"/>
    <circle cx="${cx}" cy="98" r="8.5" fill="#1B1410"/>
    <circle cx="${cx - 5}" cy="91" r="5" fill="#fff"/>
    <circle cx="${cx + 6}" cy="104" r="2.4" fill="#fff" opacity="0.85"/>
  </g>
  <ellipse class="paupiere" data-cx="${cx}" cx="${cx}" cy="96" rx="21" ry="21" fill="${lid}"/>`

const defs = (id: string) => `
  <clipPath id="${id}-corps"><ellipse cx="100" cy="132" rx="64" ry="78"/></clipPath>
  <radialGradient id="${id}-ombre" cx="0.72" cy="0.6" r="0.6"><stop offset="0" stop-color="${INK}" stop-opacity="0.34"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}-oeil" cx="0.5" cy="0.72" r="0.62"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/></radialGradient>`

const volume = (id: string) => `
  <g clip-path="url(#${id}-corps)">
    <ellipse cx="140" cy="150" rx="78" ry="92" fill="url(#${id}-ombre)"/>
    <ellipse cx="100" cy="214" rx="70" ry="20" fill="${INK}" opacity="0.16"/>
    <ellipse cx="66" cy="112" rx="26" ry="44" fill="#fff" opacity="0.14" transform="rotate(14 66 112)"/>
  </g>`

const miroir = (s: string) => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`

interface Modele {
  defs: string
  corps: string
  /** Haut du bras et avant-bras avec la main, dessinés le long de l'axe x, de 0 à 36. */
  bras: string
  avant: string
  /** La patte, dessinée autour de sa cheville. */
  pied: string
  patte: { couleur: string; largeur: number }
}

const P = { body: '#2FB3C2', light: '#63D0DA', dark: '#1E8FA3', deep: '#17788A', tuft: '#2A6FB0', tuftLight: '#4C93D6', face: '#FDF1D6', faceShade: '#F1DDB4', belly: '#FBE29A', bellyLight: '#FFF2C2', scallop: '#E7B85C', wingTip: '#8BCF4E', beak: '#F59A2A', beakLight: '#FFC366', beakDark: '#D97B12', feet: '#F2A33A', feetDark: '#D4862A', cheek: '#F7A4A0' }

function plume(id: string): Modele {
  const clip = `url(#${id}-corps)`
  const aigrette = `<path d="M54 72 L44 38 Q64 44 80 60 Z" fill="${P.tuft}"/><path d="M56 66 L50 46 Q62 50 72 60 Z" fill="${P.tuftLight}"/>`
  let ecailles = ''
  ;[146, 160, 174, 188, 202].forEach((y, r) => {
    ecailles += `<g stroke="${P.scallop}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="${r === 4 ? 0.5 : 0.95}">`
    for (let i = 0; i < 5; i++) {
      const x = 62 + i * 16 + (r % 2 ? 8 : 0)
      if (Math.abs(x + 6 - 100) < 40 - (r === 0 ? 14 : 0)) ecailles += `<path d="M${x} ${y} q6 7 12 0"/>`
    }
    ecailles += '</g>'
  })
  return {
    defs: `${defs(id)}
      <radialGradient id="${id}-plumage" cx="72" cy="92" r="140" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${P.light}"/><stop offset="0.5" stop-color="${P.body}"/><stop offset="1" stop-color="${P.dark}"/></radialGradient>
      <radialGradient id="${id}-ventre" cx="88" cy="150" r="60" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${P.bellyLight}"/><stop offset="1" stop-color="${P.belly}"/></radialGradient>
      <linearGradient id="${id}-visage" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF9EA"/><stop offset="1" stop-color="${P.faceShade}"/></linearGradient>
      <linearGradient id="${id}-bec" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.beakLight}"/><stop offset="1" stop-color="${P.beakDark}"/></linearGradient>`,
    corps: `
      <path d="M128 196 Q152 214 170 200 Q160 188 144 184 Z" fill="${P.deep}"/>
      ${aigrette}${miroir(aigrette)}
      <path d="M38 120 l-8 6 l9 3 l-9 8 l11 2 Z M162 120 l8 6 l-9 3 l9 8 l-11 2 Z" fill="${P.dark}"/>
      <ellipse cx="100" cy="132" rx="64" ry="78" fill="url(#${id}-plumage)"/>
      <ellipse cx="100" cy="166" rx="43" ry="43" fill="url(#${id}-ventre)"/>
      <g clip-path="${clip}">${ecailles}</g>
      ${volume(id)}
      <g class="visage">
        <g clip-path="${clip}"><path d="M100 76 Q84 62 68 66 Q40 72 40 102 Q42 130 70 136 Q88 138 100 130 Q112 138 130 136 Q158 130 160 102 Q160 72 132 66 Q116 62 100 76 Z" fill="${INK}" opacity="0.18"/></g>
        <path d="M100 70 Q84 56 68 60 Q40 66 40 96 Q42 124 70 130 Q88 132 100 124 Q112 132 130 130 Q158 124 160 96 Q160 66 132 60 Q116 56 100 70 Z" fill="url(#${id}-visage)"/>
        <path d="M100 70 Q84 56 68 60 Q46 65 42 86" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>
        <g fill="${P.cheek}" opacity="0.5"><ellipse cx="54" cy="118" rx="10" ry="6"/><ellipse cx="146" cy="118" rx="10" ry="6"/></g>
        ${oeil(74, id, '#8A5426', P.face)}${oeil(126, id, '#8A5426', P.face)}
        <path d="M58 70 Q72 62 88 68 M112 68 Q128 62 142 70" stroke="${P.tuft}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <path d="M90 119 Q100 131 110 119 Q100 124 90 119 Z" fill="#8A3B2A"/>
        <path d="M88 110 Q100 100 112 110 Q107 123 100 129 Q93 123 88 110 Z" fill="url(#${id}-bec)"/>
        <path d="M93 109 Q100 104 105 108" stroke="#FFE2A8" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </g>`,
    bras: `<path d="M0 -11 C14 -13 30 -10 36 -8 L36 8 C28 10 12 12 0 11 Z" fill="${P.deep}"/><circle r="11" fill="${P.deep}"/><circle cx="36" r="8" fill="${P.deep}"/>
      <path d="M4 -6 C14 -8 26 -6 33 -4 L33 3 C24 4 12 4 4 3 Z" fill="${P.dark}"/>`,
    avant: `<path d="M0 -8 C14 -10 26 -9 34 -7 L34 7 C26 9 14 10 0 8 Z" fill="${P.dark}"/><circle r="8" fill="${P.dark}"/>
      <path d="M4 -4 C14 -6 22 -5 30 -3 L30 3 C22 4 12 5 4 3 Z" fill="${P.body}" opacity="0.7"/>
      <g class="doigts"><path d="M28 -8 Q42 -11 50 -5 Q42 -2 30 -2 Z" fill="${P.wingTip}"/><path d="M29 -3 Q44 -4 52 1 Q43 4 30 3 Z" fill="${P.wingTip}"/><path d="M28 2 Q40 4 47 9 Q38 10 28 8 Z" fill="#79BD42"/></g>`,
    pied: `<path d="M0 -11 q-12 8 -8 16 q5 2 7 -3 q3 5 8 2 q4 4 8 -1 q4 -8 -5 -14 Z" fill="${P.feet}"/>
      <path d="M-6 3 q3 -5 5 -1 M6 4 q2 -5 5 -1" stroke="${P.feetDark}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse cx="2" cy="-8" rx="7" ry="3" fill="#FFC870" opacity="0.7"/>`,
    patte: { couleur: P.feetDark, largeur: 6 },
  }
}

const B = { fur: '#7C7F8C', furLight: '#A3A6B2', furDark: '#5E616E', white: '#FFFDF8', whiteShade: '#E6E1D6', vest: '#457B9D', vestDark: '#35627F' }

function barnabe(id: string): Modele {
  const clip = `url(#${id}-corps)`
  const oreille = `<circle cx="50" cy="60" r="19" fill="${INK}"/><circle cx="51" cy="63" r="10" fill="#F4A6A6"/><path d="M36 52 A19 19 0 0 1 58 43" stroke="#4A4E6A" stroke-width="3" fill="none" stroke-linecap="round"/>`
  const bande = `<path d="M56 62 Q43 96 54 127 Q73 137 92 126 Q86 98 94 56 Q74 51 56 62 Z" fill="${INK}"/>`
  const sourcil = `<path d="M52 68 Q72 66 93 83" stroke="${B.white}" stroke-width="8" stroke-linecap="round" fill="none"/>`
  return {
    defs: `${defs(id)}
      <radialGradient id="${id}-poil" cx="70" cy="96" r="140" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${B.furLight}"/><stop offset="0.55" stop-color="${B.fur}"/><stop offset="1" stop-color="${B.furDark}"/></radialGradient>
      <linearGradient id="${id}-blanc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${B.whiteShade}"/></linearGradient>`,
    corps: `
      ${oreille}${miroir(oreille)}
      <path d="M38 112 l-10 4 l9 5 l-10 7 l11 4 l-8 8 l12 1 Z M162 112 l10 4 l-9 5 l10 7 l-11 4 l8 8 l-12 1 Z" fill="${B.furDark}"/>
      <ellipse cx="100" cy="132" rx="64" ry="78" fill="url(#${id}-poil)"/>
      <g clip-path="${clip}">
        <ellipse cx="100" cy="174" rx="44" ry="46" fill="#D5D8DF"/>
        <path d="M84 168 l5 6 l5 -6 M100 180 l5 6 l5 -6 M90 192 l5 6 l5 -6" stroke="#B4B7C2" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path d="M28 136 Q58 122 82 138 L88 216 L26 216 Z" fill="${B.vest}"/>
        <path d="M172 136 Q142 122 118 138 L112 216 L174 216 Z" fill="${B.vest}"/>
        <path d="M82 138 L88 216 M118 138 L112 216" stroke="${B.vestDark}" stroke-width="3.5" fill="none"/>
        <path d="M82 138 Q70 150 58 146 M118 138 Q130 150 142 146" stroke="${B.vestDark}" stroke-width="3" fill="none"/>
        <circle cx="79" cy="162" r="4.5" fill="#F7C948"/><circle cx="82" cy="188" r="4.5" fill="#F7C948"/>
        <path d="M122 158 h26 v12 q-13 8 -26 0 Z" fill="${B.vestDark}"/>
      </g>
      ${volume(id)}
      <g class="visage">
        <g clip-path="${clip}">
          <path d="M38 102 Q38 60 100 58 Q162 60 162 102 Q162 142 100 144 Q38 142 38 102 Z" fill="${INK}" opacity="0.2"/>
          <path d="M38 96 Q38 54 100 52 Q162 54 162 96 Q162 136 100 138 Q38 136 38 96 Z" fill="url(#${id}-blanc)"/>
          ${bande}${miroir(bande)}
          <path d="M62 64 Q54 90 60 116" stroke="#4A4E6A" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.7"/>
        </g>
        <path d="M40 104 l-12 2 l10 6 l-10 6 l13 2 Z M160 104 l12 2 l-10 6 l10 6 l-13 2 Z" fill="${B.white}"/>
        ${oeil(74, id, '#9A6B3F', INK)}${oeil(126, id, '#9A6B3F', INK)}
        <path d="M52 86 Q74 76 97 92 L97 74 L52 74 Z" fill="${INK}"/>
        <path d="M148 86 Q126 76 103 92 L103 74 L148 74 Z" fill="${INK}"/>
        ${sourcil}${miroir(sourcil)}
        <ellipse cx="100" cy="131" rx="25" ry="15" fill="${INK}" opacity="0.16"/>
        <ellipse cx="100" cy="127" rx="24" ry="16" fill="#fff"/>
        <ellipse cx="100" cy="118" rx="12.5" ry="8.5" fill="#1F2133"/>
        <ellipse cx="96" cy="115" rx="4" ry="2.2" fill="#fff" opacity="0.6"/>
        <path d="M100 126 V131 M89 136 Q94 131 100 131 Q106 131 111 136" stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"/>
        <g fill="#F7A4A0" opacity="0.45"><ellipse cx="62" cy="124" rx="8" ry="5"/><ellipse cx="138" cy="124" rx="8" ry="5"/></g>
      </g>`,
    bras: `<path d="M0 -10 C12 -11 28 -9 36 -8 L36 8 C28 9 12 11 0 10 Z" fill="${B.vest}"/><circle r="10" fill="${B.vest}"/><circle cx="36" r="8" fill="${B.vest}"/>
      <path d="M2 6 C12 8 26 7 34 5" stroke="${B.vestDark}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    avant: `<path d="M0 -8 L30 -7 L30 7 L0 8 Z" fill="${B.fur}"/><circle r="8" fill="${B.fur}"/>
      <path d="M3 5 L28 4" stroke="${B.furDark}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="32" cy="-9" rx="5" ry="3.5" fill="${INK}" transform="rotate(-25 32 -9)"/>
      <circle cx="35" r="10" fill="${INK}"/>
      <g class="doigts"><circle cx="43" cy="-6" r="4" fill="${INK}"/><circle cx="46" cy="0" r="4" fill="${INK}"/><circle cx="43" cy="6" r="4" fill="${INK}"/></g>
      <path d="M32 -3 h5 M32 3 h5" stroke="#4A4E6A" stroke-width="2" stroke-linecap="round"/>`,
    pied: `<ellipse cx="0" cy="-2.5" rx="15" ry="7.5" fill="${INK}"/><path d="M-8 -3.5 v-4 M0 -4.5 v-4 M8 -3.5 v-4" stroke="#4A4E6A" stroke-width="2.2" stroke-linecap="round"/>`,
    patte: { couleur: B.furDark, largeur: 10 },
  }
}

const MODELES: Record<string, (id: string) => Modele> = { plume, barnabe }

interface Perso {
  P: Pantin
  ombre: SVGElement
  corps: SVGGElement
  peau: SVGGElement
  pattes: Record<Cote, SVGLineElement>
  pieds: Record<Cote, SVGGElement>
  bras: Record<Cote, { haut: SVGGElement; avant: SVGGElement; doigts: SVGGElement | null }>
  iris: SVGGElement[]
  paupieres: SVGElement[]
  visage: SVGGElement
}

// ─── Le décor ────────────────────────────────────────────────────────────────
const BOIS: Record<string, [string, string, string]> = {
  chaise: ['#D9A066', '#B9764A', '#9A5E38'],
  tabouret: ['#E0B27A', '#C28A55', '#A06C3E'],
  banc: ['#CFA06E', '#AD7B4C', '#8C5F38'],
  table: ['#E3B781', '#C08A57', '#9C6A3E'],
  coffre: ['#B98A5E', '#8F5F3C', '#6F4529'],
}

function boite(b: Boite2, parent: Element): SVGGElement {
  const [clair, face, ombre] = BOIS[b.meuble] ?? ['#ddd', '#bbb', '#999']
  const g = el<SVGGElement>('g', {}, parent)
  const x = b.x0 * 100
  const w = (b.x1 - b.x0) * 100
  const yHaut = -(b.y1 - K * b.z0) * 100
  const yArete = -(b.y1 - K * b.z1) * 100
  const yBas = -(b.y0 - K * b.z1) * 100
  if (b.rond) {
    const cx = x + w / 2
    const ry = (yArete - yHaut) / 2
    const cy = (yArete + yHaut) / 2
    el('path', { d: `M${n(x)} ${n(cy)} V${n(cy + yBas - yArete)} A${n(w / 2)} ${n(ry)} 0 0 0 ${n(x + w)} ${n(cy + yBas - yArete)} V${n(cy)} Z`, fill: face }, g)
    el('ellipse', { cx: n(cx), cy: n(cy), rx: n(w / 2), ry: n(ry), fill: clair }, g)
    return g
  }
  el('rect', { x: n(x), y: n(yArete), width: n(w), height: n(yBas - yArete), fill: face }, g)
  el('rect', { x: n(x), y: n(yHaut), width: n(w), height: n(yArete - yHaut), fill: clair }, g)
  el('rect', { x: n(x), y: n(yBas - Math.min(2, yBas - yArete)), width: n(w), height: n(Math.min(2, yBas - yArete)), fill: ombre, opacity: 0.5 }, g)
  if (b.meuble === 'coffre') {
    el('rect', { x: n(x), y: n(yArete + 9), width: n(w), height: 2.2, fill: ombre }, g)
    el('rect', { x: n(x + w / 2 - 3), y: n(yArete + 6), width: 6, height: 8, rx: 1.5, fill: '#E7B85C' }, g)
  }
  return g
}

export interface Cadre { x: number; y: number; l: number }

export class Tableau {
  private readonly persos: Record<string, Perso> = {}
  private readonly objets: Record<string, SVGGElement> = {}
  private readonly parId: Record<string, SVGElement> = {}
  private readonly plan: SVGGElement
  private ordre = ''
  /** Milieu et largeur de ce que l'on voit, en mètres dans l'image. */
  cadre: Cadre = { x: 0, y: 0.9, l: 6.8 }

  constructor(private readonly svg: SVGSVGElement, private readonly sc: Scene2) {
    const piece = sc.monde.def.piece
    const d = el('defs', {}, svg)
    const fond = el<SVGGElement>('g', {}, svg)
    // Le mur du fond, la plinthe, le plancher.
    const x0 = piece.x0 * 100
    const w = (piece.x1 - piece.x0) * 100
    const yMur = -(K * -piece.z0) * 100
    const yBas = -(K * -piece.z1) * 100
    d.innerHTML = `<linearGradient id="mur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E9D2"/><stop offset="1" stop-color="#EBD7B6"/></linearGradient>
      <linearGradient id="sol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C99B6B"/><stop offset="1" stop-color="#DDB483"/></linearGradient>`
    el('rect', { x: x0 - 400, y: yMur - 600, width: w + 800, height: 600, fill: 'url(#mur)' }, fond)
    for (let i = 0; i < 16; i++) el('rect', { x: x0 + (i * w) / 16 + 12, y: yMur - 330, width: 4, height: 250, rx: 2, fill: '#E7D0A8', opacity: 0.55 }, fond)
    el('rect', { x: x0 - 400, y: yMur - 62, width: w + 800, height: 62, fill: '#D9BE93' }, fond)
    el('rect', { x: x0 - 400, y: yMur - 66, width: w + 800, height: 5, fill: '#C4A377' }, fond)
    el('rect', { x: x0 - 400, y: yMur - 7, width: w + 800, height: 7, fill: '#B48E62' }, fond)
    // Une fenêtre et un cadre, pour que le mur ne soit pas nu.
    fond.insertAdjacentHTML('beforeend', `
      <g transform="translate(40 ${n(yMur - 250)})"><rect x="-62" y="-6" width="124" height="142" rx="6" fill="#B48E62"/><rect x="-54" y="2" width="108" height="126" fill="#BFE3EE"/><path d="M-54 90 Q-20 60 10 84 Q34 100 54 76 V128 H-54 Z" fill="#A9D58B"/><circle cx="30" cy="34" r="13" fill="#FFF3C4"/><path d="M0 2 V128 M-54 64 H54" stroke="#B48E62" stroke-width="6"/><rect x="-68" y="130" width="136" height="9" rx="3" fill="#C4A377"/></g>
      <g transform="translate(-205 ${n(yMur - 205)})"><rect x="-34" y="-26" width="68" height="52" rx="3" fill="#8F5F3C"/><rect x="-28" y="-20" width="56" height="40" fill="#FFF9EA"/><path d="M-22 12 l14 -18 l10 12 l8 -8 l12 14 Z" fill="#7FB4C9"/><circle cx="14" cy="-9" r="5" fill="#F7C948"/></g>`)
    el('rect', { x: x0 - 400, y: yMur, width: w + 800, height: yBas - yMur + 400, fill: 'url(#sol)' }, fond)
    for (let z = piece.z0 + 0.35; z < piece.z1 + 2; z += 0.35) el('rect', { x: x0 - 400, y: n(-(K * -z) * 100), width: w + 800, height: 1.2, fill: '#A97C50', opacity: 0.45 }, fond)
    for (let i = 0; i < 40; i++) {
      const z = piece.z0 + 0.35 * (i % 14)
      el('rect', { x: n(x0 - 300 + ((i * 173) % (w + 600))), y: n(K * z * 100), width: 1.2, height: n(0.35 * K * 100), fill: '#A97C50', opacity: 0.4 }, fond)
    }
    fond.insertAdjacentHTML('beforeend', `<ellipse cx="60" cy="${n(K * 1.3 * 100)}" rx="190" ry="${n(1.0 * K * 100)}" fill="#C9665A" opacity="0.5"/><ellipse cx="60" cy="${n(K * 1.3 * 100)}" rx="168" ry="${n(0.86 * K * 100)}" fill="none" stroke="#F3D9A4" stroke-width="3" opacity="0.7"/>`)
    const ombres = el<SVGGElement>('g', {}, svg)
    this.plan = el<SVGGElement>('g', {}, svg)

    for (const b of sc.boites) {
      // L'ombre du meuble sur le plancher, s'il le touche.
      if (b.y0 < 0.01) el('ellipse', { cx: n(((b.x0 + b.x1) / 2) * 100 + 3), cy: n(K * ((b.z0 + b.z1) / 2) * 100 + 1), rx: n(((b.x1 - b.x0) / 2) * 100 + 5), ry: n(((b.z1 - b.z0) / 2) * K * 100 + 3), fill: INK, opacity: 0.13 }, ombres)
      this.parId[b.id] = boite(b, this.plan)
    }
    for (const [id, o] of sc.monde.objets) {
      const g = el<SVGGElement>('g', {}, this.plan)
      const [w2, h2, p2] = o.def.taille.map((v) => v * 100)
      if (o.def.forme === 'ronde') {
        g.innerHTML = `<circle r="${n(w2 / 2)}" fill="#D9483B"/><circle cx="${n(-w2 * 0.16)}" cy="${n(-w2 * 0.16)}" r="${n(w2 * 0.16)}" fill="#fff" opacity="0.45"/><path d="M0 ${n(-w2 * 0.42)} q1 -3 3 -4" stroke="#6B4A2B" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M2 ${n(-w2 * 0.5)} q4 -3 6 0 q-3 2 -6 0 Z" fill="#7BB661"/>`
      } else if (o.def.prise === 'pince') {
        g.innerHTML = `<g class="face"><rect x="${n(-w2 / 2)}" y="${n(-p2 / 2)}" width="${n(w2)}" height="${n(p2)}" rx="0.8" fill="#FFFDF8" stroke="#D8CDB8" stroke-width="0.5"/><rect x="${n(w2 / 2 - 4.6)}" y="${n(-p2 / 2 + 1.4)}" width="3.2" height="3.8" fill="#E07A5F"/><path d="M${n(-w2 / 2 + 3)} 0 h8 M${n(-w2 / 2 + 3)} 2.4 h6" stroke="#9AA3B5" stroke-width="0.7" stroke-linecap="round"/></g>
          <g class="dos"><rect x="${n(-w2 / 2)}" y="${n(-p2 / 2)}" width="${n(w2)}" height="${n(p2)}" rx="0.8" fill="#F6EFDF" stroke="#D8CDB8" stroke-width="0.5"/><path d="M${n(-w2 / 2)} ${n(-p2 / 2)} L0 1 L${n(w2 / 2)} ${n(-p2 / 2)}" stroke="#D8CDB8" stroke-width="0.6" fill="none"/></g>`
      } else {
        g.innerHTML = `<rect x="${n(-w2 / 2)}" y="${n(-h2 / 2 - (p2 * K) / 2)}" width="${n(w2)}" height="${n(p2 * K)}" fill="#E2BD8A"/><rect x="${n(-w2 / 2)}" y="${n(-h2 / 2 + (p2 * K) / 2)}" width="${n(w2)}" height="${n(h2)}" fill="#C99A62"/><path d="M0 ${n(-h2 / 2 - (p2 * K) / 2)} V${n(h2 / 2 + (p2 * K) / 2)}" stroke="#8F5F3C" stroke-width="1.2"/>`
      }
      this.objets[id] = g
      this.parId[id] = g
    }
    for (const a of sc.acteurs) {
      const mo = (MODELES[a.P.id] ?? plume)(a.id)
      d.insertAdjacentHTML('beforeend', mo.defs)
      const ombre = el('ellipse', { fill: INK, opacity: 0.2 }, ombres)
      const corps = el<SVGGElement>('g', {}, this.plan)
      const pattes = {} as Perso['pattes']
      const pieds = {} as Perso['pieds']
      for (const k of ['L', 'R'] as const) pattes[k] = el<SVGLineElement>('line', { stroke: mo.patte.couleur, 'stroke-width': n(mo.patte.largeur * a.P.u * 100), 'stroke-linecap': 'round' }, corps)
      const peau = el<SVGGElement>('g', {}, corps, mo.corps)
      for (const k of ['L', 'R'] as const) pieds[k] = el<SVGGElement>('g', {}, corps, mo.pied)
      const bras = {} as Perso['bras']
      for (const k of ['L', 'R'] as const) {
        const haut = el<SVGGElement>('g', {}, this.plan, mo.bras)
        const avant = el<SVGGElement>('g', {}, this.plan, mo.avant)
        bras[k] = { haut, avant, doigts: avant.querySelector<SVGGElement>('.doigts') }
        this.parId[`${a.id}.bras${k}`] = haut
        this.parId[`${a.id}.avant${k}`] = avant
      }
      this.parId[`${a.id}.corps`] = corps
      this.persos[a.id] = { P: a.P, ombre, corps, peau, pattes, pieds, bras, iris: Array.from(peau.querySelectorAll<SVGGElement>('.iris')), paupieres: Array.from(peau.querySelectorAll<SVGElement>('.paupiere')), visage: peau.querySelector<SVGGElement>('.visage')! }
    }
  }

  poser(m: Moment2): void {
    for (const a of this.sc.acteurs) {
      const c = this.persos[a.id]
      const p = m.poses[a.id]
      const f = m.figures[a.id]
      const u = a.P.u
      const [m0, m1, m2, m3, m4, m5] = f.m
      c.peau.setAttribute('transform', `matrix(${n(100 * m0 * u)} ${n(-100 * m1 * u)} ${n(-100 * m2 * u)} ${n(100 * m3 * u)} ${n(100 * (m4 - 100 * m0 * u + 218 * m2 * u))} ${n(-100 * (m5 - 100 * m1 * u + 218 * m3 * u))})`)
      const haut = Math.max(0, p.leve)
      c.ombre.setAttribute('cx', n(p.x * 100))
      c.ombre.setAttribute('cy', n(K * p.z * 100 + 1))
      c.ombre.setAttribute('rx', n(a.P.corps.rx * 100 * (0.92 - haut * 0.8)))
      c.ombre.setAttribute('ry', n(a.P.corps.rx * 100 * 0.3 * (0.92 - haut * 0.8)))
      c.ombre.setAttribute('opacity', n(0.22 * Math.max(0, 1 - haut * 3.2)))
      for (const i of c.iris) i.setAttribute('transform', `translate(${n(p.regard[0] * 5)} ${n(-p.regard[1] * 4 - 1)})`)
      c.visage.setAttribute('transform', `translate(${n(p.regard[0] * 2.5)} ${n(-p.regard[1] * 1.5)})`)
      for (const e of c.paupieres) {
        const cx = e.dataset.cx
        e.setAttribute('transform', `translate(${cx} 76) scale(1 ${p.clin > 0.5 ? 1 : 0.04}) translate(-${cx} -76)`)
      }
      for (const k of ['L', 'R'] as const) {
        const [hx, hy] = cm(f.hanche[k])
        const [cx, cy] = cm(f.cheville[k])
        c.pattes[k].setAttribute('x1', n(hx))
        c.pattes[k].setAttribute('y1', n(hy))
        c.pattes[k].setAttribute('x2', n(cx))
        c.pattes[k].setAttribute('y2', n(cy))
        c.pieds[k].setAttribute('transform', `translate(${n(cx)} ${n(cy)}) scale(${n(100 * u * (k === 'R' ? -1 : 1))} ${n(100 * u)})`)
        const b = c.bras[k]
        const S = cm(f.epaule[k])
        const C = cm(f.coude[k])
        const H = cm(f.paume[k])
        const sg = SIGNE[k]
        const seg = (g: SVGGElement, A: P2, Z: P2) => {
          const an = (Math.atan2(Z[1] - A[1], Z[0] - A[0]) * 180) / Math.PI
          const l = Math.hypot(Z[0] - A[0], Z[1] - A[1]) / 36
          g.setAttribute('transform', `translate(${n(A[0])} ${n(A[1])}) rotate(${n(an)}) scale(${n(l)} ${n(-sg * 100 * u)})`)
        }
        seg(b.haut, S, C)
        seg(b.avant, C, H)
        const ferme = k === 'L' ? p.fermeL : p.fermeR
        b.doigts?.setAttribute('transform', `rotate(${n(-ferme * 38)} 36 0) translate(${n(-ferme * 3)} 0)`)
      }
    }
    for (const [id, o] of Object.entries(m.objets)) {
      const g = this.objets[id]
      const def = this.sc.monde.objet(id).def
      const [x, y] = cm([o.pos.x, o.pos.y - K * o.pos.z])
      if (def.prise === 'pince' && def.forme !== 'ronde') {
        const sy = K + (1 - K) * o.dresse
        g.setAttribute('transform', `translate(${n(x)} ${n(y)}) scale(${n(Math.max(0.04, Math.abs(o.large)))} ${n(sy)})`)
        ;(g.firstElementChild as SVGElement).style.display = o.large >= 0 ? '' : 'none'
        ;(g.lastElementChild as SVGElement).style.display = o.large >= 0 ? 'none' : ''
      } else g.setAttribute('transform', `translate(${n(x)} ${n(y)})`)
    }
    // L'ordre des couches : on ne touche au dessin que s'il change.
    const liste = couches(this.sc, m)
    const sig = liste.map((c) => c.id).join(' ')
    if (sig !== this.ordre) {
      this.ordre = sig
      for (const c of liste) this.plan.appendChild(this.parId[c.id])
    }
  }

  /** Règle ce que l'on voit. */
  voir(c: Cadre): void {
    this.cadre = c
    const r = this.svg.clientHeight / Math.max(1, this.svg.clientWidth) || 0.56
    const l = c.l * 100
    this.svg.setAttribute('viewBox', `${n(c.x * 100 - l / 2)} ${n(-c.y * 100 - (l * r) / 2)} ${n(l)} ${n(l * r)}`)
  }
}
