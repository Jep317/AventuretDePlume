const { chromium } = require('playwright')
;(async()=>{const [,,page,hash,t,out,...vues]=process.argv;const [width,height]=t.split('x').map(Number)
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']})
const p=await b.newPage({viewport:{width,height}});p.on('pageerror',e=>console.log('ERR',e.message))
await p.goto('file://'+page+'#'+hash);await p.waitForFunction(()=>window.annexePage,null,{timeout:40000});await p.waitForTimeout(1500)
console.log(await p.evaluate(()=>JSON.stringify(window.annexePage.R.camera.position)))
let i=0;for(const v of vues){await p.evaluate(v=>{const {R}=window.annexePage;R.renderer.setAnimationLoop(null);document.querySelector('#fondu').style.opacity=0;R.camera.position.set(v[0],v[1],v[2]);R.camera.lookAt(v[3],v[4],v[5]);R.camera.updateMatrixWorld();R.renderer.render(R.monde,R.camera)},v.split(',').map(Number));await p.screenshot({path:`${out}-${++i}.jpg`,type:'jpeg',quality:80})}
await b.close()})()
