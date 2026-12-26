// Les dessins de la fin de journée : le coffre, et ce qui se range dans les cases du carnet de la fête (120 × 90).
// Des dessins et non des émojis : pareils sur tous les appareils (comme src/timbres.ts).
import type { Case, Trouvaille } from './carnet'

export const COFFRE = `<svg viewBox="0 0 160 140" aria-hidden="true">
<ellipse cx="80" cy="132" rx="66" ry="7" fill="rgba(30,20,10,.35)"/>
<path d="M20 36h120v38H20z" fill="#4A2812"/><path d="M28 62l9-14 10 12 11-17 12 17 11-13 12 14 11-16 12 13 9-10 8 24H26z" fill="#4FC3D9"/><path d="M47 60l11-17 5 19zM81 60l12-13 4 15zM104 58l11-12 3 14z" fill="#A9E8F2"/>
<g class="couvercle"><path d="M16 64V46c0-24 22-34 64-34s64 10 64 34v18z" fill="#B9733A"/><path d="M34 64V22c5-3 9-5 14-6v48zM112 64V16c5 1 9 3 14 6v42z" fill="#F7C948"/><path d="M16 54h128v10H16z" fill="#F7C948"/></g>
<rect x="16" y="64" width="128" height="66" rx="8" fill="#A9652E"/><path d="M16 86h128M16 108h128" stroke="#8A4F22" stroke-width="3"/>
<path d="M34 64h14v66H34zM112 64h14v66h-14z" fill="#F7C948"/><path d="M16 64h128v9H16z" fill="#F7C948"/>
<rect x="66" y="60" width="28" height="30" rx="6" fill="#FFE08A" stroke="#C98A1E" stroke-width="3"/><circle cx="80" cy="72" r="4.5" fill="#6B3E12"/><path d="M78 74h4l2 10h-8z" fill="#6B3E12"/></svg>`

const svg = (x: string) => `<svg viewBox="0 0 120 90" aria-hidden="true">${x}</svg>`
/** Une tête d'habitant : ronde, deux oreilles, un sourire. */
const tete = (x: number, y: number, r: number, f: string, oreilles: string) =>
  `<g transform="translate(${x} ${y}) scale(${r / 14})"><g fill="${f}">${oreilles}<circle r="14"/></g><ellipse cy="5" rx="7" ry="5" fill="#FFF6E5"/><circle cx="-5" cy="-2" r="2" fill="#3B2A1A"/><circle cx="5" cy="-2" r="2" fill="#3B2A1A"/><ellipse cy="3" rx="2.2" ry="1.6" fill="#3B2A1A"/><path d="M-4 6.500q4 4 8 0" fill="none" stroke="#3B2A1A" stroke-width="1.5" stroke-linecap="round"/></g>`
const RONDES = '<circle cx="-10" cy="-11" r="6"/><circle cx="10" cy="-11" r="6"/>'
const POINTUES = '<path d="M-13-6l0-15 10 8zM13-6l0-15-10 8z"/>'
const CORNES = '<path d="M-6-12q-4-12-12-12q5 5 4 14zM6-12q4-12 12-12q-5 5-4 14z" fill="#B99B6B"/><ellipse cx="-15" cy="-3" rx="6" ry="3"/><ellipse cx="15" cy="-3" rx="6" ry="3"/>'

