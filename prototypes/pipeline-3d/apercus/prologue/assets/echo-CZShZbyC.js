import{G as S,f as g,D as V,C as A,a as x,M as d,x as y,a2 as C,V as O,a3 as b}from"./heros-textes-CBxP3BZV.js";const F=new URL("berenice-D6q5fz2A.webp",import.meta.url).href,u=4,w=4.2,_=`
varying vec3 vEcho;
uniform float uNoir, uHalo;
uniform vec3 uQui;
uniform vec4 uOndes[${u}];
uniform float uForces[${u}];
float hasardEcho(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
vec3 lueurEcho(vec3 couleur, vec3 n) {
  vec3 s = vec3(0.0);
  float clair = 0.35 + 0.65 * dot(couleur, vec3(0.3, 0.6, 0.1));
  for (int i = 0; i < ${u}; i++) {
    vec3 v = uOndes[i].xyz - vEcho;
    float d = length(v), a = uOndes[i].w - d / ${w.toFixed(1)};
    if (uForces[i] <= 0.0 || a < 0.0) continue;
    float face = 0.3 + 0.7 * abs(dot(n, normalize((viewMatrix * vec4(v, 0.0)).xyz)));
    float front = exp(-a * a * 130.0), traine = exp(-a * 0.75);
    vec3 teinte = mix(vec3(0.16, 0.42, 0.62), vec3(0.36, 0.24, 0.62), 0.5 + 0.5 * sin(d * 1.7));
    float grain = hasardEcho(floor(vEcho * 60.0));
    float etoile = step(0.988, grain) * (0.5 + 0.5 * sin(a * 9.0 + grain * 900.0));
    s += uForces[i] / (1.0 + d * 0.22) * (front * vec3(0.75, 0.95, 1.0) * 0.7 + traine * (teinte * face * mix(vec3(clair), couleur * 2.4, 0.55) * 2.0 + etoile * vec3(1.3, 1.4, 1.5)));
  }
  return s;
}
`;class N{constructor(e){this.qui=e}qui;halo=1.5;noirVise=0;rang=0;u={uNoir:{value:0},uHalo:{value:1.5},uQui:{value:new O},uOndes:{value:Array.from({length:u},()=>new b(0,0,0,99))},uForces:{value:new Array(u).fill(0)}};faites=new Set;plusTard=[];brancher(e){e.traverse(a=>{const t=a.material;for(const o of Array.isArray(t)?t:t?[t]:[])this.matiere(o)})}matiere(e){const a=e;if(this.faites.has(e)||!(a.isMeshStandardMaterial||a.isMeshBasicMaterial))return;this.faites.add(e);const t=e.onBeforeCompile,o=e.customProgramCacheKey;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),Object.assign(n.uniforms,this.u),n.vertexShader=`varying vec3 vEcho;
`+n.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
vEcho = (modelMatrix * vec4(transformed, 1.0)).xyz;`);const i=e.vertexColors,s=a.isMeshStandardMaterial?"normal":"vec3(0.0, 0.0, 1.0)";n.fragmentShader=_+n.fragmentShader.replace("#include <opaque_fragment>",`
        ${i?"":"if (distance(vEcho, cameraPosition) < 1.25 * uNoir) discard;"}
        outgoingLight *= mix(1.0, 0.015 + 0.985 * (1.0 - smoothstep(uHalo * 0.35, uHalo, distance(vEcho, uQui))), uNoir);
        outgoingLight += lueurEcho(diffuseColor.rgb, ${s});
        #include <opaque_fragment>`)},e.customProgramCacheKey=()=>o.call(e)+"|echo"+(e.vertexColors?"P":""),e.needsUpdate=!0}noir(e,a=!1){this.noirVise=e?1:0,a&&(this.u.uNoir.value=this.noirVise)}sonner(e,a){this.onde(e,1),a&&this.plusTard.push({dans:.9,p:a.clone(),force:.35})}onde(e,a){const t=this.rang++%u;this.u.uOndes.value[t].set(e.x,e.y,e.z,0),this.u.uForces.value[t]=a}passee(e){let a=1/0;return this.u.uOndes.value.forEach((t,o)=>{if(this.u.uForces.value[o]>0){const n=t.w-Math.hypot(t.x-e.x,t.y-e.y,t.z-e.z)/w;n>=0&&(a=Math.min(a,n))}}),a===1/0?-1:a}image(e){const a=this.u;a.uNoir.value+=Math.sign(this.noirVise-a.uNoir.value)*Math.min(Math.abs(this.noirVise-a.uNoir.value),e/1.2),a.uHalo.value+=(this.halo-a.uHalo.value)*Math.min(1,e*1.5),this.qui.getWorldPosition(a.uQui.value).y+=.45,a.uOndes.value.forEach((t,o)=>{t.w+=e,t.w>8&&(a.uForces.value[o]=0)});for(const t of this.plusTard)t.dans-=e;for(const t of this.plusTard.filter(o=>o.dans<=0))this.onde(t.p,t.force),this.plusTard.splice(this.plusTard.indexOf(t),1)}}let v=null;function z(c=1250,e=0,a=1,t=3){try{v??=new AudioContext,v.state==="suspended"&&v.resume();const o=v,n=o.currentTime,r=c<600?2.6:1.3;for(let i=0;i<=t;i++){const s=n+i*.38,E=.09*a*.42**i,p=o.createStereoPanner(),l=o.createBiquadFilter();p.pan.value=Math.max(-1,Math.min(1,e*(i%2?-.5:1))),l.type="lowpass",l.frequency.value=9e3/(1+i*1.6),l.connect(p).connect(o.destination);for(const[M,T,m]of[[1,1,1],[2,.55,.7],[2.76,.4,.5],[5.4,.18,.25]]){const h=o.createOscillator(),f=o.createGain();h.frequency.value=c*M,f.gain.setValueAtTime(0,s),f.gain.linearRampToValueAtTime(E*T,s+.006),f.gain.exponentialRampToValueAtTime(1e-4,s+r*m),h.connect(f).connect(l),h.start(s),h.stop(s+r*m+.05)}}}catch{}}function H(){const c=new S,e=new g({color:new A("#E2B04A"),roughness:.35,metalness:.2,side:V}),a=[[.004,0],[.018,-.004],[.026,-.02],[.03,-.045],[.043,-.066]].map(([r,i])=>new x(r,i)),t=new d(new y(a,14),e);t.position.y=-.035;const o=new d(new y([[0,.03],[.011,.025],[.008,0],[.011,-.036],[0,-.037]].map(([r,i])=>new x(r,i)),8),new g({color:"#7A4E2C",roughness:.8})),n=new d(new C(.009,8,6),e);return n.position.y=-.1,c.add(t,o,n),c}export{N as E,F as _,H as c,z as t};
