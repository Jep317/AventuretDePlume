// Le portrait du « joueur de flûte » (lot ED1) : on ne sait pas encore qui c'est (Pépin se découvre plus tard), alors une
// flûte de bois et des notes, sur le fond clair des autres portraits.
//   node outils/portrait-flute.cjs   → modele/portraits/flute.png
const sharp = require('sharp')
const path = require('path')
const note = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#3D5F95"><ellipse cx="0" cy="0" rx="11" ry="8" transform="rotate(-20)"/><rect x="7" y="-46" width="5" height="46"/><path d="M12 -46 q20 8 14 28 q-2 -14 -14 -16 z"/></g>`
const trous = [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${-18 + i * 24}" cy="-4" rx="6" ry="5" fill="#4A2F1C"/>`).join('')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#F3E6C8"/>
<g transform="translate(128 150) rotate(-32)"><rect x="-98" y="-15" width="196" height="30" rx="13" fill="#A5774A"/><rect x="-94" y="-11" width="188" height="8" rx="4" fill="#C79A68"/>
<rect x="-72" y="-16" width="9" height="32" fill="#6E4A2E"/><rect x="84" y="-17" width="10" height="34" rx="3" fill="#6E4A2E"/><path d="M-60 -13 h16 l-5 11 h-11 z" fill="#4A2F1C"/>${trous}</g>
${note(66, 92, 1)}${note(112, 62, 0.8)}</svg>`
sharp(Buffer.from(svg)).png().toFile(path.resolve(__dirname, '../modele/portraits/flute.png')).then(() => console.log('portrait flute'))
