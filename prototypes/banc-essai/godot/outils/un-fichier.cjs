// Rassemble un export Web de Godot (index.html, .js, .wasm, .pck) en UN fichier HTML.
// Le moteur et les données sont rangés dans la page en base64, et les demandes
// de fichiers du moteur sont servies depuis la page elle-même : aucune requête.
// Usage : node un-fichier.cjs <dossier de l'export> <fichier de sortie.html>
const fs = require('fs');
const path = require('path');
const [dir, out] = process.argv.slice(2);
if (!dir || !out) { console.error('usage: node un-fichier.cjs <export> <sortie.html>'); process.exit(1); }
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'index.js'), 'utf8');
const files = {};
for (const f of fs.readdirSync(dir)) {
  if (/\.(wasm|pck)$/.test(f)) files[f] = fs.readFileSync(path.join(dir, f)).toString('base64');
}
const types = { wasm: 'application/wasm', pck: 'application/octet-stream' };
const shim = `
<script>
(function () {
  const packed = ${JSON.stringify(Object.fromEntries(Object.keys(files).map((f) => [f, null])))};
  const real = window.fetch ? window.fetch.bind(window) : null;
  function bytes(name) {
    const el = document.getElementById('paquet-' + name);
    const bin = atob(el.textContent);
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    el.textContent = '';
    return a;
  }
  window.fetch = function (url, opts) {
    const name = String(url && url.url ? url.url : url).split('?')[0].split('/').pop();
    if (name in packed) {
      const ext = name.split('.').pop();
      return Promise.resolve(new Response(bytes(name), { status: 200, headers: { 'Content-Type': ${JSON.stringify(types)}[ext] } }));
    }
    return real(url, opts);
  };
})();
</script>`;
const blobs = Object.entries(files).map(([f, b]) => `<script type="application/octet-stream" id="paquet-${f}">${b}</script>`).join('\n');
html = html.replace('<script src="index.js"></script>', () => `${blobs}\n${shim}\n<script>${js.replace(/<\/script/g, '<\\/script')}</script>`);
html = html.replace(/ src="index\.png"/, ' src=""');
fs.writeFileSync(out, html);
console.log(out, fs.statSync(out).size, 'octets');
