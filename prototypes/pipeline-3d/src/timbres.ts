// Les 28 timbres de l'album de Barnabé, dessinés (lot JA0) : un petit dessin simple par jeu, dans un carré de 64, posé
// dans le même cadre dentelé. Dessins et non émojis : pareils sur tous les appareils. Un lot peut redessiner le sien.
import { jeuDe, type PageAlbum } from './annexes'

/** Le fond du timbre : une couleur par page de l'album. */
const FONDS: Record<PageAlbum, string> = { rue: '#F7D9C4', place: '#F6E3A6', poste: '#E3D3F0', port: '#BFE1F0', riviere: '#CDE8C2', 'rive-est': '#E2D7C3', montagne: '#C9D9F2' }

const c = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
const e = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`
const r = (x: number, y: number, l: number, h: number, f: string, a = 2) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${a}" fill="${f}"/>`
const p = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`
const t = (d: string, s: string, g = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>`
const COEUR = 'M32 24c-4-9-17-7-17 4 0 9 11 14 17 21 6-7 17-12 17-21 0-11-13-13-17-4z'
const etoile = (x: number, y: number, k: number, f = '#F2B92E') => p(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? k * 0.45 : k; return `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}` }).join('') + 'z', f)

const DESSINS: Record<string, string> = {
  boulangerie: e(32, 42, 24, 13, '#D9924A') + e(32, 38, 22, 11, '#EBB26B') + c(32, 25, 10, '#E3A259') + t('M18 37l5 5M30 34l4 6M43 36l3 5', '#B9763A'),
  facades: r(8, 40, 26, 18, '#8FB7D9', 3) + r(8, 36, 26, 8, '#4F86B8', 3) + p('M12 44h18v5c-3 5-6-2-9 2s-6 3-9-1z', '#E86F61') + t('M36 50L54 16', '#A06A3A', 5) + p('M50 22l8 4 1-16-9 4z', '#E86F61'),
  reves: p('M42 10a22 22 0 1 0 12 34A19 19 0 0 1 42 10z', '#F2CE5B') + t('M12 14h9l-9 10h9', '#5B6FB0') + t('M44 26h6l-6 7h6', '#5B6FB0', 2.5),
  'mot-doux': r(8, 18, 48, 32, '#FFF9EC', 3) + t('M10 21l22 17 22-17', '#D8B98A') + p(COEUR, '#E0567A').replace('<path', '<path transform="translate(14 17) scale(.56)"'),
  theatre: r(6, 8, 52, 6, '#8A5D36') + p('M8 14h16c0 16-4 26-14 34H8z', '#C8403B') + p('M56 14H40c0 16 4 26 14 34h2z', '#C8403B') + r(6, 48, 52, 8, '#B98552') + etoile(32, 32, 8),
  gazette: r(12, 8, 40, 48, '#FFFDF6') + r(16, 13, 32, 7, '#3B3B4A') + r(16, 24, 14, 14, '#8FB7D9') + t('M34 26h14M34 31h14M34 36h14M16 44h32M16 49h24', '#9A9AA8', 2),
  souhaits: r(12, 26, 40, 30, '#C8403B', 4) + r(20, 33, 24, 5, '#5E1C1A') + p('M24 8h18v26H24z', '#FFFDF6') + etoile(33, 20, 7),
  marelle: [[24, 46], [24, 32], [12, 18], [36, 18]].map(([x, y]) => r(x, y, 16, 13, '#FFFDF6') + t(`M${x + 5} ${y + 6.5}h6`, '#C8763F')).join('') + c(48, 50, 4, '#8A7F72'),
  siestes: e(32, 42, 24, 13, '#E39A4C') + c(16, 34, 10, '#E39A4C') + p('M8 29l1-10 7 6zM24 29l-1-10-7 6z', '#E39A4C') + t('M11 35h4M18 35h4M30 32v7M38 31v8M46 34v7', '#A65F24', 2.5) + t('M54 42c6 8-6 12-18 11', '#C67F36', 5),
  ardoise: r(12, 8, 40, 48, '#A06A3A', 4) + r(16, 12, 32, 40, '#3E4F4A') + t('M22 21h20M22 29h14M22 37h18', '#F4F1EA', 2.5) + e(38, 45, 7, 3.5, '#F4F1EA'),
  jardin: e(32, 52, 22, 7, '#8A5D36') + t('M32 52V28', '#4E8A3E', 4) + e(24, 40, 8, 4, '#6BAA55') + e(40, 36, 8, 4, '#6BAA55') + [0, 1, 2, 3, 4].map((i) => c(32 + 8 * Math.cos(i * 1.257), 20 + 8 * Math.sin(i * 1.257), 5.5, '#E86F9A')).join('') + c(32, 20, 5, '#F2CE5B'),
  blagues: c(32, 32, 23, '#F6CC4C') + t('M18 27c2-4 7-4 9 0M37 27c2-4 7-4 9 0', '#5B3A1E') + p('M17 34h30c-1 10-7 15-15 15s-14-5-15-15z', '#7A2A22') + e(32, 45, 8, 4, '#E8726A'),
  'objets-trouves': p('M22 9h19v25c0 5 14 5 14 14 0 6-5 8-12 8H31c-6 0-9-4-9-10z', '#5B7FC0') + p('M55 48c0 6-5 8-12 8 0-7 3-13 7-14 3 1 5 3 5 6z', '#F4F1EA') + r(20, 7, 23, 8, '#F4F1EA', 3) + t('M22 23h19M22 33h19', '#F4F1EA', 5),
  'carte-postale': r(7, 14, 50, 36, '#FFFDF6', 3) + r(11, 18, 24, 28, '#8FCBE3') + p('M11 40c6-10 14-8 24-2v8H11z', '#7DB56B') + c(28, 25, 4, '#F2CE5B') + r(43, 18, 10, 11, '#E0567A', 1) + t('M40 35h13M40 41h13', '#9A9AA8', 2),
  bouteilles: `<g transform="rotate(-28 32 32)">${r(12, 22, 34, 20, '#9ED3C4', 9)}${r(43, 27, 12, 10, '#9ED3C4')}${r(53, 28, 6, 8, '#A06A3A')}${r(18, 26, 20, 12, '#FFF6DC')}</g>` + t('M6 54c6-5 10 3 17-1s10 3 17-1 10 2 17-1', '#3E8EB8'),
  'album-capitaine': r(9, 12, 40, 36, '#FFFDF6').replace('<rect', '<rect transform="rotate(-6 30 30)"') + r(13, 16, 32, 24, '#C7A77B').replace('<rect', '<rect transform="rotate(-6 30 30)"') + p('M20 34h20l-4 6H24z', '#7A4E2C') + p('M30 18v15h11z', '#FFF6DC') + r(42, 44, 14, 12, '#5B4632', 3) + c(49, 50, 3.5, '#C9D9E8'),
  'heure-du-bain': c(32, 28, 20, '#FFFDF6') + t('M32 28V16M32 28l8 5', '#C8403B') + `<circle cx="32" cy="28" r="20" fill="none" stroke="#A06A3A" stroke-width="4"/>` + p('M4 46c7-6 11 3 19-1s11 4 19 0 11 2 18-1v14H4z', '#4FA3CC'),
  'lino-lit': p('M32 18c-7-6-16-6-25-4v36c9-2 18-2 25 4 7-6 16-6 25-4V14c-9-2-18-2-25 4z', '#C8763F') + p('M32 20c-6-5-13-5-21-4v30c8-1 15-1 21 4z', '#FFFDF6') + p('M32 20c6-5 13-5 21-4v30c-8-1-15-1-21 4z', '#F6EFDC') + t('M16 24h11M16 31h11M37 24h11M37 31h11', '#9A9AA8', 2),
  'vide-grenier': r(8, 28, 48, 26, '#A06A3A', 4) + p('M8 28c0-20 48-20 48 0z', '#B98552') + r(8, 27, 48, 4, '#5B3A1E', 0) + r(27, 26, 10, 11, '#F2CE5B') + c(32, 31, 2, '#5B3A1E'),
  copeau: p('M10 10h44v28H32L20 50V38H10z', '#FFFDF6') + c(22, 24, 3.5, '#5B3A1E') + c(32, 24, 3.5, '#5B3A1E') + c(42, 24, 3.5, '#5B3A1E'),
  'bateau-papier': p('M6 36h52L48 50H16z', '#FFFDF6') + p('M32 10l16 26H16z', '#F4EBD6') + t('M32 10v26M6 36h52', '#D8C9A6', 2) + t('M5 56c7-5 11 3 18-1s11 3 18-1 11 2 18-1', '#3E8EB8'),
  echo: p('M4 56C4 24 16 8 32 8s28 16 28 48z', '#8E857A') + p('M16 56c0-20 6-30 16-30s16 10 16 30z', '#3E3A44') + t('M26 44c4-4 8-4 12 0M22 38c6-6 14-6 20 0', '#F2CE5B', 2.5),
  'chef-de-halte': r(10, 24, 28, 22, '#C8403B', 4) + r(36, 14, 18, 32, '#A8322E', 3) + r(40, 18, 10, 10, '#BFE1F0') + r(14, 14, 8, 12, '#3B3B4A') + c(18, 48, 7, '#3B3B4A') + c(34, 48, 7, '#3B3B4A') + c(48, 48, 7, '#3B3B4A') + c(16, 9, 4, '#FFFDF6') + c(24, 6, 3, '#FFFDF6'),
  pelotes: c(26, 36, 18, '#C95F8A') + t('M12 30c8-6 20-6 28 0M10 38c10-5 22-5 32 0M17 22c8 8 12 18 11 31', '#E79ABA', 2.5) + t('M42 44c10 2 4 10 14 9', '#C95F8A') + t('M38 12L20 54M50 16L26 50', '#8A5D36'),
  machine: r(10, 22, 44, 30, '#8A7F72', 5) + [14, 27, 40].map((x) => r(x, 28, 10, 16, '#FFFDF6')).join('') + c(19, 36, 3.5, '#E0567A') + c(32, 36, 3.5, '#4FA3CC') + p('M45 32l4 7h-8z', '#57A35C') + t('M54 34h5V16', '#5B3A1E') + c(59, 14, 4, '#C8403B') + t('M22 22v-8M34 22V10', '#5B3A1E'),
  etoiles: r(0, 0, 64, 64, '#2E3E6E', 6) + t('M12 44L22 24l16 6 14-14M38 30l6 18', '#8FA6DA', 2) + [[12, 44, 5], [22, 24, 6], [38, 30, 7], [52, 16, 6], [44, 48, 5]].map(([x, y, k]) => etoile(x, y, k)).join(''),
  chanson: `<g transform="rotate(-24 32 40)">${r(8, 38, 48, 8, '#B98552', 4)}${[20, 28, 36, 44].map((x) => c(x, 42, 2, '#5B3A1E')).join('')}</g>` + e(20, 24, 5, 4, '#3B3B4A') + t('M25 24V8l12 3v10', '#3B3B4A') + e(32, 21, 5, 4, '#3B3B4A'),
  panneaux: r(29, 10, 6, 48, '#8A5D36') + p('M14 14h32l8 7-8 7H14z', '#C99A62') + p('M50 32H20l-8 7 8 7h30z', '#B98552') + t('M20 21h20M26 39h18', '#5B3A1E'),
}

