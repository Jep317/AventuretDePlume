import{m as d,f as m}from"./rendu-wFfSB1ZG.js";import{al as x}from"./heros-textes-DIfSSr17.js";import{r as p,D as c}from"./relance-v1yrlYJt.js";async function g(t,e){const n=d([{id:"ouvrir",texte:e.faire,vers:["passage"]},{id:"continuer",texte:e.continuer}]),o=t.toucher([{vers:"passage",objets:e.objets,devant:!0}]),a=Promise.race([n,o.then(()=>"ouvrir")]);p(a,[{apres:c[0],dire:()=>t.dire(e.relance)}],()=>t.occupee());const i=await a;return m(),t.fermer(),i==="ouvrir"}let s=null;function u(){if(s)return s;const t=document.createElement("style");t.textContent=`
#mots-passage { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 6; display: flex; align-items: center;
  gap: 14px; width: max-content; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 8px 10px 8px 18px; border-radius: 12px; border: 2px solid #7A5230; background: #FFF6E5; color: #2A1E14; pointer-events: none; }
#mots-passage[hidden] { display: none; }
#mots-passage p { margin: 0; font: 400 28px/1.3 Andika, sans-serif; }
#mots-passage button { flex: none; font: 600 17px Andika, sans-serif; min-height: 48px; padding: 5px 14px; border-radius: 12px; border: 2px solid #7A5230; background: #fff; color: #3B2A1A; cursor: pointer; pointer-events: auto; }
/* Au téléphone : entre les ronds du coin (à gauche) et la pause (à droite). */
@media (max-height: 480px) {
  .enchaine #mots-passage { left: var(--coin, 236px); right: 76px; transform: none; width: auto; max-width: none; justify-content: space-between; bottom: max(8px, env(safe-area-inset-bottom)); }
  #mots-passage p { font-size: 24px; line-height: 1.2; }
}
/* Un petit téléphone : la phrase longue ne doit pas monter sur les objets à toucher. */
@media (max-height: 480px) and (max-width: 760px) {
  #mots-passage { gap: 8px; padding: 4px 6px 4px 12px; }
  #mots-passage p { font-size: 18px; line-height: 1.15; }
  #mots-passage button { font-size: 14px; padding: 4px 8px; }
}
`,document.head.append(t);const e=document.createElement("div"),n=document.createElement("p"),o=document.createElement("button");return e.id="mots-passage",e.hidden=!0,o.type="button",o.textContent="Lire avec Plume",e.append(n,o),document.body.append(e),s={boite:e,texte:n,avec:o}}const v=()=>!!s&&!s.boite.hidden;function l(){s&&(s.boite.hidden=!0)}async function w(t,e){const n=u(),o=new Map(e.objets.map(a=>["choix:"+a.id,a]));n.texte.textContent=x(e.texte),n.avec.onclick=()=>{t.noter("lire avec Plume"),t.lireAvec(e.texte)},n.boite.hidden=!1;try{for(await e.consigne();;){const a=t.toucher(e.objets.map(r=>({vers:"choix:"+r.id,objets:[r.objet]})));p(a,c.map(r=>({apres:r,dire:()=>t.dire(e.relance)})),()=>t.occupee());const i=o.get((await a).vers).id;if(t.lireAvec(null),t.noter(`touché : ${i}`),i===e.bon)return;await t.dire(e.relis,"non")}}finally{l()}}export{l as a,w as c,v as m,g as v};
