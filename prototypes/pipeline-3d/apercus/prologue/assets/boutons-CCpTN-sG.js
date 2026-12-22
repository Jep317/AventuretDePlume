const d=`
#choix-ecrit { position: fixed; left: 50%; bottom: max(64px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; z-index: 7; width: max-content; max-width: 94vw; }
#choix-ecrit[hidden] { display: none; }
#choix-ecrit button { font: 600 20px Andika, sans-serif; padding: 10px 18px; border-radius: 12px; border: 2px solid #7A5230;
  background: #FFF6E5; color: #3B2A1A; cursor: pointer; box-shadow: 0 3px 0 #7A5230; }
#choix-ecrit button:active { transform: translateY(2px); box-shadow: 0 1px 0 #7A5230; }
`;let t=null,r=null;function s(){if(t)return t;const i=document.createElement("style");return i.textContent=d,document.head.append(i),t=document.createElement("div"),t.id="choix-ecrit",t.hidden=!0,document.body.append(t),t}function x(i){const e=s();return r?.(null),e.innerHTML="",new Promise(a=>{r=n=>{e.hidden=!0,e.innerHTML="",r=null,a(n)};for(const n of i){const o=document.createElement("button");o.type="button",o.dataset.choix=n.id,o.textContent=n.texte,o.onclick=c=>{c.stopPropagation(),r?.(n.id)},e.append(o)}e.hidden=!1})}function p(){r?.(null)}export{p as c,x as m};
