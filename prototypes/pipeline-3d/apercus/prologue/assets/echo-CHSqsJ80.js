import{G as T,f as g,D as V,C as A,a as x,M as d,W as y,S as C,V as O,a7 as b}from"./heros-textes-DLMyTh3t.js";import{s as _}from"./reglages-parent-s6Smr7vy.js";const z=new URL("berenice-D6q5fz2A.webp",import.meta.url).href,u=4,w=4.2,q=`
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
`;class H{constructor(e){this.qui=e}qui;halo=1.5;noirVise=0;rang=0;u={uNoir:{value:0},uHalo:{value:1.5},uQui:{value:new O},uOndes:{value:Array.from({length:u},()=>new b(0,0,0,99))},uForces:{value:new Array(u).fill(0)}};faites=new Set;plusTard=[];brancher(e){e.traverse(t=>{const a=t.material;for(const o of Array.isArray(a)?a:a?[a]:[])this.matiere(o)})}matiere(e){const t=e;if(this.faites.has(e)||!(t.isMeshStandardMaterial||t.isMeshBasicMaterial))return;this.faites.add(e);const a=e.onBeforeCompile,o=e.customProgramCacheKey;e.onBeforeCompile=(r,n)=>{a.call(e,r,n),Object.assign(r.uniforms,this.u),r.vertexShader=`varying vec3 vEcho;
`+r.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
vEcho = (modelMatrix * vec4(transformed, 1.0)).xyz;`);const i=e.vertexColors,s=t.isMeshStandardMaterial?"normal":"vec3(0.0, 0.0, 1.0)";r.fragmentShader=q+r.fragmentShader.replace("#include <opaque_fragment>",`
        ${i?"":"if (distance(vEcho, cameraPosition) < 1.25 * uNoir) discard;"}
        outgoingLight *= mix(1.0, 0.015 + 0.985 * (1.0 - smoothstep(uHalo * 0.35, uHalo, distance(vEcho, uQui))), uNoir);
        outgoingLight += lueurEcho(diffuseColor.rgb, ${s});
        #include <opaque_fragment>`)},e.customProgramCacheKey=()=>o.call(e)+"|echo"+(e.vertexColors?"P":""),e.needsUpdate=!0}noir(e,t=!1){this.noirVise=e?1:0,t&&(this.u.uNoir.value=this.noirVise)}sonner(e,t){this.onde(e,1),t&&this.plusTard.push({dans:.9,p:t.clone(),force:.35})}onde(e,t){const a=this.rang++%u;this.u.uOndes.value[a].set(e.x,e.y,e.z,0),this.u.uForces.value[a]=t}passee(e){let t=1/0;return this.u.uOndes.value.forEach((a,o)=>{if(this.u.uForces.value[o]>0){const r=a.w-Math.hypot(a.x-e.x,a.y-e.y,a.z-e.z)/w;r>=0&&(t=Math.min(t,r))}}),t===1/0?-1:t}image(e){const t=this.u;t.uNoir.value+=Math.sign(this.noirVise-t.uNoir.value)*Math.min(Math.abs(this.noirVise-t.uNoir.value),e/1.2),t.uHalo.value+=(this.halo-t.uHalo.value)*Math.min(1,e*1.5),this.qui.getWorldPosition(t.uQui.value).y+=.45,t.uOndes.value.forEach((a,o)=>{a.w+=e,a.w>8&&(t.uForces.value[o]=0)});for(const a of this.plusTard)a.dans-=e;for(const a of this.plusTard.filter(o=>o.dans<=0))this.onde(a.p,a.force),this.plusTard.splice(this.plusTard.indexOf(a),1)}}let v=null;function P(c=1250,e=0,t=1,a=3){try{v??=new AudioContext,v.state==="suspended"&&v.resume();const o=v,r=o.currentTime,n=c<600?2.6:1.3;for(let i=0;i<=a;i++){const s=r+i*.38,E=.09*t*.42**i,p=o.createStereoPanner(),l=o.createBiquadFilter();p.pan.value=Math.max(-1,Math.min(1,e*(i%2?-.5:1))),l.type="lowpass",l.frequency.value=9e3/(1+i*1.6),l.connect(p).connect(_(o));for(const[M,S,m]of[[1,1,1],[2,.55,.7],[2.76,.4,.5],[5.4,.18,.25]]){const h=o.createOscillator(),f=o.createGain();h.frequency.value=c*M,f.gain.setValueAtTime(0,s),f.gain.linearRampToValueAtTime(E*S,s+.006),f.gain.exponentialRampToValueAtTime(1e-4,s+n*m),h.connect(f).connect(l),h.start(s),h.stop(s+n*m+.05)}}}catch{}}function $(){const c=new T,e=new g({color:new A("#E2B04A"),roughness:.35,metalness:.2,side:V}),t=[[.004,0],[.018,-.004],[.026,-.02],[.03,-.045],[.043,-.066]].map(([n,i])=>new x(n,i)),a=new d(new y(t,14),e);a.position.y=-.035;const o=new d(new y([[0,.03],[.011,.025],[.008,0],[.011,-.036],[0,-.037]].map(([n,i])=>new x(n,i)),8),new g({color:"#7A4E2C",roughness:.8})),r=new d(new C(.009,8,6),e);return r.position.y=-.1,c.add(a,o,r),c}export{H as E,z as _,$ as c,P as t};
