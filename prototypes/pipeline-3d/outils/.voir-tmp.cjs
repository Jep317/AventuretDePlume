// node /tmp/voir.cjs page.html hash tailleWxH sortie ms1,ms2..
const { chromium } = require('playwright')
;(async()=>{const [,,page,hash,t,out,ms='4000']=process.argv;const [width,height]=t.split('x').map(Number)
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']})
const p=await b.newPage({viewport:{width,height},hasTouch:true});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));p.on("console",m=>m.type()==='error'&&console.log('C',m.text().slice(0,300)))
await p.goto('file://'+page+'#'+hash);await p.waitForFunction(()=>window.annexePage||window.tournee,null,{timeout:25000}).catch(e=>console.log(e.message))
let i=0;for(const m of ms.split(',')){await p.waitForTimeout(+m);await p.screenshot({path:`${out}-${++i}.jpg`,type:'jpeg',quality:80})}
console.log(JSON.stringify(await p.evaluate(()=>(window.annexePage||window.tournee)?.etat().journal.slice(-6))));await b.close()})()