/** Le bord dentelé : des petits demi-cercles rentrés tout autour (100 × 120). */
function dentelure(): string {
  const cote = (n: number, dx: number, dy: number, sens: string) => Array.from({ length: n }, () => `a3.2 3.2 0 0 0 ${dx * 6.4} ${dy * 6.4}l${dx * 3.6} ${dy * 3.6}`).join('') + sens
  return `M1.8 0${cote(10, 1, 0, '').replace(/l3.6 0$/, 'l1.8 0')}V1.8${cote(12, 0, 1, '').replace(/l0 3.6$/, 'l0 1.8')}H98.2${cote(10, -1, 0, '').replace(/l-3.6 0$/, 'l-1.8 0')}V118.2${cote(12, 0, -1, '').replace(/l0 -3.6$/, 'l0 -1.8')}z`
}
const BORD = dentelure()

/** Le timbre d'un jeu ; `gagne` faux : sa place vide dans l'album (l'ombre du dessin, pour donner envie). */
export function timbre(id: string, gagne = true): string {
  const j = jeuDe(id), d = DESSINS[id]
  if (!d) throw new Error(`Pas de dessin pour le timbre « ${id} » (src/timbres.ts)`)
  if (!gagne) return `<svg class="timbre vide" viewBox="0 0 100 120" aria-hidden="true"><rect x="3" y="3" width="94" height="114" rx="4" fill="#EFE3C8" stroke="#BFA77E" stroke-width="2" stroke-dasharray="6 5"/><g transform="translate(18 24)" opacity="0.16" style="filter:brightness(0)">${d}</g></svg>`
  return `<svg class="timbre" viewBox="0 0 100 120" role="img" aria-label="Timbre : ${j.titre}"><path d="${BORD}" fill="#FFFDF6"/><rect x="8" y="8" width="84" height="104" fill="${FONDS[j.page]}"/><g transform="translate(16 14) scale(1.0625)">${d}</g><text x="50" y="104" text-anchor="middle" font-family="Andika, sans-serif" font-size="13" font-weight="bold" fill="#5B3A1E">MIRABOU</text></svg>`
}
export const aUnDessin = (id: string) => id in DESSINS