/** Le dessin d'une case, avec ce qu'on y a rangé ; vide, l'ombre de ce qu'il faut trouver. */
export function dessin(c: Case, l: Trouvaille[]): string {
  const a = (t: Trouvaille) => l.includes(t)
  if (c === 'lumiere') {
    if (a('guirlande')) return svg('<path d="M4 18q56 56 112 0" fill="none" stroke="#7A5B3C" stroke-width="3"/>' + [[18, 31, '#9ED8F0'], [39, 42, '#F6D36B'], [60, 47, '#F2A0B8'], [81, 42, '#A9E2B0'], [102, 31, '#C9B6F2']].map(([x, y, f]) => `<circle cx="${x}" cy="${Number(y) + 13}" r="17" fill="${f}" opacity=".35"/><path d="M${x} ${y}l9 14-9 14-9-14z" fill="${f}" stroke="#fff" stroke-width="2"/>`).join(''))
    const allumee = a('rose')
    return svg(`${allumee ? '<circle cx="60" cy="50" r="40" fill="#FFB7CF" opacity=".55"/>' : ''}<path d="M48 14q12-14 24 0" fill="none" stroke="#7A5B3C" stroke-width="4"/><path d="M40 24l8-10h24l8 10zM38 76h44v7H38z" fill="#8A5D36"/><path d="M42 24h36l4 52H38z" fill="${allumee ? '#FFE3EC' : '#E9DFC8'}" stroke="#8A5D36" stroke-width="3"/><path d="M60 34c14 16 10 34 0 34s-14-18 0-34z" fill="${allumee ? '#F0648F' : '#CDBE9E'}"/>`)
  }
  if (c === 'gateau') {
    const la = a('recette')
    return svg(`<ellipse cx="54" cy="78" rx="46" ry="7" fill="#D9CBAA"/><path d="M18 46h72v28q-36 10-72 0z" fill="${la ? '#D9924A' : '#E0D3B4'}"/><path d="M18 46q36-16 72 0 0 10-8 10t-9 7-10-3-10 6-11-5-9 2-8-7-7-10z" fill="${la ? '#FFF1D0' : '#EFE6CF'}"/>${la ? '<path d="M30 44q24-9 48 0" fill="none" stroke="#F0B429" stroke-width="5" stroke-linecap="round"/><circle cx="54" cy="33" r="6" fill="#C8403B"/><path d="M54 27q2-8 9-9" fill="none" stroke="#4E8A3E" stroke-width="2.500"/>' : ''}${a('tarte') ? '<ellipse cx="26" cy="77" rx="25" ry="8" fill="#B9733A"/><path d="M1 70h50l-4 9q-21 8-42 0z" fill="#D9924A"/><ellipse cx="26" cy="69" rx="25" ry="8" fill="#F0C27A"/><ellipse cx="26" cy="68" rx="20" ry="6" fill="#5B2A6B"/><path d="M12 66a3 3 0 1 0 .1 0M20 64a3 3 0 1 0 .1 0M28 66a3 3 0 1 0 .1 0M36 64a3 3 0 1 0 .1 0M22 69a3 3 0 1 0 .1 0M33 69a3 3 0 1 0 .1 0" fill="#8E55A6"/>' : ''}${a('lait') ? '<path d="M92 34h18v10l5 8v28H87V52l5-8z" fill="#FFFDF6" stroke="#8FB0C8" stroke-width="3"/><path d="M88 58h26v20H88z" fill="#DCEBF5"/>' : ''}`)
  }
  if (c === 'musique') {
    const f = l.length ? '#4A6FB5' : '#CDBE9E'
    return svg(`<path d="M46 62V20l38-8v42" fill="none" stroke="${f}" stroke-width="7" stroke-linejoin="round"/><path d="M46 30l38-8" stroke="${f}" stroke-width="7"/><ellipse cx="37" cy="66" rx="12" ry="9" fill="${f}" transform="rotate(-18 37 66)"/><ellipse cx="75" cy="58" rx="12" ry="9" fill="${f}" transform="rotate(-18 75 58)"/>`)
  }
  if (!l.length) return svg([[34, 54], [86, 54], [60, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#E0D3B4"/>`).join('') + '<path d="M14 88q46-34 92 0z" fill="#E0D3B4"/>')
  const g: string[] = []
  if (a('ile')) g.push(tete(20, 34, 11, '#8A6B4F', RONDES), tete(100, 34, 11, '#7E9A6B', RONDES), tete(60, 26, 11, '#A0705A', POINTUES))
  if (l.join() === 'gisele') g.push(tete(60, 54, 24, '#EFE6D8', CORNES))
  else if (a('gisele')) g.push(tete(82, 30, 12, '#EFE6D8', CORNES))
  // Seuls dans la case, ils la remplissent.
  if (l.join() === 'amis') g.push(tete(26, 50, 19, '#C9B29A', RONDES), tete(94, 50, 19, '#D98E5A', POINTUES), tete(60, 56, 19, '#9AA6B8', RONDES))
  else if (a('amis') || a('ile')) g.push(tete(34, 60, 14, '#C9B29A', RONDES), tete(62, 62, 14, '#9AA6B8', RONDES), tete(90, 60, 14, '#D98E5A', POINTUES))
  return svg(g.join(''))
}
