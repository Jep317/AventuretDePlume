// Le robot de la page de la gare (lot HD1) : Plume se promène (gare, tour, gare, rue, gare), lit le catalogue et la notice, voit
// les colis, la table et le mécanisme, tourne le cadran d'essai. Images dans /tmp. MOBILE=1 : téléphone couché, au doigt.
// PAGE=gare npx vite build ; NODE_PATH=$(npm root -g) [MOBILE=1] node outils/jouer-gare.cjs
const {chromium,devices}=require('playwright');(async()=>{
const mob=process.env.MOBILE;const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const c=await b.newContext(mob?{...devices['Pixel 7 landscape']}:{viewport:{width:1100,height:620}});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message))
await p.goto('file://'+require('path').resolve('dist-gare/gare.html')+'#pause');await p.waitForFunction(()=>window.essai?.avancer,null,{timeout:60000})
const n=mob?'m':'d';let i=0;const shot=async t=>{await p.evaluate(()=>essai.avancer(0.03,true));await p.waitForTimeout(150);await p.evaluate(()=>essai.avancer(0.03,true));await p.screenshot({path:`/tmp/gare-${n}-${i++}.jpg`,type:'jpeg',quality:85});console.log(i-1,t)}
const pret=async()=>{for(let k=0;k<400;k++){const e=await p.evaluate(()=>{essai.avancer(0.25);return essai.etat()});if(e.pret)return e;await p.waitForTimeout(15)}throw Error('jamais pret')}
const jusqua=async(f,q)=>{for(let k=0;k<400;k++){const e=await p.evaluate(()=>{essai.avancer(0.25);return {...essai.etat(),revenir:!document.querySelector('#retour-vue').hidden}});if(f(e))return e;await p.waitForTimeout(15)}throw Error('attendu : '+q)}
const tap=async id=>{await pret();for(let k=0;k<8;k++)await p.evaluate(()=>essai.avancer(0.2,true));const o=await p.evaluate(x=>essai.ou(x),id);if(!o)throw Error('pas à l écran '+id);const e=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,o);console.log(id,o.map(Math.round),e);mob?await p.touchscreen.tap(...o):await p.mouse.click(...o)}
const lu=async(id,t)=>{await tap(id);await jusqua(e=>e.lit,id);for(let k=0;k<8;k++)await p.evaluate(()=>essai.avancer(0.2,true));await shot(t);await p.click('#j-ai-lu')}
const pres=async(id,t,f)=>{await tap(id);await jusqua(e=>e.revenir,id);await shot(t);if(f)await f();await p.click('#retour-vue');await pret()}
try{
await pret();await shot('gare')
await lu('voir:guichet','catalogue');await pres('voir:colis','colis')
await pres('voir:table','table',async()=>{const r=await p.evaluate(()=>essai.cadran());const a=(t)=>[r[0]+Math.sin(t)*r[2]*.7,r[1]-Math.cos(t)*r[2]*.7];if(!mob){await p.mouse.move(...a(0.05));await p.mouse.down();for(let k=1;k<=12;k++)await p.mouse.move(...a(k*Math.PI/6*0.97+.05));await p.mouse.up();console.log('cadran',await p.evaluate(()=>essai.etat().essai))}})
await tap('village.tour-de-l-horloge');await jusqua(e=>e.ici==='tour'&&e.pret,'tour');await shot('tour')
await lu('voir:notice','notice')
await p.evaluate(()=>{essai.geste('roue',true);essai.geste('porte',false);essai.geste('poids',true);essai.regler('juste')});for(let k=0;k<20;k++)await p.evaluate(()=>essai.avancer(0.2))
await shot('tour remontée');await pres('voir:mecanisme','mecanisme')
await tap('village.gare');await jusqua(e=>e.ici==='gare'&&e.pret,'gare');await shot('gare juste')
await tap('village.rue-de-mirabou');await jusqua(e=>e.ici==='rue'&&e.pret,'rue');await shot('rue')
await tap('village.gare');await jusqua(e=>e.ici==='gare'&&e.pret,'gare');await p.evaluate(()=>essai.regler('lente',0));await shot('gare lente');console.log('VERT')
}catch(e){console.log('ROUGE',e.message);process.exitCode=1;await shot('échec')}
await b.close()})()
