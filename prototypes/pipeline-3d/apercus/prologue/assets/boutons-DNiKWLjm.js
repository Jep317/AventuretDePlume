const c=`
#choix-ecrit { position: fixed; left: 50%; bottom: max(64px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; z-index: 7; width: max-content; max-width: 94vw; }
#choix-ecrit[hidden] { display: none; }
#choix-ecrit button { font: 600 20px Andika, sans-serif; padding: 10px 18px; border-radius: 12px; border: 2px solid #7A5230;
  background: #FFF6E5; color: #3B2A1A; cursor: pointer; box-shadow: 0 3px 0 #7A5230; }
/* Au téléphone couché : plus bas et moins hauts, pour ne pas couvrir ce qui se touche dans l'image (la coccinelle et le
   poteau de la halte, 22/12). La page d'essai garde sa barre au-dessous. */
@media (max-height: 480px) {
  #choix-ecrit { bottom: 50px; gap: 10px; }
  .enchaine #choix-ecrit { bottom: max(10px, env(safe-area-inset-bottom)); }
  #choix-ecrit button { font-size: 17px; padding: 5px 14px; }
}
/* Sur un petit écran, à droite des ronds du coin (maison, plein écran, musique ; un lieu piloté en a un
   de plus, réentendre : src/lieu-pilote.ts) : ils se couvraient. Le coin bas
   droit reste à la pause. */
@media (max-height: 480px) and (max-width: 760px) {
  .enchaine #choix-ecrit { left: 180px; right: 12px; transform: none; width: auto; max-width: none; }
}
#choix-ecrit button:active { transform: translateY(2px); box-shadow: 0 1px 0 #7A5230; }
`;let e=null,i=null;function d(){if(e)return e;const a=document.createElement("style");return a.textContent=c,document.head.append(a),e=document.createElement("div"),e.id="choix-ecrit",e.hidden=!0,document.body.append(e),e}function p(a){const t=d();return i?.(null),t.innerHTML="",new Promise(r=>{i=n=>{t.hidden=!0,t.innerHTML="",i=null,r(n)};for(const n of a){const o=document.createElement("button");o.type="button",o.dataset.choix=n.id,o.textContent=n.texte,o.onclick=s=>{s.stopPropagation(),i?.(n.id)},t.append(o)}t.hidden=!1})}function x(){i?.(null)}const l=()=>u()?innerHeight-e.getBoundingClientRect().top:document.querySelector("#barre")?.offsetHeight??0,u=()=>!!e&&!e.hidden;export{x as c,l as h,p as m};
