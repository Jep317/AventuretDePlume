// Le lien ★ passe par raw.githack.com, qui ne sert lui-même que les pages et renvoie chaque image, modèle et voix vers GitHub.
// GitHub limite depuis 2025 les lectures sans compte : un tableau en demande de 100 à 400, et le jeu restait sur le titre
// (Jérémie, 24/12). Sur githack, les fichiers viennent donc de cdn.jsdelivr.net, qui sert le même commit du même dépôt
// et que le navigateur garde un an. Ailleurs (robots, autre hébergeur), rien ne change. Appelé par outils/lien.cjs.
// Les pages elles-mêmes restent sur githack : jsDelivr les donnerait comme du texte.
const fs = require('node:fs')
const path = require('node:path')

/** En tête de page, avant tout autre programme : où sont les fichiers, et toute adresse relative y mène. */
const TETE = `(()=>{const m=location.hostname.endsWith('githack.com')&&/^\\/([^/]+)\\/([^/]+)\\/([0-9a-f]{40})\\/(.*\\/)?[^/]*$/.exec(location.pathname);
const B=m?'https://cdn.jsdelivr.net/gh/'+m[1]+'/'+m[2]+'@'+m[3]+'/'+(m[4]||''):'';
const la=u=>B&&typeof u==='string'&&!/^([a-z][a-z0-9+.-]*:|\\/|#|$)/i.test(u)&&!/\\.html([?#]|$)/.test(u)?B+u.replace(/^\\.\\//,''):u;
window.plumeEcrire=t=>document.write(t.replace(/(src|href)="([^"]+)"/g,(_,a,u)=>a+'="'+la(u)+'"'));
if(!B)return;
const lire=window.fetch;window.fetch=(u,o)=>lire.call(window,la(u),o);
for(const [C,a] of [[HTMLMediaElement,'src'],[HTMLImageElement,'src'],[HTMLLinkElement,'href']]){const d=Object.getOwnPropertyDescriptor(C.prototype,a);Object.defineProperty(C.prototype,a,{...d,set(v){d.set.call(this,la(v))}})}})()`

function brancher(dossier) {
  for (const f of fs.readdirSync(dossier).filter((f) => f.endsWith('.html'))) {
    const chemin = path.join(dossier, f)
    let page = fs.readFileSync(chemin, 'utf8')
    if (page.includes('plumeEcrire')) continue
    const fin = page.indexOf('</head>'), tete = page.slice(0, fin)
    // Les fichiers annoncés et les programmes de la page, dans leur ordre : écrits par la page une fois l'adresse connue.
    const balises = []
    const reste = tete.replace(/[ \t]*(<link [^>]*href="\.\/(?:assets|mascottes)\/[^"]*"[^>]*>|<script type="module"[^>]* src="\.\/assets\/[^"]*"[^>]*><\/script>)\n?/g, (_, b) => { balises.push(b); return '' })
    const ecrire = balises.length ? `<script>plumeEcrire(${JSON.stringify(balises.join('')).replace(/<\/script/g, '<\\/script')})</script>\n` : ''
    page = reste.replace(/<meta charset="[^"]*"\s*\/?>/i, (x) => `${x}\n<script>${TETE}</script>`) + ecrire + page.slice(fin)
    if (!page.includes('window.plumeEcrire')) throw new Error(`${f} : pas d'annonce de l'alphabet (charset) où se brancher`)
    fs.writeFileSync(chemin, page)
  }
}
module.exports = { brancher }
if (require.main === module) brancher(path.resolve(process.argv[2]))
