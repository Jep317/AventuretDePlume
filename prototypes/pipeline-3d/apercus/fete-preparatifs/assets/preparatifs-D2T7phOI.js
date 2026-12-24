import{a2 as ie,a3 as Se,a4 as gs,a5 as hs,a6 as bs,a7 as ei,a8 as We,a9 as Ft,aa as qs,ab as xs,ac as tr,ad as nr,ae as js,af as Vs,o as Es,n as As,ag as Ls,ah as ys,ai as Ps,aj as rr,ak as Ms,al as Os}from"./panneau-Cadf7z6r.js";import{L as an,F as Ss,M as Ts,R as Cs,C as Ns,b as ws,O as Is,P as Rs,E as $s,V as Us,T as Fs,c as Bs}from"./monde-BuLU32jF.js";let mt=null;function _s(e){mt?.fermer();const t=w("div",`annexe ${e.classe??""}`);t.setAttribute("role","dialog");const r=w("p","annexe-titre");r.append(...[e.titre].flat()),t.setAttribute("aria-label",r.textContent);const n=w("div","annexe-haut");if(e.arreter&&n.append(ce(e.sortie??"◀ Arrêter",()=>e.arreter(),"annexe-sortie")),n.append(r),e.reentendre){const d=ce("🔊",e.reentendre,"annexe-son");d.setAttribute("aria-label","Réécouter"),n.append(d)}const i=w("div","annexe-corps"),s=w("p","annexe-note");s.hidden=!0,s.setAttribute("aria-live","polite"),t.append(n,i,s),document.body.append(t);let a=!1;t.addEventListener("pointerdown",()=>{a=!0},!0),t.addEventListener("click",d=>{!a&&d.detail&&(d.stopPropagation(),d.preventDefault())},!0),document.body.classList.add("annexe-ouverte");let o=0,u=0;const l=()=>{o&&(o=0,e.dire?.couper?.())},m={boite:t,corps:i,note:d=>{s.textContent=d,s.hidden=!d},dire:async(...d)=>{l();const g=o=++u;for(const[h,V]of d){if(o!==g)return;await e.dire?.(h,V)}o===g&&(o=0)},fermer:()=>{l(),t.remove(),mt===m&&(mt=null,document.body.classList.remove("annexe-ouverte"))}};return mt=m,m}function w(e,t="",r=""){const n=document.createElement(e);return t&&(n.className=t),r&&(n.textContent=r),n}function ce(e,t,r=""){const n=w("button",r,e);return n.type="button",n.onclick=i=>{i.stopPropagation(),t()},n}function ks(e){e.classList.remove("tremble"),e.offsetWidth,e.classList.add("tremble")}const Js=/(^|[#&])sans-relance(&|$)/.test(typeof location>"u"?"":location.hash);function Ds(e,t,r=()=>!1){if(Js||!t.length)return()=>{};let n=performance.now(),i=0,s=!1,a=!1;const o=()=>{n=performance.now()};addEventListener("pointerdown",o,!0);const u=setInterval(()=>{if(!(a||s)){if(i>=t.length)return l();if(r()||document.hidden){n=performance.now();return}performance.now()-n<t[i].apres*1e3||(s=!0,t[i++].dire().finally(()=>{s=!1,n=performance.now()}))}},250);function l(){a=!0,clearInterval(u),removeEventListener("pointerdown",o,!0)}return e.finally(l),o}const Gs=[20,25],b=2,H="village.poste",le="village.place",W="montagne.sentier",S="montagne.sommet",p=(e,t=1,r)=>({nom:e,force:t,...r?{nuance:r}:{}}),f=(e,t,r,n,i={})=>({t:"dit",qui:t,texte:r,emotion:n,cle:e,...i}),E=(e,t)=>({t:"temps",montre:e,...t?{si:t}:{}}),A=(e,t)=>({fait:e,vaut:t}),M=e=>({non:e}),Hs=["a-venir","demandee","pas-encore","preparatifs","montee","sommet","allumee","faite"],j=(...e)=>({fait:"fete.etape",parmi:e}),Ee=e=>({mettre:"fete.etape",a:e}),tt=["lentille","miroir","lucioles"],zs=["bois","fleurs","etoiles"],Qs=e=>({id:e,valeurs:"oui-non",depart:!1,definitif:[!0],pourLaFete:!0}),Ws=[...["guet.fait","mystere.devine","mystere.resolu","secret.barnabe","rosalie.tarte-offerte","pepin.rencontre","fete.heure"].map(Qs),{id:"pepin.poeme",valeurs:["aucun","sans-nom","signe"],depart:"aucun",definitif:["sans-nom","signe"],pourLaFete:!0},{id:"horloge.etat",valeurs:["arretee","juste","lente"],depart:"arretee",pourLaFete:!0}].map(e=>({...e,provisoire:!0})),Xs=[{id:"fete.etape",valeurs:[...Hs],depart:"a-venir"},{id:"fete.cartons",valeurs:"nombre",depart:0},{id:"fete.caisses",valeurs:"nombre",depart:0},...[1,2].map(e=>({id:`lanterne.lumiere.${e}`,valeurs:["aucune",...tt],depart:"aucune",pourLaFete:!0})),{id:"montee.devant",valeurs:["aucun","margot","gisele","mascotte"],depart:"aucun"},{id:"montee.carrefour",valeurs:"nombre",depart:0},{id:"fete.decorations",valeurs:"nombre",depart:0},{id:"fete.cadre",valeurs:["aucun",...zs],depart:"aucun",pourLaFete:!0},{id:"fete.faite",valeurs:"oui-non",depart:!1,definitif:[!0],libelle:"la Grande Lanterne est rallumée"}],ti={un:[A("fete.lumiere","rose"),A("tempete.bilan.observatoire","protege")]},on={un:[A("fete.lumiere","guirlande"),A("tempete.bilan.observatoire","abime")]},ir=A("tempete.bilan.remise","abime"),he={lentille:null,miroir:ti,lucioles:{fait:"pepin.rencontre"}},ni={un:[A("chevrette","clochette"),{tous:[M(A("chevrette","au-sommet")),A("tempete.bilan.alpage","protege")]}]},Cn={un:[A("chevrette","au-sommet"),{tous:[M(A("chevrette","clochette")),A("tempete.bilan.alpage","abime")]}]},Lt=A("pepin.poeme","signe"),ri=A("pepin.poeme","sans-nom"),un={fait:"gisele.promet-le-lait"},ii={fait:"rosalie.a-retrouve-sa-recette"},Pe={fait:"mystere.devine"},Be=A("horloge.etat","juste"),nt=A("horloge.etat","lente"),si={tous:[M(Be),M(nt)]},Ks=["charrette","deux-familles","castors"],ai=[{si:A("riviere.voie","augustin"),vaut:"charrette"},{si:A("riviere.voie","partagee"),vaut:"deux-familles"}],pt={vue:"fete.provisions",vaut:"castors"},Zs=[{id:"fete.provisions",valeurs:[...Ks],regles:ai,defaut:"castors"}],Ys=8,oi=[{id:"mystere-devine",sujet:"mystere",qui:"mamie-berenice",si:Pe,texte:"Je t’ai fait un clin d’œil, parce que tu avais tout deviné !",emotion:p("malice",2,"un clin d’œil")},{id:"mystere-surprise",sujet:"mystere",qui:"mamie-berenice",si:M(Pe),texte:"Je me suis bien cachée, parce que je voulais te faire la surprise.",emotion:p("malice",2)},{id:"riviere-pont",sujet:"riviere",qui:"augustin",si:A("riviere.voie","augustin"),texte:"La charrette a passé la rivière, parce que tu as réparé mon pont.",emotion:p("joie",2)},{id:"riviere-castors",sujet:"riviere",qui:"firmin",si:A("riviere.voie","firmin"),texte:"On a porté toutes les caisses, parce que tu nous as aidés au barrage !",emotion:p("fierte",2,"vantard")},{id:"riviere-ensemble",sujet:"riviere",qui:"lili",si:A("riviere.voie","partagee"),texte:"Papa et Firmin chantent ensemble, parce que tu les as réconciliés.",emotion:p("tendresse",2,"timide, tout bas")},{id:"chevrette-a-l-abri",sujet:"chevrette",qui:"gisele",si:ni,texte:"Ma Chevrette est venue avec moi, parce que la nuit de tempête, tu nous as fait prévenir.",emotion:p("joie",2)},{id:"chevrette-retrouvee",sujet:"chevrette",qui:"gisele",si:Cn,texte:"J’ai retrouvé ma Chevrette, parce que tu as pris le bon chemin !",emotion:p("joie",3,"soulagée")},{id:"pepin-signe",sujet:"pepin",qui:"rosalie",si:Lt,texte:"Pépin joue à côté de moi, parce que tu l’as aidé à signer.",emotion:p("tendresse",2)},{id:"pepin-sans-nom",sujet:"pepin",qui:"rosalie",si:ri,texte:"Une flûte joue pour moi dans les arbres, parce que tu m’as porté un poème.",emotion:p("tendresse",2,"rêveuse")},{id:"horloge-juste",sujet:"horloge",qui:"hector",si:Be,texte:"L’horloge a sonné pile à l’heure, parce que tu l’as réparée.",emotion:p("fierte",2,"digne")},{id:"horloge-lente",sujet:"horloge",qui:"hector",si:nt,texte:"L’horloge sonne en retard, parce que sa roue est en bois. Chut !",emotion:p("malice",1,"il se retient de rire")},{id:"horloge-arretee",sujet:"horloge",qui:"anatole",si,texte:"J’ai prêté ma montre, parce que l’horloge de la gare dort encore.",emotion:p("joie",1,"il bâille")},{id:"grand-gateau",sujet:"gateau",qui:"rosalie",si:un,texte:"Mon gâteau est si grand, parce que tu as porté ma lettre à Gisèle.",emotion:p("joie",3)},{id:"gateau-de-la-recette",sujet:"gateau",qui:"rosalie",si:{tous:[M(un),ii]},texte:"C’est le gâteau de ma grand-mère, parce que tu m’as rapporté sa recette.",emotion:p("tendresse",2)},{id:"tarte-violette",sujet:"tarte",qui:"rosalie",si:{fait:"rosalie.tarte-offerte"},texte:"Le dessert est tout violet, parce que tu as aimé ma tarte aux mûres !",emotion:p("malice",2)}],ea=[{id:"gourmandise",sujet:"jeux",qui:"rosalie",texte:"J’ai rempli cette assiette, parce que tu en as offert à tout le monde.",emotion:p("joie",2)},{id:"piece",sujet:"jeux",qui:"hector",texte:"Nous rejouons ta pièce ce soir, parce que c’est ta préférée.",emotion:p("fierte",2,"digne")},{id:"constellations",sujet:"jeux",qui:"anatole",texte:"Il y a des dessins dans le ciel, parce que tu as relié les étoiles.",emotion:p("joie",2)},{id:"facades",sujet:"jeux",qui:"lili",texte:"On voit nos maisons d’ici, parce que tu les as peintes.",emotion:p("joie",2,"timide, ravie")}],ta={village:["rosalie","suzette","hector","mila","milo","lucie","lucien"],port:["capitaine","ondine","perle","margot"],riviere:["augustin","leo","lola","lili","lino","lulu","firmin","brindille","copeau"],foret:["noisette","moka"],montagne:["gisele","chevrette","anatole","barnabe","mamie-berenice"]};function xt(e,t){if("tous"in e)return e.tous.every(r=>xt(r,t));if("un"in e)return e.un.some(r=>xt(r,t));if("non"in e)return!xt(e.non,t);if("fait"in e)return t[e.fait]===(e.vaut??!0);throw new Error("Une condition de la fête ne lit que des faits")}const sr=e=>e&&typeof e=="object"&&!Array.isArray(e)?e:{},ar=e=>Array.isArray(e)?e.filter(t=>typeof t=="string"&&!!t):[];function na(e){const t=sr(e?.faits),r=sr(e?.jeux),n=V=>xt(V,t),i=ai.find(V=>n(V.si))?.vaut??"castors",s=n(Lt)?"estrade":n({un:[ri,{fait:"pepin.rencontre"}]})?"loin":"aucune",a=typeof r.gourmandise=="string"&&r.gourmandise?r.gourmandise:null,o=ar(r.constellations),u=ar(r.chanson),l=typeof r.facades=="number"&&r.facades>0?Math.floor(r.facades):0,m=r.piece===!0,d=V=>V==="chevrette"&&n(Cn)?"carrefour":"avec-les-autres",g=Object.entries(ta).flatMap(([V,G])=>G.map(ae=>({qui:ae,groupe:V,place:d(ae)})));s!=="aucune"&&g.push({qui:"pepin",groupe:"foret",place:s});const h={gourmandise:!!a,piece:m,constellations:o.length>0,facades:l>0};return{invites:g,menu:{gateau:n(un)?"grand":n(ii)?"recette":"simple",tarte:n({fait:"rosalie.tarte-offerte"}),gourmandise:a},lumieres:tt.filter(V=>!he[V]||n(he[V])),musique:{flute:s,chanson:u.length&&s!=="aucune"?u:null,duo:i==="deux-familles"},decor:{provisions:i,barnabe:i==="castors"?"chaise":"charrette",eclats:n(on),constellations:o,facades:l,piece:m,invention:r.invention===!0},horloge:n(Be)?"juste":n(nt)?"lente":"arretee",revelation:{version:n(Pe)?"clin-d-oeil":"surprise",barnabeSavait:n({fait:"secret.barnabe"})},parceQue:[...oi.filter(V=>n(V.si)),...ea.filter(V=>h[V.id])].slice(0,Ys).map(({id:V,sujet:G,qui:ae,texte:je,emotion:K})=>({id:V,sujet:G,qui:ae,texte:je,emotion:K}))}}const ui=j("montee","sommet","allumee","faite"),ra=[{id:W,region:"montagne",tranche:b,sorties:[{vers:"montagne.alpage"},{vers:S,si:{fait:"montee.carrefour",min:3}}]},{id:S,region:"montagne",tranche:b,sorties:[{vers:W}]}],ia={"montagne.alpage":[{vers:W,si:ui}]},pe={soir:{avant:"Viens à la fête ce",apres:"!",attendu:{type:"ecrire-mot-dicte",parmi:["soir"],impose:!0}},cadeau:{avant:"Apporte un",apres:".",attendu:{type:"ecrire-mot-dicte",parmi:["cadeau","ballon","repas"],secours:"ballon"}},place:{avant:"Rendez-vous sur la",apres:".",attendu:{type:"ecrire-mot-dicte",parmi:["place"],impose:!0}}},yt=[{id:"rocher",planches:[["sapins","sapins"],["lapins","lapins"],["savons","savons"]],bon:"sapins",ou:"au premier panneau",suite:"le brouillard s’écarte : le chemin monte entre les grands arbres verts",aides:{margot:["D’en haut, je vois de grands arbres pointus, toujours verts !",p("enthousiasme",2)],gisele:["Par là, le sentier est couvert d’aiguilles. Et ça sent bon Noël.",p("joie",1)],mascotte:["Je regarde bien le mot. Il commence comme « salade ».",p("curiosite",1)]}},{id:"pont",planches:[["pot","pot"],["port","port"],["pont","pont"]],bon:"pont",ou:"au deuxième panneau",suite:"le brouillard s’écarte : une vieille arche de pierre passe au-dessus du torrent",aides:{margot:["D’en haut, je vois de l’eau ! Et de quoi passer par-dessus !",p("enthousiasme",2)],gisele:["Mes brebis traversent le torrent par là, sans se mouiller les sabots.",p("joie",1)],mascotte:["Je regarde bien le mot. Il finit comme « mouton ».",p("curiosite",1)]}},{id:"cloche",planches:[["poche","poche"],["cloche","cloche"],["cle","clé"]],bon:"cloche",ou:"au dernier panneau",suite:"ding, dong : le chemin monte tout droit, vers la lumière",aides:{margot:["D’en haut, je vois quelque chose qui brille, et qui se balance !",p("enthousiasme",2)],gisele:["Quand il y a du brouillard, on la fait sonner. Je l’entends de ma ferme.",p("joie",1)],mascotte:["Je regarde bien le mot. Il commence comme « clou ».",p("curiosite",1)]}}],ln=e=>`panneau.${e.id}`,sa=[{id:"chemin-des-gardiens",nom:"le chemin des gardiens",encombrant:!1,usage:"à relire à chaque carrefour",defi:"carrefour.rocher"},{id:"clochette-des-gardiens",nom:"la clochette des gardiens",encombrant:!1,usage:"Mamie Bérénice l’a confiée à Plume"},{id:"carte-postale-de-la-fete",nom:"la carte postale de la fête",encombrant:!1,usage:"gardée dans le carnet, et affichée à la poste"}],aa=[{id:"fete-de-la-lanterne",gemmes:50,coffres:1,objets:["carte-postale-de-la-fete"],uneFois:!0}],oa=["regle-des-gardiens.gravee"],ua=[{id:"carnet-ouvert",lieu:H,etats:[{id:"grand-jour",si:ui},{id:"preparatifs",si:j("demandee","preparatifs")},{id:"pret",si:{tous:[{fait:"guet.fait"},j("a-venir","pas-encore")]}},{id:"range"}],gestes:"toucher pour préparer la fête, ou pour revoir les cases"},{id:"cartons-d-invitation",lieu:H,etats:[{id:"envoyes",si:{fait:"fete.cartons",min:3}},{id:"a-ecrire",si:j("preparatifs")},{id:"absents"}],emplacements:"trois cartons, chacun avec son trou",gestes:"toucher pour écrire le mot"},{id:"carte-affichee",lieu:H,etats:[{id:"affichee",si:{fait:"fete.faite"}},{id:"absente"}],gestes:"toucher pour la revoir"},{id:"lumieres-au-choix",lieu:le,etats:[{id:"choisies",si:M(A("lanterne.lumiere.1","aucune"))},{id:"au-choix",si:{tous:[j("preparatifs"),{fait:"fete.cartons",min:3}]}},{id:"absentes"}],gestes:"toucher pour choisir"},{id:"chargement",lieu:le,etats:[{id:"parti",si:j("sommet","allumee","faite")},{id:"charge",si:{fait:"fete.caisses",min:3}},{id:"a-charger",si:{tous:[j("preparatifs"),{fait:"fete.cartons",min:3}]}},{id:"absent"}],emplacements:"la charrette (avec le pont), ou les castors et leurs brancards",gestes:"glisser une caisse, puis toucher pour partir"},...yt.map((e,t)=>({id:ln(e),lieu:W,etats:[{id:"passe",si:{fait:"montee.carrefour",min:t+1}},{id:"a-lire"}],emplacements:"trois planches, une par chemin",gestes:"toucher la planche du bon chemin",ecriture:"imprimerie",cases:e.planches.map(([r,n])=>({id:r,etiquette:n}))})),{id:"tete-du-cortege",lieu:W,etats:[{id:"choisie",si:M(A("montee.devant","aucun"))},{id:"a-choisir"}],gestes:"toucher pour choisir qui marche devant, puis pour demander une aide"},{id:"places-a-decorer",lieu:S,etats:[{id:"decorees",si:{fait:"fete.decorations",min:1}},{id:"vides"}],emplacements:"autour du plateau et sur l’estrade, où l’enfant veut",gestes:"glisser une décoration"},{id:"grande-table",lieu:S,etats:[{id:"dressee",si:{joue:"dresser-la-table"}},{id:"nue"}],gestes:"glisser les plats, puis toucher quand c’est prêt"},{id:"regle-gravee",lieu:S,etats:[{id:"gravee"}],gestes:"toucher pour la lire de près"},{id:"cadran-du-soir",lieu:S,etats:[{id:"horloge",si:Be},{id:"montre-d-anatole"}],gestes:"lire l’heure, puis répondre"},{id:"ciel-du-soir",lieu:S,etats:[{id:"etoile",si:{joue:"la-premiere-etoile"}},{id:"vide"}],gestes:"toucher la première étoile"},{id:"grande-lanterne",lieu:S,etats:[{id:"allumee",si:j("allumee","faite")},{id:"lumiere-posee",si:{joue:"poser-la-lumiere"}},{id:"eteinte"}],gestes:"glisser la lumière, puis garder le doigt appuyé"},{id:"invites",lieu:S,etats:[{id:"en-fete",si:j("allumee")},{id:"arrives",si:j("sommet")},{id:"repartis"}],gestes:"toucher un invité pour l’entendre ; toucher Margot pour la carte postale"}],or={fait:"guet.fait",depuisNuits:1},li=M({fait:"mystere.resolu"}),la={un:[li,A("horloge.etat","arretee")]},ur=[Ee("preparatifs"),{evenement:"fete.preparee",public:!0}],lr={fait:"fete.cartons",min:3},Ne={tous:[j("preparatifs"),{joue:"sur-la-place"}]},cr={lentille:"La lentille blanche",miroir:"Le miroir rose",lucioles:"Les lucioles vertes"},ci=e=>A("lanterne.lumiere.1",e),mi={un:tt.map(e=>({tous:[M(ci(e)),...he[e]?[he[e]]:[]]}))},Bt={tous:[{joue:"choisir-la-lumiere"},{un:[M(mi),{joue:"une-autre-lumiere"}]}]},mr={vaisselle:"Vaisselle",musique:"Musique",decorations:"Décorations"},_t={fait:"fete.caisses",min:3},kt={margot:"Margot",gisele:"Gisèle",mascotte:"Plume"},dt=e=>A("montee.devant",e),pi=[{id:"la-fete-approche",tranche:b,lieu:H,fois:"une",auto:!0,quand:{moment:["matin"]},si:{tous:[or,j("a-venir")]},pas:[E("sur le comptoir, le carnet de la fête est ouvert"),f("FE1","barnabe","La fête, on la prépare quand tu veux. Hmpf. Touche le carnet.",p("joie",1,"bougon qui cache sa hâte"),{consigne:!0})]},{id:"preparer-la-fete",tranche:b,lieu:H,fois:"repetable",ancre:"carnet-ouvert",quand:{moment:["matin"]},si:{tous:[or,j("a-venir","pas-encore")]},pas:[{t:"choix",options:[{id:"preparer",bouton:"Préparer la fête",effets:[{si:{tous:[j("a-venir"),la]},alors:[Ee("demandee")],sinon:ur}]},{id:"plus-tard",bouton:"Pas encore"}]}]},{id:"ce-qui-reste",tranche:b,lieu:H,fois:"une",auto:!0,si:j("demandee"),pas:[f("FE2","barnabe","Hmpf. On ne sait pas encore tout sur les lettres violettes.",p("curiosite",1,"bougon"),{si:li}),f("FE3","barnabe","Et l’horloge de la gare est toujours arrêtée.",p("inquietude",1,"bougon"),{si:A("horloge.etat","arretee")}),f("FE4","barnabe","On y va quand même ? Choisis ce que tu veux.",p("curiosite",1),{consigne:!0})]},{id:"on-y-va-quand-meme",tranche:b,lieu:H,fois:"une",ancre:"carnet-ouvert",si:{tous:[j("demandee"),{joue:"ce-qui-reste"}]},pas:[{t:"choix",options:[{id:"on-y-va",bouton:"On y va quand même !",effets:ur},{id:"pas-encore",bouton:"Pas encore",effets:[Ee("pas-encore")]}]},f("FE5","barnabe","D’accord. La fête t’attendra. Touche le carnet quand tu veux.",p("tendresse",1,"bougon"),{si:j("pas-encore"),consigne:!0})]},{id:"le-grand-jour",tranche:b,lieu:H,fois:"une",auto:!0,si:j("preparatifs"),pas:[E("Barnabé tourne les pages du carnet : une lumière, un gâteau, de la musique, des invités"),f("FE6","barnabe","Hmpf. C’est le grand jour. Le carnet est presque plein !",p("joie",2,"bougon, ému")),f("FE7","barnabe","Trois choses à faire : les invitations, le chargement, et la montée.",p("determination",2)),f("FE8","barnabe","D’abord, les invitations. Il manque un mot sur chaque carton.",p("determination",1),{consigne:!0})]},{id:"revoir-le-carnet",tranche:b,lieu:H,fois:"repetable",ancre:"carnet-ouvert",si:j("preparatifs","montee"),pas:[E("le carnet de la fête, une case après l’autre : ce qu’on a, et d’où cela vient")]},...Object.keys(pe).map(e=>({id:`carton.${e}`,tranche:b,lieu:H,fois:"une",ancre:"cartons-d-invitation",si:{tous:[j("preparatifs"),{joue:"le-grand-jour"}]},pas:[{t:"defi",defi:`carton.${e}`},{t:"geste",geste:"toucher",sur:"cartons-d-invitation",issues:[{id:"fini",montre:"le carton est complet ; il rejoint la pile de Margot",effets:[{ajouter:"fete.cartons",de:1}]}]}]})),{id:"les-cartons-s-envolent",tranche:b,lieu:H,fois:"une",auto:!0,si:{tous:[j("preparatifs"),lr]},pas:[E("Margot et l’hirondelle prennent les cartons et filent par la fenêtre"),f("FE9","margot","Une invitation pour tout le monde ! Tout le monde, tout le monde !",p("enthousiasme",3)),f("FE10","barnabe","Il reste le chargement, et la montée. On va sur la place !",p("determination",2),{consigne:!0}),{t:"effets",effets:[{evenement:"fete.invitations-parties",public:!0}]}]},{id:"sur-la-place",tranche:b,lieu:le,fois:"une",auto:!0,si:{tous:[j("preparatifs"),lr]},pas:[E("sur la place, le gâteau de Rosalie, les instruments, les décorations ; à côté, la charrette",M(pt)),E("sur la place, le gâteau de Rosalie, les instruments, les décorations ; les castors arrivent avec leurs brancards",pt),f("FE11","capitaine","Voilà la lentille du vieux phare. Tu l’as trouvée, je l’ai bien frottée.",p("fierte",1,"lent"),{si:ir}),f("FE12","capitaine","J’ai gardé la lentille du vieux phare. Aujourd’hui, je te la donne.",p("tendresse",2,"lent"),{si:M(ir)}),E("à côté de la lentille, le miroir rose du professeur",ti),E("la flûte de Pépin a fait venir des lucioles : elles brillent dans un bocal",{fait:"pepin.rencontre"}),E("Gisèle a enfilé les éclats des miroirs sur un long fil : une guirlande",on),f("FE13","plume","Une lumière pour la Lanterne ! Choisis ce que tu veux. Et on charge les caisses.",p("joie",2),{consigne:!0})]},{id:"choisir-la-lumiere",tranche:b,lieu:le,fois:"une",ancre:"lumieres-au-choix",si:Ne,pas:[{t:"choix",options:tt.map(e=>({id:e,bouton:cr[e],...he[e]?{si:he[e]}:{},effets:[{mettre:"lanterne.lumiere.1",a:e}]}))}]},{id:"une-autre-lumiere",tranche:b,lieu:le,fois:"une",ancre:"lumieres-au-choix",si:{tous:[Ne,{joue:"choisir-la-lumiere"},mi]},pas:[f("FE14","plume","On peut mélanger deux lumières. Tu en veux une autre ?",p("curiosite",2),{consigne:!0}),{t:"choix",options:[...tt.map(e=>({id:e,bouton:cr[e],si:{tous:[M(ci(e)),...he[e]?[he[e]]:[]]},effets:[{mettre:"lanterne.lumiere.2",a:e}]})),{id:"une-seule",bouton:"Une seule, c’est bien"}]}]},...Object.keys(mr).map(e=>({id:`charger.${e}`,tranche:b,lieu:le,fois:"une",ancre:"chargement",si:Ne,pas:[{t:"geste",geste:"glisser",sur:"chargement",issues:[{id:"chargee",montre:`la caisse « ${mr[e]} » est bien calée`,effets:[{ajouter:"fete.caisses",de:1}]}]}]})),{id:"il-reste-la-lumiere",tranche:b,lieu:le,fois:"une",auto:!0,si:{tous:[Ne,_t,M(Bt)]},pas:[f("FE15","plume","Tout est chargé ! Il reste à choisir la lumière.",p("joie",1),{consigne:!0})]},{id:"il-reste-les-caisses",tranche:b,lieu:le,fois:"une",auto:!0,si:{tous:[Ne,Bt,M(_t)]},pas:[f("FE16","plume","Belle lumière ! Il reste des caisses à charger.",p("joie",1),{consigne:!0})]},{id:"tout-est-charge",tranche:b,lieu:le,fois:"une",auto:!0,si:{tous:[Ne,_t,Bt]},pas:[E("Augustin et Firmin prennent la charrette à deux, et toute leur famille pousse",A("riviere.voie","partagee")),f("FE17","barnabe","Marcher ? Avec mon plâtre ? Poussez-vous, je monte dans la charrette !",p("joie",2,"bougon"),{si:M(pt)}),f("FE18","barnabe","Une chaise portée par des castors ? Hmpf. On dirait un roi.",p("fierte",2,"bougon, flatté"),{si:pt}),f("FE19","barnabe","Il ne reste que la montée. Dis-moi quand on part !",p("determination",2),{consigne:!0}),{t:"effets",effets:[Ee("montee")]}]},{id:"partir-au-sommet",tranche:b,lieu:le,fois:"repetable",ancre:"chargement",si:j("montee"),pas:[{t:"choix",options:[{id:"partir",bouton:"Partir pour le sommet",effets:[{si:{moment:["matin"]},alors:[{attendre:"apres-midi"}]},{aller:W}]},{id:"pas-encore",bouton:"Pas encore"}]}]},{id:"au-pied-du-sentier",tranche:b,lieu:W,fois:"une",auto:!0,si:j("montee"),pas:[E("le sentier du sommet se perd dans le brouillard ; le vent a tourné les panneaux"),E("sur une pierre, une enveloppe violette : le chemin des gardiens"),f("FE20","plume","Encore une lettre violette ! Elle dit le chemin.",p("surprise",2),{si:M(Pe)}),f("FE21","plume","Une lettre violette ! Moi, je sais de qui… Chut !",p("malice",2,"tout bas"),{si:Pe}),f("FE22","plume","Qui marche devant avec nous ? Choisis qui tu veux.",p("curiosite",1),{consigne:!0}),{t:"effets",effets:[{donner:"chemin-des-gardiens"}]}]},{id:"qui-marche-devant",tranche:b,lieu:W,fois:"une",ancre:"tete-du-cortege",si:{tous:[j("montee"),{joue:"au-pied-du-sentier"}]},pas:[{t:"choix",options:Object.keys(kt).map(e=>({id:e,bouton:kt[e],effets:[{mettre:"montee.devant",a:e}]}))},f("FE23","margot","Moi devant ! Je vole, je regarde, et je te raconte tout !",p("enthousiasme",3),{si:dt("margot")}),f("FE24","gisele","Suis-moi. Cette montagne, je la connais par cœur.",p("fierte",2),{si:dt("gisele")}),f("FE25","plume","Je passe devant ! J’ouvre l’œil.",p("determination",2),{si:dt("mascotte")}),f("FE26","plume","Lis la lettre, puis le panneau. Quel chemin faut-il prendre ?",p("curiosite",1),{consigne:!0})]},...yt.flatMap((e,t)=>{const r={tous:[{joue:"qui-marche-devant"},A("montee.carrefour",t)]};return[{id:`carrefour.${e.id}`,tranche:b,lieu:W,fois:"une",ancre:ln(e),si:r,pas:[{t:"defi",defi:`carrefour.${e.id}`},{t:"geste",geste:"toucher",sur:ln(e),defi:`carrefour.${e.id}`,issues:e.planches.map(([n])=>n===e.bon?{id:n,montre:e.suite,effets:[{ajouter:"montee.carrefour",de:1}]}:{id:n,aide:!0,montre:"le brouillard cache tout ; le cortège revient au panneau",dit:{qui:"plume",texte:`Hum, je ne crois pas. On relit : on est ${e.ou}.`,emotion:p("curiosite",1)}})}]},{id:`demander-de-l-aide.${e.id}`,tranche:b,lieu:W,fois:"repetable",ancre:"tete-du-cortege",si:r,pas:Object.keys(kt).map(n=>f(`FE27.${e.id}.${n}`,n==="mascotte"?"plume":n,...e.aides[n],{si:dt(n)}))}]}),{id:"chevrette-sur-le-panneau",tranche:b,lieu:W,fois:"une",auto:!0,si:{tous:[A("montee.carrefour",1),Cn]},pas:[E("ding, ding : au deuxième carrefour, Chevrette est perchée sur le panneau"),f("FE28","gisele","Chevrette ! Descends de là, coquine ! Tu viens à la fête avec nous.",p("joie",3,"soulagée, faussement fâchée")),{t:"effets",effets:[{evenement:"chevrette.retrouvee",public:!0}]}]},{id:"au-dessus-des-nuages",tranche:b,lieu:W,fois:"une",auto:!0,si:{tous:[j("montee"),{fait:"montee.carrefour",min:3}]},pas:[E("le cortège sort du brouillard, au-dessus des nuages"),{t:"effets",effets:[{aller:S},Ee("sommet")]}]},{id:"au-sommet",tranche:b,lieu:S,fois:"une",auto:!0,si:j("sommet"),pas:[E("un grand plateau, la Grande Lanterne et son cristal fendu ; toute l’île en dessous"),E("les invités arrivent, par petits groupes"),E("Chevrette trotte à côté de Gisèle, sa clochette au cou",ni),f("FE29","barnabe","Hmpf. Trente ans que je n’étais pas monté. C’est… beau.",p("tendresse",3,"ému, bougon")),f("FE30","plume","On décore comme tu veux ! Et on dresse la grande table.",p("enthousiasme",2),{consigne:!0})]},{id:"decorer",tranche:b,lieu:S,fois:"repetable",ancre:"places-a-decorer",si:{tous:[j("sommet"),{joue:"au-sommet"},M({joue:"tout-est-pret"}),{fait:"fete.decorations",max:5}]},pas:[{t:"geste",geste:"glisser",sur:"places-a-decorer",issues:[{id:"posee",montre:"la décoration tient, là où l’enfant l’a mise",effets:[{ajouter:"fete.decorations",de:1}]}]}]},{id:"dresser-la-table",tranche:b,lieu:S,fois:"une",ancre:"grande-table",si:{tous:[j("sommet"),{joue:"au-sommet"}]},pas:[{t:"geste",geste:"glisser",sur:"grande-table",issues:[{id:"dressee",montre:"le gâteau au milieu, les assiettes autour"}]},E("à côté du gâteau, la tarte violette de Rosalie",{fait:"rosalie.tarte-offerte"}),f("FE31","rosalie","Quelle belle table ! Tu peux encore décorer. Sinon, dis que c’est prêt.",p("joie",2),{consigne:!0})]},{id:"tout-est-pret",tranche:b,lieu:S,fois:"repetable",ancre:"grande-table",si:{tous:[j("sommet"),{joue:"dresser-la-table"},M({evenement:"fete.prete"})]},pas:[{t:"choix",options:[{id:"pret",bouton:"C’est prêt !",effets:[{si:M({moment:["soir"]}),alors:[{attendre:"soir"}]},{evenement:"fete.prete",public:!0}]},{id:"encore",bouton:"Je décore encore"}]}]},{id:"le-secret-de-mamie",tranche:b,lieu:S,fois:"une",auto:!0,si:{evenement:"fete.prete"},pas:[E("le soir tombe ; Mamie Bérénice s’avance devant tout le monde"),f("FE32","mamie-berenice","Mes amis, les lettres violettes, c’était moi.",p("tendresse",2,"un peu intimidée")),f("FE33","mamie-berenice","Toi, tu le savais.",p("malice",2,"un clin d’œil à Plume"),{si:Pe}),f("FE34","plume","C’était toi, Mamie Bérénice ? Oh, quelle surprise !",p("surprise",3),{si:M(Pe)}),f("FE35","barnabe","Hmpf. Je le savais.",p("fierte",2,"bougon, très content"),{si:{fait:"secret.barnabe"}}),f("FE36","barnabe","Hein ? Dans MA poste ? Hmpf. Bien joué, Bérénice.",p("surprise",2,"bougon, puis il rit"),{si:M({fait:"secret.barnabe"})}),f("FE37","mamie-berenice","Je suis la gardienne de la Lanterne. Mais mes yeux sont trop vieux pour voir l’étoile.",p("tristesse",1,"douce")),f("FE38","mamie-berenice","Lis la règle des gardiens. Elle est gravée au pied de la Lanterne.",p("tendresse",1),{consigne:!0})]},{id:"la-regle-des-gardiens",tranche:b,lieu:S,fois:"une",ancre:"regle-gravee",si:{joue:"le-secret-de-mamie"},pas:[{t:"defi",defi:"regle-gravee"},{t:"geste",geste:"toucher",sur:"regle-gravee",issues:[{id:"lue",montre:"les lettres gravées brillent un peu sous la mousse",effets:[{apprendre:"regle-des-gardiens.gravee"}]}]},f("FE39","mamie-berenice","Tu sais lire et tu as bon cœur. La Lanterne est à toi, petit facteur.",p("tendresse",3,"solennelle")),E("Mamie Bérénice met dans les ailes de Plume la clochette et la flamme des gardiens"),{t:"effets",effets:[{donner:"clochette-des-gardiens"},{evenement:"lanterne.confiee",public:!0}]}]},{id:"le-ciel-s-assombrit",tranche:b,lieu:S,fois:"une",auto:!0,si:{joue:"la-regle-des-gardiens"},pas:[E("en bas, la grande horloge de la gare brille : on lit l’heure d’ici",Be),f("FE40","anatole","L’horloge de la gare retarde. Je te prête ma montre.",p("malice",1),{si:nt}),f("FE41","anatole","L’horloge de la gare dort encore. Je te prête ma montre.",p("joie",1,"il bâille"),{si}),f("FE42","plume","Le mot du professeur ! Il dit quand l’étoile se lève.",p("joie",1,"elle s’en souvient"),{si:{fait:"fete.heure"}}),f("FE43","anatole","J’ai écrit quand l’étoile se lève. Tiens, voilà mon mot.",p("fierte",1),{si:M({fait:"fete.heure"})}),f("FE44","anatole","Lis mon mot, puis lis l’heure. Est-ce le moment ?",p("curiosite",2),{consigne:!0})]},...[["trop-tot","pas-encore",{joue:"le-ciel-s-assombrit"},"on attend encore un peu ; le ciel devient bleu nuit, les aiguilles avancent"],["pile","c-est-l-heure",{joue:"est-ce-l-heure.trop-tot"},"c’est l’heure ! tout le monde lève la tête"]].map(([e,t,r,n])=>({id:`est-ce-l-heure.${e}`,tranche:b,lieu:S,fois:"une",ancre:"cadran-du-soir",quand:{moment:["soir"]},si:r,pas:[{t:"defi",defi:`heure-de-l-etoile.${e}`},{t:"geste",geste:"toucher",sur:"cadran-du-soir",defi:`heure-de-l-etoile.${e}`,issues:["c-est-l-heure","pas-encore"].map(i=>i===t?{id:i,montre:n}:{id:i,aide:!0,dit:{qui:"anatole",texte:"Relis mon mot. Puis regarde bien où est la grande aiguille.",emotion:p("curiosite",1)}})},...e==="pile"?[E("en bas, la grande horloge sonne : pile à l’heure !",Be),f("FE45","anatole","Regarde bien le ciel. La première étoile, c’est toi qui la trouves.",p("enthousiasme",2,"chuchoté"),{consigne:!0})]:[f("FE46","anatole","Oui, encore un peu de patience. Et maintenant ?",p("joie",1),{consigne:!0})]]})),{id:"la-premiere-etoile",tranche:b,lieu:S,fois:"une",ancre:"ciel-du-soir",quand:{moment:["soir"]},si:{joue:"est-ce-l-heure.pile"},pas:[{t:"geste",geste:"toucher",sur:"ciel-du-soir",issues:[{id:"trouvee",montre:"une toute petite lumière, juste au-dessus de la Lanterne : la première étoile",effets:[{evenement:"etoile.trouvee",public:!0}]},{id:"ailleurs",aide:!0,dit:{qui:"anatole",texte:"Pas là… Cherche un petit point qui brille.",emotion:p("curiosite",1,"chuchoté")}}]},f("FE47","plume","Elle est là ! Vite, on pose la lumière dans la Lanterne !",p("enthousiasme",3),{consigne:!0})]},{id:"poser-la-lumiere",tranche:b,lieu:S,fois:"une",ancre:"grande-lanterne",si:{joue:"la-premiere-etoile"},pas:[{t:"geste",geste:"glisser",sur:"grande-lanterne",issues:[{id:"posee",montre:"la lumière prend la place du cristal fendu ; la flamme des gardiens tremble au milieu"}]},f("FE48","mamie-berenice","Garde ton doigt dessus, tout doucement. La lumière va monter.",p("tendresse",2,"à mi-voix"),{consigne:!0})]},{id:"rallumer-la-lanterne",tranche:b,lieu:S,fois:"une",ancre:"grande-lanterne",si:{joue:"poser-la-lumiere"},pas:[{t:"geste",geste:"maintenir",sur:"grande-lanterne",issues:[{id:"allumee",montre:"la lumière monte, monte… et la Grande Lanterne éclaire toute l’île",effets:[Ee("allumee"),{evenement:"lanterne.rallumee",public:!0}]}]}]},{id:"la-lanterne-brille",tranche:b,lieu:S,fois:"une",auto:!0,si:j("allumee"),pas:[E("en bas, les fenêtres de l’île s’allument une à une"),E("ding… l’horloge sonne seulement maintenant : tout le monde compte, tout le monde rit",nt),E("autour de la Lanterne, la guirlande d’éclats scintille",on),E("Pépin monte sur l’estrade avec sa flûte, à côté de Rosalie",Lt),E("au loin, dans les arbres, une flûte joue",{tous:[{fait:"pepin.rencontre"},M(Lt)]}),E("musique, gâteau, danse : la fête commence"),f("FE49","plume","Touche nos amis : ils ont tous quelque chose à te dire !",p("joie",3),{consigne:!0}),f("FE50","margot","Et quand tu veux, touche-moi : je fais la photo !",p("enthousiasme",2),{consigne:!0})]},...oi.map(e=>({id:`parce-que.${e.id}`,tranche:b,lieu:S,fois:"repetable",scene:!0,ancre:"invites",si:{tous:[j("allumee"),e.si]},pas:[f(`PQ.${e.id}`,e.qui,e.texte,e.emotion,{parceQue:!0})]})),{id:"la-carte-postale",tranche:b,lieu:S,fois:"une",ancre:"invites",si:{tous:[j("allumee"),{joue:"la-lanterne-brille"}]},pas:[f("FE51","margot","Plus personne ne bouge ! Choisis le cadre que tu veux.",p("enthousiasme",2),{consigne:!0}),{t:"choix",options:[["bois","Le cadre en bois"],["fleurs","Le cadre à fleurs"],["etoiles","Le cadre à étoiles"]].map(([e,t])=>({id:e,bouton:t,effets:[{mettre:"fete.cadre",a:e},Ee("faite"),{mettre:"fete.faite",a:!0},{donner:"carte-postale-de-la-fete"},{recompense:"fete-de-la-lanterne"},{evenement:"fete.faite",public:!0}]}))},E("clic ! l’image de la fête se fige dans son cadre ; un grand coffre s’ouvre"),f("FE52","plume","On a rallumé la Grande Lanterne. Toi et moi !",p("joie",3,"émue")),{t:"effets",effets:[{aller:H},{dormir:!0}]}]},{id:"le-lendemain-de-la-fete",tranche:b,lieu:H,fois:"une",auto:!0,si:j("faite"),pas:[E("la carte postale de la fête est affichée au mur de la poste"),f("FE53","barnabe","La plus belle carte de ma poste. Hmpf. J’ai une poussière dans l’œil.",p("tendresse",3,"ému, bougon")),f("FE54","barnabe","L’île est à toi, petit facteur. Va où tu veux !",p("joie",2),{consigne:!0})]}],pr=e=>({P1:{texte:e},P3:{texte:e},P5:{texte:e}}),ca="Au gros rocher, prends le chemin des sapins. Puis passe le pont de pierre. Puis monte vers la cloche.",ma=[...Object.keys(pe).map(e=>{const{avant:t,apres:r,attendu:n}=pe[e];return{id:`carton.${e}`,tranche:b,but:`écrire le mot qui manque sur le carton : « ${t} … ${r} »`,attendu:{...n,parmi:[...n.parmi]},consigne:"dite",reponse:"ecrite",versions:{}}}),...yt.map(e=>({id:`carrefour.${e.id}`,tranche:b,but:`lire dans la lettre violette le chemin à prendre ${e.ou}, puis toucher la planche qui le porte`,attendu:{type:"un",parmi:e.planches.map(([t])=>t),bon:e.bon},consigne:"attachee",reponse:"etiquette-imprimerie",mots:e.planches.map(([,t])=>t),constantes:yt.map(t=>t.bon),erreurs:["deux mots qui se ressemblent (une lettre change)","la phrase d’un autre carrefour"],versions:pr(ca)})),{id:"regle-gravee",tranche:b,but:"lire la règle des gardiens, gravée au pied de la Lanterne (sans piège : lue avec Plume)",attendu:{type:"accompagne"},consigne:"gravee",reponse:"aucune",constantes:["étoile"],versions:pr("Allume-moi à la première étoile.")},...[["trop-tot","pas-encore","8 heures"],["pile","c-est-l-heure","8 heures et demie"]].map(([e,t,r])=>({id:`heure-de-l-etoile.${e}`,tranche:b,but:`lire l’heure écrite, lire le cadran (il montre ${r}), et dire si c’est le moment`,attendu:{type:"un",parmi:["c-est-l-heure","pas-encore"],bon:t},consigne:"imprimerie",reponse:"geste",mots:["heures","demie"],constantes:["8 heures et demie"],erreurs:["8 heures et 8 heures et demie confondues : la grande aiguille n’est pas regardée"],versions:{P1:{texte:"La première étoile se lève à 8 heures et demie."},P3:{texte:"Le soir de la fête, la première étoile se lève à 8 heures et demie. Anatole."},P5:{texte:"Le soir de la fête, la première étoile se lève à 8 heures et demie. Anatole."}}}))];function di(e){let t=2166136261;for(let r=0;r<e.length;r++)t^=e.charCodeAt(r),t=Math.imul(t,16777619);return t>>>0}const pa=e=>di(e).toString(36)+e.length.toString(36);function da(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let r=t;return r=Math.imul(r^r>>>15,r|1),r^=r+Math.imul(r^r>>>7,r|61),((r^r>>>14)>>>0)/4294967296}}function fi(e,t,r){const n=da((t^di(r))>>>0),i=[...e];for(let s=i.length-1;s>0;s--){const a=Math.floor(n()*(s+1));[i[s],i[a]]=[i[a],i[s]]}return i}const dr=new WeakMap,Z=e=>new Map(e.map(t=>[t.id,t]));function R(e){let t=dr.get(e);return t||(t={faits:Z(e.faits),vues:Z(e.vues),lieux:Z(e.lieux),elements:Z(e.elements),personnages:Z(e.personnages),objets:Z(e.objets),capacites:Z(e.capacites),recompenses:Z(e.recompenses),moments:Z(e.moments),defis:Z(e.defis),reperes:Z(e.temps.reperes)},dr.set(e,t)),t}function rt(e){const t=e.enCours;return{...e,faits:{...e.faits},depuis:{...e.depuis},sait:[...e.sait],sacoche:[...e.sacoche],mains:[...e.mains],joues:{...e.joues},journal:[...e.journal],textes:{...e.textes},enCours:t&&{...t,entree:{...t.entree,evenements:[...t.entree.evenements],change:[...t.entree.change]},...t.auto?{auto:{avant:t.auto.avant,sansEffet:[...t.auto.sansEffet]}}:{}}}}const fa=(e,t)=>e.length===t.length&&[...e].sort().join(`
`)===[...t].sort().join(`
`);function vi(e,t){const r=R(e),n=structuredClone(t),i=[],s=()=>{if(!n.enCours)return;const{entree:a}=n.enCours;(a.evenements.length||a.change.length)&&n.journal.push({...a,n:n.journal.length+1}),n.enCours=null};r.lieux.has(n.lieu)||(i.push(`lieu inconnu : ${n.lieu}`),n.lieu=e.depart.lieu,s()),e.temps.moments.includes(n.moment)||(i.push(`moment de la journée inconnu : ${n.moment}`),n.moment=e.temps.moments[0]),n.avec!==null&&!r.personnages.has(n.avec)&&(i.push(`personnage inconnu : ${n.avec}`),n.avec=null);for(const a of["sacoche","mains"]){const o=n[a].filter(u=>r.objets.has(u));o.length!==n[a].length&&i.push(`objet inconnu retiré : ${n[a].filter(u=>!r.objets.has(u)).join(", ")}`),n[a]=o}for(const a of e.faits)a.id in n.faits||(n.faits[a.id]=a.depart);for(const a of e.melanges)n.melanges[a.id]&&fa(n.melanges[a.id],a.elements)||(n.melanges[a.id]&&i.push(`mélange retiré : ${a.id}`),n.melanges[a.id]=fi(a.elements,n.graine,a.id));return n.enCours&&(r.moments.get(n.enCours.moment)?.pas.length??0)<=n.enCours.pas&&(i.push(`action commencée inconnue : ${n.enCours.moment}`),s()),{etat:n,corrections:i}}function jt(e,t,r){if(r in t.faits)return t.faits[r];const n=R(e).faits.get(r);if(!n)throw new Error(`Fait inconnu : ${r}`);return n.depart}function va(e,t,r,n,i=[]){const s=R(e).vues.get(n);if(!s)throw new Error(`Vue inconnue : ${n}`);if(i.includes(n))throw new Error(`Vues en boucle : ${[...i,n].join(" → ")}`);const a=[...i,n];for(const o of s.regles)if(D(e,t,r,o.si,a))return o.vaut;return s.defaut}function gi(e,t,r,n){const i=R(e).capacites.get(n);if(!i)throw new Error(`Capacité inconnue : ${n}`);return i.donnePar.some(s=>"toujours"in s?!0:"compagnon"in s?s.compagnon===r.compagnon:"porte"in s?r.portes.includes(s.porte):"outil"in s?r.outils.includes(s.outil)||t.sacoche.includes(s.outil):t.avec===s.avec)}function hi(e,t,r){const n=e.portage.avec;return n&&gi(e,t,r,n.capacite)?n.max:e.portage.max}function ga(e,t,r,n){let i=0;for(const s of e.journal)if(!(n&&s.jour!==e.jour))for(const a of s.evenements)a.id===t&&(r&&!Object.entries(r).every(([o,u])=>a.avec?.[o]===u)||i++);return i}function ha(e,t,r,n,i){const s=R(e).faits.get(r);if(!s)throw new Error(`Fait inconnu : ${r}`);let a=s.depart,o=e.depart.jour;for(const u of t.journal)for(const l of u.change)if(!(!("fait"in l)||l.fait!==r)){if(a===n&&u.jour-o>=i)return!0;a=l.a,o=u.jour}return a===n&&t.jour-o>=i}const Jt=(e,t)=>t.parmi?t.parmi.includes(e):e===(t.vaut===void 0?!0:t.vaut);function D(e,t,r,n,i=[]){if("tous"in n)return n.tous.every(s=>D(e,t,r,s,i));if("un"in n)return n.un.some(s=>D(e,t,r,s,i));if("non"in n)return!D(e,t,r,n.non,i);if("fait"in n){const s=jt(e,t,n.fait);if(n.min!==void 0||n.max!==void 0){if(typeof s!="number"||n.min!==void 0&&s<n.min||n.max!==void 0&&s>n.max||(n.vaut!==void 0||n.parmi)&&!Jt(s,n))return!1}else if(!Jt(s,n))return!1;return n.depuisNuits!==void 0?t.jour-(t.depuis[n.fait]??e.depart.jour)>=n.depuisNuits:!0}if("aDure"in n)return ha(e,t,n.aDure,n.vaut,n.nuits);if("egaux"in n)return jt(e,t,n.egaux[0])===jt(e,t,n.egaux[1]);if("vue"in n)return Jt(va(e,t,r,n.vue,i),n);if("evenement"in n){const s=ga(t,n.evenement,n.avec,n.aujourdhui);return n.egal!==void 0?s===n.egal:n.max!==void 0&&s>n.max?!1:s>=(n.min??(n.max!==void 0?0:1))}return"joue"in n?(t.joues[n.joue]??0)>0:"sait"in n?t.sait.includes(n.sait):"possede"in n?t.sacoche.includes(n.possede):"porte"in n?t.mains.includes(n.porte):"mainsLibres"in n?t.mains.length<hi(e,t,r):"capacite"in n?gi(e,t,r,n.capacite):"avec"in n?t.avec===n.avec:"present"in n?R(e).personnages.get(n.present)?.ou?.[t.moment]===t.lieu:"lieu"in n?t.lieu===n.lieu:"moment"in n?n.moment.includes(t.moment):"repere"in n?R(e).reperes.get(n.repere)?.moment===t.moment:"jour"in n?n.jour.includes(ba(e,t.jour)):"arrivage"in n?qi(e,t,r).length>0:t.jour>=n.jourMin}const bi="arrivage";function qi(e,t,r,n){const i=e.arrivages??[];if(!i.length)return[];const s=new Set,a=m=>{for(const d of m?.evenements??[])d.id===bi&&d.avec?.quoi&&s.add(d.avec.quoi)};t.journal.forEach(a),a(t.enCours?.entree),a(n);const o=new Map(i.map(m=>[m.id,m])),l=(r.arrivages?[...new Set(r.arrivages)].flatMap(m=>o.get(m)??[]):i).filter(m=>!s.has(m.id)&&(!m.si||D(e,t,r,m.si)));return[...l.filter(m=>m.si),...l.filter(m=>!m.si)]}const ba=(e,t)=>e.temps.jours[(t-1)%e.temps.jours.length],Xe=["P1","P3","P5"],cn=(e,t)=>t!==void 0&&e?.parObjet?e.parObjet[t]:e?.texte,Nn=e=>Xe.some(t=>e.versions[t]?.parObjet),it=(e,t)=>t!==void 0&&Nn(e)?`${e.id}/${t}`:e.id;function qa(e,t,r){const n=Nn(e)?r:void 0,i=Xe.indexOf(t);return[...Xe.slice(0,i+1).reverse(),...Xe.slice(i+1)].find(a=>cn(e.versions[a],n)!==void 0)??null}const xi=e=>`${e}#texte`;function ji(e,t,r,n,i){const s=R(e).defis.get(r);if(!s)throw new Error(`Défi inconnu : ${r}`);const a=Nn(s)?i:void 0,o=t.textes[it(s,i)],u=t.textes[xi(it(s,i))];if(u!==void 0)return{version:o&&Xe.includes(o)?o:n,texte:u};const l=o&&cn(s.versions[o],a)!==void 0?o:qa(s,n,i),m=l?cn(s.versions[l],a):void 0;return l&&m!==void 0?{version:l,texte:m}:null}function fr(e,t,r,n,i){const s=R(e).defis.get(r);if(!s)return;const a=ji(e,t,r,n,i);a&&(t.textes[it(s,i)]=a.version)}function xa(e,t,r,n){const i=R(e).defis.get(r);if(!i)return;const s=ji(e,t,r,n);s&&(t.textes[it(i)]=s.version,t.textes[xi(it(i))]=s.texte)}const It=e=>e?.attendu.type==="ecrire-mot-dicte",ja=(e,t)=>e.defis.filter(r=>It(r)&&t.textes[r.id]!==void 0).map(r=>t.textes[r.id]);function Rt(e,t,r,n){const i=R(e).defis.get(n);if(!It(i))return null;const s=t.textes[i.id];if(s!==void 0)return s;if(i.attendu.type==="ecrire-mot-dicte"&&i.attendu.impose)return i.attendu.parmi?.[0]??null;const a=i.attendu.type==="ecrire-mot-dicte"?i.attendu.parmi:void 0,o=(r.dictables??[]).filter(l=>!a||a.includes(l)),u=ja(e,t);return o.find(l=>!u.includes(l))??o[0]??(i.attendu.type==="ecrire-mot-dicte"?i.attendu.secours:void 0)??null}function Va(e,t,r){return It(R(e).defis.get(r))?t.textes[r]??null:null}function Ea(e,t,r,n){const i=Rt(e,t,r,n);i!==null&&(t.textes[n]=i)}function Aa(e,t,r,n){return r.dictables===void 0?!0:n.pas.every(i=>i.t!=="defi"||!It(R(e).defis.get(i.defi))||Rt(e,t,r,i.defi)!==null)}function La(e,t){const r=R(e).reperes.get(t)?.moment??t;if(!e.temps.moments.includes(r))throw new Error(`Attente inconnue : ${t}`);return r}function Vi(e,t,r){const n=e.temps.moments.indexOf(La(e,r)),i=e.temps.moments.indexOf(t.moment);n!==i&&(n<i&&(t.jour+=1),t.moment=e.temps.moments[n])}function Ei(e,t){t.jour+=1,t.moment=e.temps.moments[0]}function mn(e,t,r,n,i){const s=a=>i.change.push(a);if("si"in n)for(const a of D(e,t,r,n.si)?n.alors:n.sinon??[])mn(e,t,r,a,i);else if("mettre"in n||"ajouter"in n){const a="mettre"in n?n.mettre:n.ajouter,o=R(e).faits.get(a);if(!o)throw new Error(`Fait inconnu : ${a}`);const u=jt(e,t,a),l="mettre"in n?n.a:(typeof u=="number"?u:0)+n.de;if(l===u||o.definitif?.includes(u)&&!o.definitif.includes(l))return;t.faits[a]=l,t.depuis[a]=t.jour,s({fait:a,de:u,a:l})}else if("evenement"in n)i.evenements.push({id:n.evenement,...n.avec?{avec:n.avec}:{},...n.public?{public:!0}:{}});else if("apprendre"in n)t.sait.includes(n.apprendre)||(t.sait.push(n.apprendre),s({sait:n.apprendre}));else if("donner"in n)t.sacoche.includes(n.donner)||(t.sacoche.push(n.donner),s({donne:n.donner}));else if("retirer"in n)t.sacoche.includes(n.retirer)&&(t.sacoche=t.sacoche.filter(a=>a!==n.retirer),s({retire:n.retirer}));else if("prendre"in n)t.mains.length<hi(e,t,r)&&t.mains.push(n.prendre);else if("poser"in n){const a=t.mains.indexOf(n.poser);a>=0&&t.mains.splice(a,1)}else if("recompense"in n)s({recompense:n.recompense});else if("aller"in n)t.lieu=n.aller;else if("accompagne"in n)t.avec=n.accompagne;else if("dormir"in n)Ei(e,t);else if("distribuer"in n)for(const a of qi(e,t,r,i).slice(0,Math.max(0,n.distribuer))){i.evenements.push({id:bi,avec:{quoi:a.id}});for(const o of a.effets)mn(e,t,r,o,i)}else"figer"in n?xa(e,t,n.figer,r.version??"P1"):Vi(e,t,n.attendre)}function pn(e,t,r,n,i){for(const s of n??[])mn(e,t,r,s,i)}const dn=(e,t)=>({n:e.journal.length+1,jour:e.jour,moment:e.moment,source:t,evenements:[],change:[]});function Ai(e,t){(t.evenements.length||t.change.length)&&e.journal.push(t)}const ya=(e,t)=>e.lieu===void 0||(Array.isArray(e.lieu)?e.lieu.includes(t):e.lieu===t);function wn(e,t,r){return r.quand?"repere"in r.quand?R(e).reperes.get(r.quand.repere)?.moment===t.moment:r.quand.moment.includes(t.moment):!0}function In(e,t,r,n){return n.fois==="une"&&(t.joues[n.id]??0)>0||!ya(n,t.lieu)||!Aa(e,t,r,n)?!1:!n.si||D(e,t,r,n.si)}function Pa(e,t,r,n){const i=[],s=(a,o,u)=>{const l=dn(a,n.id);for(let m=o;m<n.pas.length;m++){const d=n.pas[m];if(d.t==="effets"&&pn(e,a,r,d.effets,l),d.t!=="geste"&&d.t!=="choix")continue;const g=d.t==="geste"?d.issues:d.options;for(const h of g){if(h.si&&!D(e,a,r,h.si))continue;if("aide"in h&&h.aide){i.push({branches:[...u,h.id],inacheve:!0});continue}const V=rt(a);pn(e,V,r,h.effets,dn(V,n.id)),s(V,m+1,[...u,h.id])}return}i.push({branches:u,inacheve:!1})};return s(rt(t),0,[]),i}const fn=e=>pa(JSON.stringify([e.jour,e.moment,e.lieu,e.avec,e.faits,e.sait,e.sacoche,e.mains,e.journal.length])),ut=e=>{if(!e.enCours)throw new Error("Aucun moment en cours");return e.enCours},Rn=(e,t)=>{const r=R(e).moments.get(t);if(!r)throw new Error(`Moment inconnu : ${t}`);return r};function Ma(e,t,r,n){return n.t==="effets"?!1:(n.t==="temps"||n.t==="dit"||n.t==="defi"||n.t==="geste")&&n.si?D(e,t,r,n.si):!0}function Li(e,t,r,n){const i=ut(t);n?.length&&(i.engage=!0,pn(e,t,r,n,i.entree))}function yi(e,t,r){e.enCours={moment:t.id,pas:0,aides:0,entree:dn(e,t.id),engage:!1,...r?{auto:r}:{}}}function $n(e,t,r,n){const i=ut(t);for(;i.pas<n.pas.length;i.pas++){const s=n.pas[i.pas];if(s.t==="effets"&&Li(e,t,r,s.effets),!!Ma(e,t,r,s))return s.t==="defi"&&(fr(e,t,s.defi,r.version??"P1"),Ea(e,t,r,s.defi)),s.t==="geste"&&s.defi&&fr(e,t,s.defi,r.version??"P1",s.objet),!0}return t.joues[n.id]=(t.joues[n.id]??0)+1,Ai(t,i.entree),t.enCours=null,!1}function Pi(e,t,r,n,i){const s=ut(t),a=n.pas[s.pas];if(a.t==="geste"||a.t==="choix"){const o=a.t==="geste"?a.issues:a.options,u=o.find(l=>l.id===i);if(!u||u.si&&!D(e,t,r,u.si))throw new Error(`Branche impossible dans ${n.id} : ${i}`);if(Li(e,t,r,u.effets),u.aide)return!s.engage&&!n.auto&&!o.some(l=>!l.aide&&(!l.si||D(e,t,r,l.si)))?(Oa(t),"refus"):(s.aides+=1,"aide");s.aides=0}return s.pas+=1,$n(e,t,r,n)?"suite":"fini"}function Oa(e){Ai(e,ut(e).entree),e.enCours=null}function Un(e,t,r,n,i=[]){const s=new Set(i);for(let a=0;a<100;a++){const o=e.moments.find(m=>m.auto&&!s.has(m.id)&&wn(e,t,m)&&In(e,t,r,m));if(!o)return;const u=fn(t);yi(t,o,{avant:u,sansEffet:[...s]});let l=$n(e,t,r,o)?"suite":"fini";for(;n;)l=Pi(e,t,r,o);if(l!=="fini")return;fn(t)===u&&s.add(o.id)}throw new Error("Moments automatiques en boucle")}function Sa(e,t,r,n){const i=[...n.auto?.sansEffet??[]];n.auto&&fn(t)===n.auto.avant&&i.push(n.moment),Un(e,t,r,!1,i)}function Fn(e,t,r){if(t.enCours)return[];const n=[],i=new Set;for(const o of e.moments)if(!(o.auto||!In(e,t,r,o))){if(!wn(e,t,o)){if(o.quand)for(const u of"repere"in o.quand?[o.quand.repere]:o.quand.moment)i.add(u);continue}for(const u of Pa(e,t,r,o))n.push({type:"jouer",moment:o.id,branches:u.branches})}const s=R(e).lieux.get(t.lieu);for(const o of s?.sorties??[])(!o.si||D(e,t,r,o.si))&&n.push({type:"aller",vers:o.vers});for(const o of i)n.push({type:"attendre",jusqua:o});const a=e.temps.moments.indexOf(t.moment);return a<e.temps.moments.length-1&&!i.has(e.temps.moments[a+1])&&n.push({type:"attendre",jusqua:e.temps.moments[a+1]}),n.push({type:"dormir"}),n}function Ta(e,t,r,n,i){if(t.enCours)throw new Error(`Un moment est en cours : ${t.enCours.moment}`);if(n.type==="jouer"){const s=Rn(e,n.moment);if(s.auto||!In(e,t,r,s)||!wn(e,t,s))throw new Error(`Moment pas jouable : ${s.id}`);if(yi(t,s),$n(e,t,r,s))return!1}else if(n.type==="aller"){const s=R(e).lieux.get(t.lieu)?.sorties.find(a=>a.vers===n.vers);if(!s||s.si&&!D(e,t,r,s.si))throw new Error(`Sortie fermée : ${t.lieu} → ${n.vers}`);t.lieu=n.vers}else n.type==="dormir"?Ei(e,t):Vi(e,t,n.jusqua);return!0}function _e(e,t,r){const n=t.enCours;if(!n)return null;const i=Rn(e,n.moment),s=i.pas[n.pas],a=s.t==="geste"?s.issues:s.t==="choix"?s.options:[];return{moment:i,rang:n.pas,pas:s,reponses:a.filter(o=>!o.si||D(e,t,r,o.si)).map(o=>o.id),aides:n.aides,quittable:!i.auto&&!n.engage}}function Ca(e,t,r){const n=rt(t);return n.enCours||Un(e,n,r,!1),n}function Bn(e,t,r,n){const i=rt(t);return Ta(e,i,r,n)&&Un(e,i,r,!1),i}function xe(e,t,r,n){const i=rt(t),s=ut(i);return Pi(e,i,r,Rn(e,s.moment),n)==="fini"&&Sa(e,i,r,s),i}const vn=e=>e.replace(/œ/g,"oe").replace(/Œ/g,"Oe").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/gi," ").replace(/\s+/g," ").trim().toLowerCase(),vr=new WeakMap,gr=e=>e.split(" ").length;function Na(e){let t=vr.get(e);if(!t){const r=e.defis.flatMap(s=>Object.values(s.versions).flatMap(a=>[a?.texte,...Object.values(a?.parObjet??{})])).filter(s=>!!s),n=r.map(vn).filter(s=>gr(s)>=3),i=r.flatMap(s=>s.split(/[.!?…]+/)).map(vn).filter(s=>gr(s)>=5);t=[...new Set([...n,...i])],vr.set(e,t)}return t}function wa(e,t,r=!1){if(r)return!0;const n=vn(t);return!Na(e).some(i=>n.includes(i))}const Ia="plume-ambiance",Ra={fond:1,musique:1},$a={fond:.5,musique:.3},Ua={fond:.25,musique:0},ft=2.5;function Fa(){try{return localStorage.getItem(Ia)!=="non"}catch{return!0}}function Ba(){try{return window.plumeAmbiance??parent.plumeAmbiance??null}catch{return null}}function _a(e){const t=Ba();if(!t)return e();t.finir(),setTimeout(e,350)}class ka{constructor(t){if(this.o=t,window.plumeAmbiance=this,t.muet||typeof AudioContext>"u")return;const r=this.ctx=new AudioContext;this.general=new GainNode(r,{gain:this.voulue?1:0}),this.general.connect(r.destination),this.bus={fond:new GainNode(r),musique:new GainNode(r)},this.bus.fond.connect(this.general),this.bus.musique.connect(this.general);const n=()=>this.accorder();window.plumeSon=n;for(const i of["pointerdown","pointerup","keydown"])addEventListener(i,n,!0);document.addEventListener("visibilitychange",n),addEventListener("message",i=>{const s=i.data;i.source===parent&&typeof s?.ambiance=="boolean"&&this.vouloir(s.ambiance)}),this.bouton(!0)}o;ctx=null;general;bus;tampons=new Map;fonds=new Map;semis=[];morceau=null;demande=0;enCalme=!1;voulue=Fa();vises={fond:-1,musique:-1};journal=[];bouton(t){this.ctx&&parent!==window&&parent.postMessage({plume:!0,ambiance:t},"*")}charger(t){for(const r of t)this.tampon(r)}fond(t,r=2){if(this.journal.push(`fond ${Object.keys(t).join("+")||"aucun"}`),!!this.ctx){for(const[n,i]of this.fonds)n in t||this.eteindre(n,i,r);for(const[n,i]of Object.entries(t)){let s=this.fonds.get(n);s||(s={gain:new GainNode(this.ctx,{gain:0}),niveau:i,prochain:0,sources:new Set},s.gain.connect(this.bus.fond),this.fonds.set(n,s)),s.niveau=i,this.glisser(s.gain.gain,i,r)}}}async musique(t,r=.6,n=1.5){const i=++this.demande;if(this.journal.push(`musique ${t??"aucune"}`),!this.ctx)return;const s=this.morceau;s&&(this.morceau=null,this.glisser(s.gain.gain,0,n),s.source.stop(this.ctx.currentTime+n*1.5));const a=t&&await this.tampon(t);if(!a||i!==this.demande)return;const o=new GainNode(this.ctx,{gain:r}),u=new AudioBufferSourceNode(this.ctx,{buffer:a});u.connect(o).connect(this.bus.musique);const l={nom:t,source:u,gain:o};u.onended=()=>{o.disconnect(),this.morceau===l&&(this.morceau=null)},u.start(),this.morceau=l}async bruit(t,r={}){this.journal.push(`bruit ${t}`);const n=await this.tampon(t);if(!n||!this.ctx||this.ctx.state!=="running")return;const i=new AudioBufferSourceNode(this.ctx,{buffer:n,playbackRate:r.vitesse??1}),s=new GainNode(this.ctx,{gain:r.volume??.6}),a=new StereoPannerNode(this.ctx,{pan:r.cote??0});i.connect(s).connect(a).connect(this.bus.fond),i.onended=()=>a.disconnect(),i.start()}semer(t){this.semis=t.map(r=>({noms:r.noms,chaque:r.chaque,volume:r.volume??.4,dans:r.dans??this.hasard(...r.chaque)}))}calme(t){this.enCalme=t}image(t){if(!this.enCalme&&!this.o.parle())for(const n of this.semis)(n.dans-=t)>0||(n.dans=this.hasard(...n.chaque),this.bruit(n.noms[Math.floor(Math.random()*n.noms.length)],{volume:n.volume*this.hasard(.6,1),cote:this.hasard(-.7,.7),vitesse:this.hasard(.93,1.06)}));const r=this.ctx;if(r){for(const n of["fond","musique"]){const i=Ra[n]*(this.enCalme?Ua[n]:this.o.parle()?$a[n]:1);i!==this.vises[n]&&(this.glisser(this.bus[n].gain,i,i<this.vises[n]?.4:1.8),this.vises[n]=i)}if(r.state==="running")for(const[n,i]of this.fonds)this.prolonger(n,i)}}couper(){this.semis=[],this.enCalme=!1,this.musique(null,0,.3),this.fond({},.3)}finir(){this.ctx&&this.glisser(this.general.gain,0,.3)}vouloir(t){this.voulue=t,this.ctx&&this.glisser(this.general.gain,t?1:0,.4)}etat(){return{contexte:this.ctx?.state??"aucun",fonds:[...this.fonds].filter(([,t])=>t.sources.size).map(([t])=>t),musique:this.morceau?.nom??null,volumes:this.ctx&&{fond:this.bus.fond.gain.value,musique:this.morceau?this.bus.musique.gain.value:0,general:this.general.gain.value},journal:[...this.journal]}}hasard(t,r){return t+Math.random()*(r-t)}accorder(){if(!this.ctx)return;const t=document.hidden||!!window.plumePause?.fige;t&&this.ctx.state==="running"?this.ctx.suspend():!t&&this.ctx.state!=="running"&&this.ctx.resume().catch(()=>{})}glisser(t,r,n){const i=this.ctx.currentTime;t.cancelScheduledValues(i),t.setTargetAtTime(r,i,n/4)}tampon(t){const r=this.ctx;if(!r)return Promise.resolve(null);let n=this.tampons.get(t);return n||(n=fetch(`sons/${t}.mp3`).then(i=>i.ok?i.arrayBuffer():Promise.reject(new Error(String(i.status)))).then(i=>r.decodeAudioData(i)).catch(()=>null),this.tampons.set(t,n)),n}eteindre(t,r,n){this.fonds.delete(t),this.glisser(r.gain.gain,0,n);for(const i of r.sources)i.stop(this.ctx.currentTime+n*1.5)}async prolonger(t,r){const n=this.ctx;if(n.currentTime<r.prochain)return;const i=r.prochain;r.prochain=1/0;const s=await this.tampon(t);if(!s||this.fonds.get(t)!==r)return;const a=n.currentTime,o=a+s.duration,u=new AudioBufferSourceNode(n,{buffer:s}),l=new GainNode(n,{gain:0}),m=Float32Array.from({length:32},(d,g)=>Math.sqrt(g/31));i?l.gain.setValueCurveAtTime(m,a,ft):l.gain.setValueAtTime(1,a),l.gain.setValueCurveAtTime(m.slice().reverse(),o-ft,ft-.05),u.connect(l).connect(r.gain),u.onended=()=>{r.sources.delete(u),l.disconnect()},u.start(a),r.sources.add(u),r.prochain=o-ft}}const vt={noms:["mouette-1","mouette-2","mouette-3"],chaque:[10,22],volume:.32,dans:4},Ae={noms:["merle-1","merle-2","merle-3"],chaque:[9,20],volume:.3,dans:3},gt={...Ae,chaque:[14,30],volume:.16},Mi=[{noms:["sonnaille-1","sonnaille-2"],chaque:[5,12],volume:.26,dans:2},{noms:["mouton-1","mouton-2"],chaque:[16,34],volume:.26,dans:9}],Dt={...Mi[0],chaque:[12,26],volume:.1},hr={noms:["goutte-1","goutte-2","goutte-3"],chaque:[3,8],volume:.4,dans:1.5},Ja={noms:["chouette"],chaque:[18,36],volume:.3,dans:6},Gt={"village.poste":{fond:{pendule:.45},dedans:!0},"village.place":{fond:{ruisseau:.4},semis:[Ae]},"village.rue-de-mirabou":{fond:{ruisseau:.12,vent:.14},semis:[Ae]},"village.boulangerie":{fond:{ruisseau:.12,feu:.35},semis:[gt]},"village.dedans":{fond:{feu:.5},dedans:!0},"village.theatre":{fond:{pendule:.12},dedans:!0},"village.jardin":{fond:{ruisseau:.55,vent:.1},semis:[Ae]},"port.quai":{fond:{port:.6},semis:[vt]},"port.bout-du-quai":{fond:{port:.6},semis:[vt]},"port.ponton":{fond:{port:.6},semis:[vt]},"riviere.rive-ouest":{fond:{riviere:.5},semis:[gt]},"riviere.hutte":{fond:{riviere:.42},semis:[gt]},"riviere.berge-aux-saules":{fond:{riviere:.42},semis:[gt]},"riviere.grenier":{fond:{riviere:.12,vent:.16},dedans:!0},"riviere.rive-est":{fond:{riviere:.2,vent:.26},semis:[Ae,Dt]},"foret.lisiere":{fond:{ruisseau:.12,vent:.22},semis:[Ae]},"foret.plage-est":{fond:{mer:.55},semis:[vt]},"grottes.entree":{fond:{vent:.2,grotte:.5},semis:[{...hr,chaque:[7,15],volume:.2}]},"grottes.galerie":{fond:{grotte:.85},semis:[hr],dedans:!0},"foret.murmures":{fond:{ruisseau:.42,vent:.12},semis:[Ae]},"foret.murmures@soir":{fond:{ruisseau:.42,vent:.12,grillon:.35},semis:[Ja]},"montagne.alpage":{fond:{vent:.5},semis:Mi},"montagne.observatoire":{fond:{vent:.55},semis:[Dt]},"montagne.sentier":{fond:{vent:.3},semis:[Dt]},"montagne.sommet":{fond:{vent:.5}},"montagne.luge":{fond:{glisse:.55,vent:.35}},"montagne.haut-de-la-luge":{fond:{vent:.45}},"village.poste@nuit":{fond:{pluie:.28,hurlement:.35,pendule:.3}},"port.quai@nuit":{fond:{pluie:.5,hurlement:.45,mer:.6}},"port.ponton@nuit":{fond:{pluie:.5,hurlement:.45,mer:.6}},"village.boulangerie@nuit":{fond:{pluie:.55,hurlement:.45}},"riviere.hutte@nuit":{fond:{crue:.55,pluie:.45,hurlement:.3}}};function Da(e){const[t,r]=e.split("@"),n=Gt[e]??Gt[t];return n?r!=="soir"||Gt[e]||n.dedans?n:{fond:{...n.fond,grillon:.35},semis:n.semis?.filter(i=>!i.noms[0].startsWith("merle"))}:{fond:{}}}class Ga extends ka{constructor(t){super(t),this.l=t}l;ou=null;cadre=null;image(t){const r=this.l.lieu();if(r!==this.ou){this.ou=r;const n=Da(r);this.charger([...Object.keys(n.fond),...(n.semis??[]).flatMap(i=>i.noms)]),this.fond(n.fond,2.5),this.semer(n.semis??[])}this.calme(!!this.l.defi?.()||this.lit()),super.image(t)}lit(){if(document.body.classList.contains("annexe-ouverte")&&!document.querySelector(".fin-journee"))return!0;const t=document.querySelector("#scene iframe:not(.dort)");if(!t)return!1;if(t.contentWindow&&t.contentWindow!==this.cadre){this.cadre=t.contentWindow;for(const r of["pointerdown","pointerup"])this.cadre.addEventListener(r,()=>window.plumeSon?.(),!0)}return!!t.contentDocument?.querySelector("#lecture-pres:not([hidden])")}}const Ha=(e,t)=>ie===Se?e:t;function za(e,t){if(e.classList.add("attente"),e.style.backgroundImage=t?`url("${t}")`:"",!e.querySelector(".patience")){const r=document.createElement("div");r.className="patience",r.setAttribute("role","img"),r.setAttribute("aria-label","Un instant…"),r.innerHTML="<i></i><i></i><i></i>",e.append(r)}Oi(e,!0)}function Oi(e,t){const r=e.querySelector(".patience");r&&(r.hidden=!t)}function Qa(e){e.classList.remove("attente"),e.style.backgroundImage="",Oi(e,!1)}const Wa=new URL("attente-poste-dehors-BOT0fzlh.webp",import.meta.url).href,Xa=new URL("attente-poste-dehors-Ktld3nWU.webp",import.meta.url).href,Si=[{id:"lumiere",nom:"une lumière"},{id:"gateau",nom:"un gâteau"},{id:"musique",nom:"de la musique"},{id:"invites",nom:"des invités"}],gn={recette:{case:"gateau",jour:"tournee"},lait:{case:"gateau",jour:"la-haut"},amis:{case:"invites",jour:"tournee"},ile:{case:"invites",jour:"nuit"},gisele:{case:"invites",jour:"la-haut"},rose:{case:"lumiere",jour:"la-haut"},guirlande:{case:"lumiere",jour:"la-haut"},poeme:{case:"musique",jour:"la-haut",piste:!0}};function Ka(e,t){const r=i=>t.faits[i]===!0;return(e==="tournee"?[["recette",r("rosalie.a-retrouve-sa-recette")],["amis",!0]]:e==="nuit"?[["ile",!0]]:[["rose",t.faits["fete.lumiere"]==="rose"],["guirlande",t.faits["fete.lumiere"]==="guirlande"],["lait",r("gisele.promet-le-lait")],["poeme",t.sait.includes("indice.poeme-bleu")],["gisele",r("fete.invite.gisele")]]).filter(([,i])=>i).map(([i])=>i)}const Za=e=>Si.flatMap(t=>[...new Set(e)].filter(r=>gn[r].case===t.id)),we=e=>`<svg viewBox="0 0 120 90" aria-hidden="true">${e}</svg>`,Y=(e,t,r,n,i)=>`<g transform="translate(${e} ${t}) scale(${r/14})"><g fill="${n}">${i}<circle r="14"/></g><ellipse cy="5" rx="7" ry="5" fill="#FFF6E5"/><circle cx="-5" cy="-2" r="2" fill="#3B2A1A"/><circle cx="5" cy="-2" r="2" fill="#3B2A1A"/><ellipse cy="3" rx="2.2" ry="1.6" fill="#3B2A1A"/><path d="M-4 6.500q4 4 8 0" fill="none" stroke="#3B2A1A" stroke-width="1.5" stroke-linecap="round"/></g>`,Ie='<circle cx="-10" cy="-11" r="6"/><circle cx="10" cy="-11" r="6"/>',Ht='<path d="M-13-6l0-15 10 8zM13-6l0-15-10 8z"/>',br='<path d="M-6-12q-4-12-12-12q5 5 4 14zM6-12q4-12 12-12q-5 5-4 14z" fill="#B99B6B"/><ellipse cx="-15" cy="-3" rx="6" ry="3"/><ellipse cx="15" cy="-3" rx="6" ry="3"/>';function Ya(e,t){const r=i=>t.includes(i);if(e==="lumiere"){if(r("guirlande"))return we('<path d="M4 18q56 56 112 0" fill="none" stroke="#7A5B3C" stroke-width="3"/>'+[[18,31,"#9ED8F0"],[39,42,"#F6D36B"],[60,47,"#F2A0B8"],[81,42,"#A9E2B0"],[102,31,"#C9B6F2"]].map(([s,a,o])=>`<circle cx="${s}" cy="${Number(a)+13}" r="17" fill="${o}" opacity=".35"/><path d="M${s} ${a}l9 14-9 14-9-14z" fill="${o}" stroke="#fff" stroke-width="2"/>`).join(""));const i=r("rose");return we(`${i?'<circle cx="60" cy="50" r="40" fill="#FFB7CF" opacity=".55"/>':""}<path d="M48 14q12-14 24 0" fill="none" stroke="#7A5B3C" stroke-width="4"/><path d="M40 24l8-10h24l8 10zM38 76h44v7H38z" fill="#8A5D36"/><path d="M42 24h36l4 52H38z" fill="${i?"#FFE3EC":"#E9DFC8"}" stroke="#8A5D36" stroke-width="3"/><path d="M60 34c14 16 10 34 0 34s-14-18 0-34z" fill="${i?"#F0648F":"#CDBE9E"}"/>`)}if(e==="gateau"){const i=r("recette");return we(`<ellipse cx="54" cy="78" rx="46" ry="7" fill="#D9CBAA"/><path d="M18 46h72v28q-36 10-72 0z" fill="${i?"#D9924A":"#E0D3B4"}"/><path d="M18 46q36-16 72 0 0 10-8 10t-9 7-10-3-10 6-11-5-9 2-8-7-7-10z" fill="${i?"#FFF1D0":"#EFE6CF"}"/>${i?'<path d="M30 44q24-9 48 0" fill="none" stroke="#F0B429" stroke-width="5" stroke-linecap="round"/><circle cx="54" cy="33" r="6" fill="#C8403B"/><path d="M54 27q2-8 9-9" fill="none" stroke="#4E8A3E" stroke-width="2.500"/>':""}${r("lait")?'<path d="M92 34h18v10l5 8v28H87V52l5-8z" fill="#FFFDF6" stroke="#8FB0C8" stroke-width="3"/><path d="M88 58h26v20H88z" fill="#DCEBF5"/>':""}`)}if(e==="musique"){const i=t.length?"#4A6FB5":"#CDBE9E";return we(`<path d="M46 62V20l38-8v42" fill="none" stroke="${i}" stroke-width="7" stroke-linejoin="round"/><path d="M46 30l38-8" stroke="${i}" stroke-width="7"/><ellipse cx="37" cy="66" rx="12" ry="9" fill="${i}" transform="rotate(-18 37 66)"/><ellipse cx="75" cy="58" rx="12" ry="9" fill="${i}" transform="rotate(-18 75 58)"/>`)}if(!t.length)return we([[34,54],[86,54],[60,40]].map(([i,s])=>`<circle cx="${i}" cy="${s}" r="17" fill="#E0D3B4"/>`).join("")+'<path d="M14 88q46-34 92 0z" fill="#E0D3B4"/>');const n=[];return r("ile")&&n.push(Y(20,34,11,"#8A6B4F",Ie),Y(100,34,11,"#7E9A6B",Ie),Y(60,26,11,"#A0705A",Ht)),t.join()==="gisele"?n.push(Y(60,54,24,"#EFE6D8",br)):r("gisele")&&n.push(Y(82,30,12,"#EFE6D8",br)),t.join()==="amis"?n.push(Y(26,50,19,"#C9B29A",Ie),Y(94,50,19,"#D98E5A",Ht),Y(60,56,19,"#9AA6B8",Ie)):(r("amis")||r("ile"))&&n.push(Y(34,60,14,"#C9B29A",Ie),Y(62,62,14,"#9AA6B8",Ie),Y(90,60,14,"#D98E5A",Ht)),we(n.join(""))}const J=(e,t,r)=>({qui:"plume",texte:e,emotion:{nom:t,force:r}}),eo={tournee:J("Quelle première journée ! On fait une belle équipe, toi et moi.","joie",2),nuit:J("Quelle nuit ! Toute l’île a travaillé ensemble.","joie",2),"la-haut":J("J’ai vu la Grande Lanterne de tout près ! Quelle belle journée !","joie",3)},to=J("Regarde ! Des gemmes, pour toi !","joie",3),no=J("La casquette de Barnabé ! Elle t’attend aussi dans le vestiaire.","joie",2),ro=J("Pour la fête, il faut une lumière, un gâteau, de la musique et des invités.","calme",1),io=J("Qu’est-ce qu’on a trouvé, aujourd’hui ?","curiosite",2),Ti={recette:J("Dans la lettre de Rosalie, il y avait sa recette : elle fera un gâteau pour la fête !","joie",2),amis:J("On a porté leurs lettres aux habitants : ils viendront à la fête !","joie",2),ile:J("Cette nuit, on s’est tous aidés. On aura encore plus d’invités à la fête !","joie",2),rose:J("Les miroirs d’Anatole font une lumière rose : elle éclairera la fête !","joie",2),guirlande:J("Avec les éclats des miroirs, on fera une guirlande de lumière pour la fête !","joie",2),lait:J("Gisèle donnera son lait pour faire le gâteau de la fête !","joie",2),poeme:J("Un poème signé d’une note de musique : c’est une piste pour la fête !","curiosite",2),gisele:J("Gisèle a reçu sa lettre : elle viendra à la fête !","joie",2)};[...Object.values(eo),...Object.values(Ti)];const te=(e,t,r)=>({qui:"plume",texte:e,emotion:{nom:t,force:r}}),Vt={charrette:te("Hop ! Je la porte jusqu’à la charrette !","joie",2),castors:te("Hop ! Je la porte jusqu’au brancard des castors !","joie",2)},ge={carnet:te("Touche le carnet ouvert, sur la table.","curiosite",1),cartons:te("Touche un carton. Barnabé te dira le mot qui manque.","curiosite",1),porte:te("Les cartons sont partis. Pour aller sur la place, touche la porte !","joie",1),tout:te("Touche une caisse pour la charger. Ou touche les lumières, sur la table.","curiosite",1),caisses:te("Touche une caisse. Je la porterai !","curiosite",1),lumieres:te("Touche les lumières, sur la table du Capitaine.","curiosite",1),depart:te("Tout est prêt. Touche le chargement quand tu veux partir !","joie",1)},Ci=te("Voilà tout ce qu’on a pour la fête. Touche un dessin, je te raconte !","joie",2),hn=te("Pépin jouera de la flûte. On aura de la musique à la fête !","joie",2);[...Object.values(Vt),...Object.values(ge)];function so(e,t,r){const n=Za(["tournee","nuit","la-haut"].flatMap(g=>Ka(g,e))),i=e.faits["pepin.rencontre"]===!0,s=w("div","fin-journee carnet-seul"),a=w("p","fj-parole"),o=w("div","fj-scene"),u=w("div","fj-pied"),l=w("div","fj-carnet");s.dataset.etape="carnet-rempli",s.setAttribute("role","dialog"),a.setAttribute("aria-live","polite");let m=0;const d=async g=>{const h=++m;r();for(const V of g){if(h!==m)return;a.textContent=V.texte,await t(V.qui,V.texte)}};return l.append(...Si.map(g=>{const h=n.filter(K=>gn[K].case===g.id),V=[...h.map(K=>K==="poeme"&&i?hn:Ti[K]),...g.id==="musique"&&i&&!h.length?[hn]:[]],G=ce("",()=>{d(V)},"fj-case");G.dataset.case=g.id,G.disabled=!V.length;const ae=w("div","fj-place"),je=g.id==="musique"&&i?["poeme"]:h;return ae.innerHTML=Ya(g.id,je),G.append(ae,w("p","",g.nom)),G.classList.toggle("pleine",g.id==="musique"&&i||h.some(K=>!("piste"in gn[K]))),G.classList.toggle("piste",!G.classList.contains("pleine")&&h.length>0),G})),o.append(l),s.append(a,o,u),document.body.append(s),document.body.classList.add("annexe-ouverte"),new Promise(g=>{u.append(ce("Fermer le carnet",()=>{m++,r(),s.remove(),document.body.classList.remove("annexe-ouverte"),g()},"fj-continuer")),d([Ci])})}const c=(e,t)=>t?{text:e,speech:t}:{text:e},C=(e,t,r="à la fin du mot",n="")=>{const i=o=>o.toUpperCase(),s=(o,u=l=>l)=>o.slice(0,-1).map(u).join(", ")+" ou "+u(o[o.length-1]),a=n?`Dans « ${n} », il`:"Il";return[c(`${a} y a une lettre muette ${r}.`,`${a} y a une lettre muette, qu’on n’entend pas, ${r}.`),c(`La lettre muette est ${s(t)}.`,`Est-ce la lettre ${s(t,i)} ?`),c(`La lettre muette est ${e}.`,`C’est la lettre ${i(e)}.`)]},zt=(e,t,r)=>[c("Il y a deux lettres muettes à la fin du mot.","Il y a deux lettres muettes, qu’on n’entend pas, à la fin du mot."),c(`Ce sont deux lettres parmi : ${r.join(", ")}.`,`Ce sont deux lettres parmi ${r.map(n=>n.toUpperCase()).join(", ")}.`),c(`Les lettres muettes sont ${e} puis ${t}.`,`Ce sont les lettres ${e.toUpperCase()}, puis ${t.toUpperCase()}.`)],st=[{id:"d1",number:1,title:"Sons [a] et [i]",titleSpeech:"les sons « a » et « i »",words:[{id:"il-y-a",text:"il y a",sentence:"Il y a un chat dans le jardin.",hints:[c("Ce sont trois petits mots : il, y, a.","Ce sont trois petits mots : il, puis la lettre Y, puis la lettre A.")]},{id:"repas",text:"repas",sentence:"Un bon repas.",hints:C("s",["s","t","x"])},{id:"mardi",text:"mardi",sentence:"Mardi, je vais à l’école."},{id:"lit",text:"lit",sentence:"Je dors dans mon lit.",hints:C("t",["t","d","s"])},{id:"ane",text:"âne",sentence:"Un âne gris.",hints:[c("Le a porte un accent circonflexe : â. Le mot finit par un e.","Le A porte un accent circonflexe, comme un petit chapeau. Et le mot finit par la lettre E.")]},{id:"avec",text:"avec",sentence:"Je joue avec toi.",hints:[c("À la fin, le son [k] s’écrit c.","À la fin, le son « keu » s’écrit avec la lettre C.")]}]},{id:"d2",number:2,title:"Sons [u] et [ou]",titleSpeech:"les sons « u » et « ou »",words:[{id:"rue",text:"rue",sentence:"La rue est longue.",hints:C("e",["e","s","t"])},{id:"plus",text:"plus",sentence:"Je n’en veux plus.",hints:C("s",["s","t","x"])},{id:"tout-a-coup",text:"tout à coup",sentence:"Tout à coup, il pleut.",hints:[c("Ce sont trois mots : tout, à, coup.","Ce sont trois mots : tout, à, et coup."),c("À prend un accent grave.","Le petit mot à prend un accent grave."),...C("t",["t","d","s"],"à la fin","tout"),...C("p",["p","t","s"],"à la fin","coup")]},{id:"ecouter",text:"écouter",sentence:"J’aime écouter des histoires.",hints:[c("Le é du début a un accent aigu. Le son [ou] s’écrit ou.","Le É du début a un accent aigu. Le son « ou » s’écrit O, U."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"jour",text:"jour",sentence:"Le jour se lève.",hints:[c("Le son [ou] s’écrit ou.","Le son « ou » s’écrit O, U.")]},{id:"beaucoup",text:"beaucoup",sentence:"Merci beaucoup.",hints:[c("Le son [o] s’écrit eau.","Le son « o » s’écrit avec trois lettres : E, A, U."),c("Le son [k] s’écrit c, puis ou.","Le son « keu » s’écrit C, puis O, U."),...C("p",["p","t","s"])]}]},{id:"d3",number:3,title:"Sons [l] et [r]",titleSpeech:"les sons « l » et « r »",text:"[Un garçon arrive] à l’école [avec son ballon]. Éléna a un livre [sur la nature]. Alors, elle le montre à Naël. Nélya a une [belle robe] [avec des fleurs].",words:[{id:"ballon",text:"ballon",sentence:"Un garçon arrive avec son ballon.",hints:[c("Il y a deux l.","Il y a deux L."),c("Le son [on] s’écrit on.","Le son « on » s’écrit O, N.")]},{id:"alors",text:"alors",sentence:"Alors, elle le montre à Naël.",hints:C("s",["s","t","d"])},{id:"belle",text:"belle",sentence:"Une belle robe.",hints:[c("Il y a deux l, et le mot finit par un e.","Il y a deux L, et le mot finit par la lettre E.")]},{id:"fleur",text:"fleur",sentence:"Une jolie fleur.",hints:[c("Le son [eu] s’écrit avec deux lettres.","Le son « eu » s’écrit avec deux lettres."),c("Le son [eu] s’écrit eu.","Le son « eu » s’écrit E, U."),c("Le mot finit par r, sans e après.","Le mot finit par la lettre R, sans E après.")]},{id:"nature",text:"nature",sentence:"Un livre sur la nature.",hints:[c("Le mot finit par un e.","Le mot finit par la lettre E.")]},{id:"arriver",text:"arriver",sentence:"Il va arriver à l’école.",hints:[c("Il y a deux r.","Il y a deux R."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"garcon",text:"garçon",sentence:"Un garçon arrive à l’école.",hints:[c("Le c porte une cédille : ç.","Le C porte une cédille, une petite queue en dessous."),c("Le son [on] s’écrit on.","Le son « on » s’écrit O, N.")]}]},{id:"d4",number:4,title:"Sons [o] et [ò]",titleSpeech:"le son « o »",text:"Une fille regarde [un beau bateau] [et un garçon] regarde une [belle auto]. [L’eau] coule [beaucoup trop vite] [dans la rue]. J’ai des boutons [sur le corps].",words:[{id:"auto",text:"auto",sentence:"Une belle auto.",hints:[c("Au début, le son [o] s’écrit au. À la fin, il s’écrit o.","Au début, le son « o » s’écrit A, U. À la fin, il s’écrit avec la lettre O.")]},{id:"beau",text:"beau",sentence:"Un beau bateau.",hints:[c("Le son [o] s’écrit eau.","Le son « o » s’écrit avec trois lettres : E, A, U.")]},{id:"trop",text:"trop",sentence:"L’eau coule trop vite.",hints:C("p",["p","t","s"])},{id:"bateau",text:"bateau",sentence:"Une fille regarde un bateau.",hints:[c("À la fin, le son [o] s’écrit eau.","À la fin, le son « o » s’écrit avec trois lettres : E, A, U.")]},{id:"eau",text:"eau",sentence:"L’eau coule dans la rue.",hints:[c("Le son [o] s’écrit avec trois lettres : e, a, u.","Le son « o » s’écrit avec trois lettres : E, A, U.")]},{id:"corps",text:"corps",sentence:"J’ai des boutons sur le corps.",hints:zt("p","s",["p","s","t","d"])}]},{id:"d5",number:5,title:"Son [an]",titleSpeech:"le son « an »",text:"[Le temps] [est encore beau] ; [les trente enfants], des garçons et des filles et [les parents] arrivent en auto pour [trente jours] [de vacances] [dans la nature].",words:[{id:"vacances",text:"vacances",sentence:"Trente jours de vacances.",hints:[c("Le son [an] s’écrit an.","Le son « an » s’écrit A, N."),c("Ensuite, le son [s] s’écrit c, et le mot finit par es.","Ensuite, le son « sss » s’écrit avec la lettre C. Et le mot finit par E, S.")]},{id:"encore",text:"encore",sentence:"Le temps est encore beau.",hints:[c("Le son [an] s’écrit en. Le mot finit par un e.","Le son « an » s’écrit E, N. Et le mot finit par la lettre E.")]},{id:"temps",text:"temps",sentence:"Le temps est beau.",hints:[c("Le son [an] s’écrit em.","Le son « an » s’écrit E, M."),...zt("p","s",["p","s","t","d"])]},{id:"enfant",text:"enfant",sentence:"Un enfant joue.",hints:[c("Au début, le son [an] s’écrit en. À la fin, il s’écrit an.","Au début, le son « an » s’écrit E, N. À la fin, il s’écrit A, N."),...C("t",["t","d","s"])]},{id:"trente",text:"trente",sentence:"Les trente enfants.",hints:[c("Le son [an] s’écrit en. Le mot finit par te.","Le son « an » s’écrit E, N. Et le mot finit par T, E.")]},{id:"parents",text:"parents",plural:!0,sentence:"Les parents arrivent en auto.",hints:[c("Le son [an] s’écrit en.","Le son « an » s’écrit E, N."),...zt("t","s",["t","s","d","p"])]}]},{id:"d6",number:6,title:"Son [ch]",titleSpeech:"le son « che »",text:"Karim [cherche son chien]. [Il le retrouve] [dans la rue]. Alice [va chez] Abdel pour voir son [cheval]. [Les enfants] ont [trop chaud] [pour chanter].",words:[{id:"chanter",text:"chanter",sentence:"Les enfants aiment chanter.",hints:[c("Le son [ch] s’écrit ch. Le son [an] s’écrit an.","Le son « che » s’écrit C, H. Le son « an » s’écrit A, N."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"chercher",text:"chercher",sentence:"Karim va chercher son chien.",hints:[c("Le son [ch] s’écrit ch, deux fois.","Le son « che » s’écrit C, H, et on l’entend deux fois."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"chaud",text:"chaud",sentence:"Il fait chaud.",hints:[c("Le son [ch] s’écrit ch. Le son [o] s’écrit au.","Le son « che » s’écrit C, H. Le son « o » s’écrit A, U."),...C("d",["d","t","s"])]},{id:"chaude",text:"chaude",sentence:"La soupe est chaude.",hints:[c("Le son [ch] s’écrit ch. Le son [o] s’écrit au.","Le son « che » s’écrit C, H. Le son « o » s’écrit A, U."),c("Le mot finit par de.","Le mot finit par D, E.")]},{id:"chez",text:"chez",sentence:"Alice va chez Abdel.",hints:[c("Le son [ch] s’écrit ch. Le son [é] s’écrit ez.","Le son « che » s’écrit C, H. Le son « é » s’écrit E, Z.")]},{id:"chien",text:"chien",sentence:"Karim cherche son chien.",hints:[c("Le son [ch] s’écrit ch. La fin du mot s’écrit ien, comme dans bien.","Le son « che » s’écrit C, H. La fin du mot s’écrit I, E, N, comme dans bien.")]},{id:"chienne",text:"chienne",sentence:"La chienne joue dans le jardin.",hints:[c("C’est chien, puis nne à la fin.","C’est comme chien, avec N, N, E à la fin.")]},{id:"cheval",text:"cheval",sentence:"Abdel a un cheval.",hints:[c("Le son [ch] s’écrit ch, suivi d’un e.","Le son « che » s’écrit C, H, suivi de la lettre E.")]}]},{id:"d7",number:7,title:"Son [k]",titleSpeech:"le son « keu »",text:"[Qui a trop chaud] [avec un anorak], [quand le temps] [est beau] ? Tout le monde ! [Quinze garçons] [et cinquante filles] cherchent [le sac] de Tom.",words:[{id:"anorak",text:"anorak",sentence:"Qui a trop chaud avec un anorak ?",hints:[{text:"À la fin, le son [k] s’écrit avec la lettre k.",speech:"À la fin, le son « keu » s’écrit avec la lettre K."},{text:"Il y a un seul n et un seul r.",speech:"Il y a un seul N, et un seul R."}]},{id:"quand",text:"quand",sentence:"Quand le temps est beau.",hints:[{text:"Au début, le son [k] s’écrit qu.",speech:"Au début, le son « keu » s’écrit avec deux lettres : Q, U."},{text:"Le son [an] s’écrit an.",speech:"Le son « an » s’écrit A, N."},...C("d",["d","t","s"])]},{id:"qui",text:"qui",sentence:"Qui a trop chaud ?",hints:[{text:"Le son [k] s’écrit qu, puis on entend [i].",speech:"Le son « keu » s’écrit avec deux lettres : Q, U. Puis on entend « i »."}]},{id:"quinze",text:"quinze",sentence:"Quinze garçons.",hints:[{text:"Au début, le son [k] s’écrit qu.",speech:"Au début, le son « keu » s’écrit avec deux lettres : Q, U."},{text:"Le son [in] s’écrit in. Le mot finit par z e.",speech:"Le son « in » s’écrit I, N. Et le mot finit par Z, E."}]},{id:"quarante",text:"quarante",sentence:"Quarante enfants.",hints:[{text:"Au début, le son [k] s’écrit qu, comme dans quatre.",speech:"Au début, le son « keu » s’écrit avec deux lettres : Q, U, comme dans quatre."},{text:"Le son [an] s’écrit an. Le mot finit par t e.",speech:"Le son « an » s’écrit A, N. Et le mot finit par T, E."}]},{id:"sac",text:"sac",sentence:"Le sac de Tom.",hints:[{text:"À la fin, le son [k] s’écrit avec la lettre c.",speech:"À la fin, le son « keu » s’écrit avec la lettre C."}]}]},{id:"d7-plus",number:7,kind:"liste",branchOf:"d7",title:"Mots en plus",titleSpeech:"la liste de mots en plus",words:[{id:"beau",text:"beau",sentence:"Il fait beau aujourd’hui.",hints:[c("Le son [o] s’écrit eau.","Le son « o » s’écrit avec trois lettres : E, A, U.")]},{id:"tableaux",text:"tableaux",plural:!0,say:"les tableaux",sentence:"Les tableaux sont accrochés au mur.",hints:[c("À la fin, le son [o] s’écrit eau.","À la fin, le son « o » s’écrit avec trois lettres : E, A, U."),...C("x",["s","x","t"])]},{id:"chambre",text:"chambre",sentence:"Je range ma chambre.",hints:[c("Au début, le son [ch] s’écrit ch.","Au début, le son « che » s’écrit avec deux lettres : C, H."),c("Le son [an] s’écrit am, car il y a un b juste après.","Le son « an » s’écrit A, M, parce qu’il y a un B juste après.")]},{id:"beaucoup",text:"beaucoup",sentence:"J’aime beaucoup les gâteaux.",hints:[c("Le son [o] s’écrit eau.","Le son « o » s’écrit avec trois lettres : E, A, U."),c("Le son [ou] s’écrit ou.","Le son « ou » s’écrit O, U."),...C("p",["p","t","s"])]},{id:"bien",text:"bien",sentence:"Tu as bien travaillé.",hints:[c("À la fin, on entend [in] : ça s’écrit i, e, n.","À la fin, on entend « iin » : ça s’écrit I, E, N.")]},{id:"jardin",text:"jardin",sentence:"Les fleurs poussent dans le jardin.",hints:[c("À la fin, le son [in] s’écrit in.","À la fin, le son « in » s’écrit I, N.")]},{id:"cadeau",text:"cadeau",sentence:"J’ai reçu un cadeau.",hints:[c("Au début, le son [k] s’écrit c.","Au début, le son « keu » s’écrit avec la lettre C."),c("À la fin, le son [o] s’écrit eau.","À la fin, le son « o » s’écrit avec trois lettres : E, A, U.")]},{id:"dessus",text:"dessus",sentence:"Le chat monte dessus.",hints:[c("Au milieu, le son [s] s’écrit avec deux s.","Au milieu, le son « sss » s’écrit avec deux lettres S."),...C("s",["s","t","x"])]},{id:"dehors",text:"dehors",sentence:"On joue dehors.",hints:[c("Il y a deux lettres muettes : une au milieu du mot, une à la fin.","Il y a deux lettres muettes, qu’on n’entend pas : une au milieu du mot, et une à la fin."),c("Au milieu, la lettre muette est h.","Au milieu, c’est la lettre H."),c("À la fin, la lettre muette est s.","À la fin, c’est la lettre S.")]},{id:"devant",text:"devant",sentence:"Je me mets devant la porte.",hints:[c("Le son [an] s’écrit an.","Le son « an » s’écrit A, N."),...C("t",["t","d","s"])]}]},{id:"d8",number:8,title:"Sons [d] et [t]",titleSpeech:"les sons « de » et « te »",text:"[Sur la Terre] [dans la nature], [dehors], le chat [attrape] les souris. Jules [demande] : J’ai trente-deux [dents] ?",words:[{id:"attraper",text:"attraper",sentence:"Le chat veut attraper la souris.",hints:[c("Il y a une lettre double.","Il y a une lettre double : deux fois la même lettre."),c("La lettre double est t : on écrit tt.","La lettre double, c’est le T : on écrit deux T."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"lunettes",text:"lunettes",sentence:"Je mets mes lunettes pour lire.",hints:[c("Il y a une lettre double.","Il y a une lettre double : deux fois la même lettre."),c("La lettre double est t : on écrit tt.","La lettre double, c’est le T : on écrit deux T."),...C("s",["s","t","x"])]},{id:"dent",text:"dent",sentence:"J’ai mal à une dent.",hints:[c("Le son [an] s’écrit en.","Le son « an » s’écrit E, N."),...C("t",["t","d","s"])]},{id:"terre",text:"terre",sentence:"Le ver de terre vit dans la terre.",hints:[c("Il y a une lettre double.","Il y a une lettre double : deux fois la même lettre."),c("La lettre double est r : on écrit rr.","La lettre double, c’est le R : on écrit deux R."),c("Le mot finit par un e qu’on n’entend pas.","Le mot finit par la lettre E, qu’on n’entend pas.")]},{id:"dehors",text:"dehors",sentence:"Le chat joue dehors.",hints:[c("Il y a deux lettres muettes : une au milieu du mot, une à la fin.","Il y a deux lettres muettes, qu’on n’entend pas : une au milieu du mot, et une à la fin."),c("Au milieu, la lettre muette est h.","Au milieu, c’est la lettre H."),c("À la fin, la lettre muette est s.","À la fin, c’est la lettre S.")]},{id:"demander",text:"demander",sentence:"Jules va demander à sa maman.",hints:[c("Le son [an] s’écrit an.","Le son « an » s’écrit A, N."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]}]},{id:"d9",number:9,title:"Sons [p] et [b]",titleSpeech:"les sons « pe » et « be »",text:"Nous avons deux [bras]. [Pendant] le repas tu ne chantes pas, tu chantes [après]. Le chien [apporte une branche] [dans la chambre].",words:[{id:"bras",text:"bras",sentence:"Nous avons deux bras.",hints:C("s",["s","t","d"])},{id:"apporter",text:"apporter",sentence:"Le chien va apporter une branche.",hints:[c("Il y a une lettre double.","Il y a une lettre double : deux fois la même lettre."),c("La lettre double est p : on écrit pp.","La lettre double, c’est le P : on écrit deux P."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"apres",text:"après",sentence:"Tu chantes après le repas.",hints:[c("Le son [è] s’écrit è, avec un accent grave.","Le son « è » s’écrit avec la lettre E et un accent grave."),...C("s",["s","t","x"])]},{id:"pendant",text:"pendant",sentence:"Pendant le repas, on ne chante pas.",hints:[c("On entend deux fois [an], mais il s’écrit de deux façons.","On entend deux fois « an », mais il s’écrit de deux façons différentes."),c("Le premier [an] s’écrit en, le deuxième an.","Le premier « an » s’écrit E, N. Le deuxième s’écrit A, N."),...C("t",["t","d","s"])]},{id:"chambre",text:"chambre",sentence:"Le chien entre dans la chambre.",hints:[c("Au début, le son [ch] s’écrit ch.","Au début, le son « che » s’écrit avec deux lettres : C, H."),c("Le son [an] s’écrit am, car il y a un b juste après.","Le son « an » s’écrit A, M, parce qu’il y a un B juste après.")]},{id:"branche",text:"branche",sentence:"Le chien apporte une branche.",hints:[c("Le son [an] s’écrit an.","Le son « an » s’écrit A, N."),c("Le son [ch] s’écrit ch.","Le son « che » s’écrit avec deux lettres : C, H."),c("Le mot finit par un e qu’on n’entend pas.","Le mot finit par la lettre E, qu’on n’entend pas.")]}]},{id:"d10",number:10,title:"Son [é]",titleSpeech:"le son « é »",text:"Vous arrivez à l’école et [vous entrez] [dans la classe]. [Pour la journée], vous avez quatre [cahiers] dans votre sac mais [pas de téléphone].",words:[{id:"telephone",text:"téléphone",sentence:"Je n’ai pas de téléphone dans mon sac.",hints:[c("Les deux sons [é] s’écrivent é, avec un accent aigu.","Les deux sons « é » s’écrivent avec la lettre E et un accent aigu."),c("Le son [f] s’écrit ph.","Le son « fff » s’écrit avec deux lettres : P, H."),c("Le mot finit par un e qu’on n’entend pas.","Le mot finit par la lettre E, qu’on n’entend pas.")]},{id:"entrer",text:"entrer",sentence:"Vous allez entrer dans la classe.",hints:[c("Au début, le son [an] s’écrit en.","Au début, le son « an » s’écrit E, N."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"nez",text:"nez",sentence:"J’ai un nez au milieu du visage.",hints:[c("Le son [é] s’écrit avec deux lettres, sans accent.","Le son « é » s’écrit avec deux lettres, sans accent."),c("Le son [é] s’écrit ez.","Le son « é » s’écrit E, Z.")]},{id:"cahier",text:"cahier",sentence:"J’écris dans mon cahier.",hints:[...C("h",["h","s","t"],"au milieu du mot").slice(0,1),c("La lettre muette du milieu est h.","C’est la lettre H."),c("À la fin, le son [é] s’écrit er.","À la fin, le son « é » s’écrit E, R.")]},{id:"journee",text:"journée",sentence:"Pour la journée, j’ai mon sac.",hints:[c("Le son [ou] s’écrit ou.","Le son « ou » s’écrit O, U."),c("À la fin, le son [é] s’écrit é, avec un accent aigu.","À la fin, le son « é » s’écrit avec la lettre E et un accent aigu."),c("Après le é, il y a un e qu’on n’entend pas.","Après le É, il y a encore un E, qu’on n’entend pas.")]},{id:"annee",text:"année",sentence:"Bonne année !",hints:[c("Il y a une lettre double.","Il y a une lettre double : deux fois la même lettre."),c("La lettre double est n : on écrit nn.","La lettre double, c’est le N : on écrit deux N."),c("À la fin : é, puis un e qu’on n’entend pas.","À la fin, il y a É avec un accent aigu, puis un E qu’on n’entend pas.")]}]}];function at(e){return e.normalize("NFC").replace(/[’ʼ‘`´]/g,"'").replace(/[‐‑‒–]/g,"-").replace(/\s+/g," ").trim().toLocaleLowerCase("fr-FR")}function de(e){return Array.from(at(e))}function Ni(e,t){const r=de(t),n=de(e.join(""));if(n.length===0)return{kind:"empty"};let i=0;for(;i<n.length&&i<r.length&&n[i]===r[i];)i++;return i===n.length&&i===r.length?{kind:"correct"}:i===n.length?{kind:"missing",index:i}:i===r.length?{kind:"extra",index:i}:{kind:"wrongAt",index:i}}function ao(e,t){const r=Ni(e,t);return r.kind==="correct"?de(t).length:r.kind==="empty"?0:r.index}const F=e=>[e,e,e],oo={"d2/tout-a-coup":["tout[ ]à[ ]coup","tout [à] coup",...F("tou[t] à coup"),...F("tout à cou[p]")],"d2/ecouter":["[é]c[ou]ter","écout[er]"],"d2/beaucoup":["b[eau]coup","beau[cou]p",...F("beaucou[p]")],"d3/ballon":["ba[ll]on","ball[on]"],"d3/fleur":["fl[eu]r","fl[eu]r","fleu[r]"],"d3/arriver":["a[rr]iver","arriv[er]"],"d3/garcon":["gar[ç]on","garç[on]"],"d5/vacances":["vac[an]ces","vacan[ces]"],"d5/temps":["t[em]ps",...F("tem[ps]")],"d5/enfant":["[en]f[an]t",...F("enfan[t]")],"d5/parents":["par[en]ts",...F("paren[ts]")],"d6/chanter":["[ch][an]ter","chant[er]"],"d6/chercher":["[ch]er[ch]er","cherch[er]"],"d6/chaud":["[ch][au]d",...F("chau[d]")],"d6/chaude":["[ch][au]de","chau[de]"],"d7/anorak":["anora[k]","a[n]o[r]ak"],"d7/quand":["[qu]and","qu[an]d",...F("quan[d]")],"d7/quinze":["[qu]inze","qu[in][ze]"],"d7/quarante":["[qu]arante","quar[an][te]"],"d7-plus/tableaux":["tabl[eau]x",...F("tableau[x]")],"d7-plus/chambre":["[ch]ambre","ch[am]bre"],"d7-plus/beaucoup":["b[eau]coup","beauc[ou]p",...F("beaucou[p]")],"d7-plus/cadeau":["[c]adeau","cad[eau]"],"d7-plus/dessus":["de[ss]us",...F("dessu[s]")],"d7-plus/dehors":["de[h]or[s]","de[h]ors","dehor[s]"],"d7-plus/devant":["dev[an]t",...F("devan[t]")],"d8/attraper":["a[tt]raper","a[tt]raper","attrap[er]"],"d8/lunettes":["lune[tt]es","lune[tt]es",...F("lunette[s]")],"d8/dent":["d[en]t",...F("den[t]")],"d8/terre":["te[rr]e","te[rr]e","terr[e]"],"d8/dehors":["de[h]or[s]","de[h]ors","dehor[s]"],"d8/demander":["dem[an]der","demand[er]"],"d9/apporter":["a[pp]orter","a[pp]orter","apport[er]"],"d9/apres":["apr[è]s",...F("aprè[s]")],"d9/pendant":["p[en]d[an]t","p[en]d[an]t",...F("pendan[t]")],"d9/chambre":["[ch]ambre","ch[am]bre"],"d9/branche":["br[an]che","bran[ch]e","branch[e]"],"d10/telephone":["t[é]l[é]phone","télé[ph]one","téléphon[e]"],"d10/entrer":["[en]trer","entr[er]"],"d10/nez":["n[ez]","n[ez]"],"d10/cahier":["ca[h]ier","ca[h]ier","cahi[er]"],"d10/journee":["j[ou]rnée","journ[é]e","journé[e]"],"d10/annee":["a[nn]ée","a[nn]ée","ann[ée]"]};function uo(e){let t="";const r=[];let n=!1;for(const i of Array.from(e))i==="["?n=!0:i==="]"?n=!1:(n&&r.push(Array.from(t).length),t+=i);return{text:t,positions:r}}const lo=(e,t)=>e.length===t.length&&e.every((r,n)=>r.text===t[n].text);function co(e){const t=e.hints??[],r=t.map(()=>null);for(const n of st)for(const i of n.words){const s=oo[`${n.id}/${i.id}`];if(!s||i.text!==e.text||!lo(i.hints??[],t)||s.length!==t.length)continue;const a=s.map(uo);return a.some(o=>o.text!==e.text)?r:a.map(o=>o.positions)}return r}function mo(e,t){const r=de(e.join("")),n=de(t),i=r.length,s=n.length,a=Array.from({length:i+1},()=>new Array(s+1).fill(0));for(let g=i;g>=0;g--)for(let h=s;h>=0;h--)g===i?a[g][h]=s-h:h===s?a[g][h]=i-g:a[g][h]=Math.min(a[g+1][h+1]+(r[g]===n[h]?0:1),a[g+1][h]+1,a[g][h+1]+1);const o=new Array(s).fill(!1),u=new Set;let l=0,m=0;for(;l<i||m<s;)l<i&&m<s&&a[l][m]===a[l+1][m+1]+(r[l]===n[m]?0:1)?(o[m]=r[l]===n[m],l++,m++):l<i&&a[l][m]===a[l+1][m]+1?(u.add(m-1),u.add(m),l++):m++;const d=new Set;return o.forEach((g,h)=>{g&&!u.has(h)&&d.add(h)}),d}function po(e,t,r){const n=e.hints??[],i=co(e),s=[];for(let l=0;l<n.length;l++){const m=l>0&&i[l]!==null&&JSON.stringify(i[l])===JSON.stringify(i[l-1]);s.push(m?s[l-1]:l)}const a=[];for(let l=0;l<n.length;l++)t.includes(l)||a.some(m=>s[m]===s[l])||a.push(l);if(a.length===0)return null;const o=mo(r,e.text);return a.find(l=>{const m=i[l];return m===null||m.some(d=>!o.has(d))})??a[0]}function fo(){return{input:[],locked:0,errorIndex:null,showLength:!1,errors:0,hintsGiven:0,hintsUsed:[],lastAnswer:[],slowGiven:!1,revealed:0,located:!1,tryHelp:"none"}}function vo(e,t,r=40){return e.input.length>=r?e:{...e,input:[...e.input,t],errorIndex:null}}function go(e){return e.input.length<=e.locked?e:{...e,input:e.input.slice(0,-1),errorIndex:null}}function ho(e){return{...e,input:e.input.slice(0,e.locked),errorIndex:null}}function bo(e){return e.revealed>0?"revealed":e.hintsGiven>0||e.slowGiven?"hinted":e.located?"located":e.errors>0?"retry":"perfect"}function bn(e,t){const r=Math.max(e.locked,ao(e.input,t.text)),n=de(t.text);return{...e,locked:r,input:n.slice(0,r),showLength:!0}}function qo(e,t){return e.errors>0&&e.tryHelp==="none"&&e.locked<de(t.text).length}function xo(e,t){const r=wi(e,t);return{...r,attempt:{...r.attempt,tryHelp:"asked"}}}function wi(e,t){const r=bn(e,t),n=t.hints??[],i=e.input.length>e.locked?e.input:e.lastAnswer,s=r.hintsUsed??[],a=po(t,s,i);if(a!==null)return{attempt:{...r,hintsGiven:r.hintsGiven+1,hintsUsed:[...s,a],errorIndex:null},feedback:{type:"hint",line:"hintIntro",hint:n[a]}};if(n.length===0&&!r.slowGiven)return{attempt:{...r,slowGiven:!0,errorIndex:null},feedback:{type:"slow",line:"slowListen"}};const o=de(t.text),u=Math.min(o.length,r.locked+1),l=u>=o.length;return{attempt:{...r,locked:u,input:o.slice(0,u),revealed:r.revealed+1,errorIndex:null},feedback:{type:"reveal",line:l?"revealAll":"reveal",complete:l}}}function jo(e,t){const r=Ni(e.input,t.text);if(r.kind==="empty")return{attempt:e,feedback:{type:"empty",line:"emptyAnswer"}};if(r.kind==="correct"){const s=bo(e),a=s==="perfect"||s==="retry"?"success":s==="revealed"?"successRevealed":"successAfterHelp";return{attempt:{...e,errorIndex:null},feedback:{type:"success",outcome:s,line:a}}}const n={...e,errors:e.errors+1,tryHelp:"none",lastAnswer:e.input};if(n.errors===1)return{attempt:n,feedback:{type:"retry",line:"error1"}};if(n.errors===2){const s=bn(n,t),a=r.index,o=r.kind==="missing"?"errorMissing":r.kind==="extra"?"errorExtra":a===0?"errorFirst":"errorAt";return{attempt:{...s,located:!0,errorIndex:r.kind==="extra"?null:a},feedback:{type:"locate",line:o,diagnosis:r}}}if(e.tryHelp==="asked")return{attempt:bn(n,t),feedback:{type:"retry",line:"error1"}};const i=wi(n,t);return{...i,attempt:{...i.attempt,tryHelp:"auto"}}}const Vo=e=>/^[^\s'’-]+$/.test(e.trim());function Eo(e,t,r={},n=0){const i=new Set,s=[];for(const o of e)if(!((t[o.id]??0)<2))for(const u of o.words){const l=u.text.trim();!Vo(l)||i.has(l)||(i.add(l),s.push({texte:l,surete:r[o.id]?.[u.id]??0}))}const a=new Map(fi(s.map(o=>o.texte),n,"mots-dictes").map((o,u)=>[o,u]));return s.sort((o,u)=>o.surete-u.surete||(a.get(o.texte)??0)-(a.get(u.texte)??0)).map(o=>o.texte)}function Ao(e){const t=at(e);for(const r of st)for(const n of r.words)if(at(n.text)===t)return n;throw new Error(`« ${e} » n'est pas un mot des dictées : l'enfant ne l'écrit pas (src/data/dictees.ts)`)}function Lo(e){const t=at(e);return st.flatMap(r=>r.words).find(r=>at(r.text)===t)??{id:`impose.${t}`,text:e}}function yo(e,t,r=0){return Eo(st,Object.fromEntries(st.map(n=>[n.id,3])),t,r)}const qn=["abcdefg","hijklmn","opqrstu","vwxyz"].map(e=>[...e]),Ii=[..."éèêàçù"],xn=[..."âîôûëïœ'-"],Po=new Set([...qn.flat(),...Ii,...xn]),Mo=new Set("aeiouyéèêëàâîïôûùœ");function Oo(e,t,r,n){const i=de(r.text),s=i.length,a=n?i:t.input,o=n||t.showLength?Math.max(s,a.length):a.length+1,u=Math.max(...Array.from({length:o},(l,m)=>a[m]??".").join("").split(" ").map(l=>l.length));e.style.setProperty("--n",String(Math.max(u,6))),e.classList.toggle("en-lignes",a.includes(" ")),e.replaceChildren(...Array.from({length:o},(l,m)=>{const d=w("span","case",a[m]===" "?"":a[m]??"");return a[m]===" "&&d.classList.add("vide"),n||m<t.locked?d.classList.add("juste"):m===t.errorIndex?d.classList.add("erreur"):m===a.length&&d.classList.add("suivante"),d})),e.setAttribute("aria-label",`Ta réponse : ${a.join("")}`)}function So(e,t,r){const n=gs[e.line],i=[["plume",n]];return e.type==="hint"&&i.push(["plume",e.hint.speech??e.hint.text]),e.type==="slow"&&i.push([r,`${t.say??t.text}.`]),{phrase:n,note:e.type==="hint"?e.hint.text:n,suite:i}}function To(e){const t=e.impose?Lo(e.mot):Ao(e.mot),r=de(t.text);let n=fo(),i=null,s=!1;return new Promise(a=>{const o=()=>{l.dire([e.qui,`Écris : ${t.say??t.text}.`])},u=L=>{removeEventListener("keydown",er),l.fermer(),a(L)},l=_s({titre:e.titre??"Écoute, puis écris le mot.",classe:"ecrire",dire:e.dire,arreter:()=>u(null),reentendre:o}),m=w("div","cases"),d=ce("⌫ Effacer",()=>{n=go(n),De()}),g=ce("Tout effacer",()=>{n=ho(n),De()}),h=ce("💡 Aide",()=>{const L=xo(n,t);n=L.attempt,Yn(L.feedback)},"aide"),V=ce("Valider",()=>{if(i)return u(i);const L=jo(n,t);n=L.attempt,Yn(L.feedback)},"vert"),G=w("div","annexe-boutons");G.append(d,g,h,V);const ae=w("div","ecrire-gauche"),je=w("div","touches");ae.append(m,G),l.corps.append(ae,je);function K(L){i||(n=vo(n,L),l.note(""),De())}function Je(L,oe=""){const Ce=w("div",`rangee ${oe}`);for(const ue of L){const ct=ce(ue===" "?"espace":ue,()=>K(ue),ue===" "?"espace":Mo.has(ue)?"voyelle":"");ct.dataset.lettre=ue,ue==="'"&&ct.setAttribute("aria-label","apostrophe"),ue==="-"&&ct.setAttribute("aria-label","trait d’union"),Ce.append(ct)}return Ce}function Zn(){const L=Je(qn[3]),oe=ce("â…",()=>{s=!s,Zn()},s?"plus ouvert":"plus");oe.setAttribute("aria-label","Autres signes"),L.append(oe),je.replaceChildren(...s?[Je(xn.slice(0,5),"accents"),Je(xn.slice(5),"accents")]:[...qn.slice(0,3).map(Ce=>Je(Ce))],L,Je([...Ii,...r.includes(" ")?[" "]:[]],"accents"))}function De(){Oo(m,n,t,!!i),d.disabled=g.disabled=!!i||n.input.length<=n.locked,h.hidden=!!i||!n.errors,h.disabled=!qo(n,t),i&&(V.textContent="Continuer ▶",d.hidden=g.hidden=!0,je.classList.add("fini"))}function Yn(L){const{phrase:oe,note:Ce,suite:ue}=So(L,t,e.qui);L.type==="success"?(i=L.outcome,l.note(oe)):(L.type!=="empty"&&ks(m),l.note(Ce)),De(),l.dire(...ue)}function er(L){if(L.ctrlKey||L.metaKey||L.altKey)return;const oe=L.key==="’"?"'":L.key.toLowerCase();if(L.key==="Backspace")d.disabled||d.click();else if(L.key==="Enter")V.click();else if(Po.has(oe)||oe===" "&&r.includes(" "))K(oe);else return;L.preventDefault()}addEventListener("keydown",er),Zn(),De(),l.dire(...e.avant?[[e.qui,e.avant]]:[],[e.qui,`Écris : ${t.say??t.text}.`])})}const Co=1;function No(){return{version:Co,parties:{},registre:{versees:[],parJour:{}},gains:{gemmes:0,coffres:0,objets:[]},ecartees:[]}}const _=e=>!!e&&typeof e=="object"&&!Array.isArray(e),Le=e=>Array.isArray(e)?e.filter(t=>typeof t=="string"):[],Ke=e=>typeof e=="number"&&Number.isFinite(e)&&e>0?Math.floor(e):0,wo=e=>typeof e=="string"||typeof e=="number"||typeof e=="boolean";function Ri(e){if(!_(e))return null;const t=e;if(typeof t.compagnon!="string"||typeof t.lieu!="string"||typeof t.moment!="string"||typeof t.jour!="number"||!Number.isInteger(t.jour)||t.jour<1||!_(t.faits)||!Object.values(t.faits).every(wo)||!Array.isArray(t.journal))return null;const r=o=>_(o)&&typeof o.jour=="number"&&typeof o.moment=="string"&&typeof o.source=="string"&&Array.isArray(o.evenements)&&Array.isArray(o.change)&&o.evenements.every(u=>_(u)&&typeof u.id=="string")&&o.change.every(_),n=[];for(const o of t.journal){if(!r(o))return null;n.push({...o,n:n.length+1})}const i=o=>_(o)?Object.fromEntries(Object.entries(o).filter(([,u])=>typeof u=="number")):{},s=t.enCours,a=_(s)&&typeof s.moment=="string"?{moment:s.moment,pas:Ke(s.pas),aides:Ke(s.aides),entree:r(s.entree)?{...s.entree,n:n.length+1}:{n:n.length+1,jour:t.jour,moment:t.moment,source:s.moment,evenements:[],change:[]},engage:s.engage===!0,..._(s.auto)&&typeof s.auto.avant=="string"?{auto:{avant:s.auto.avant,sansEffet:Le(s.auto.sansEffet)}}:{}}:null;return{compagnon:t.compagnon,graine:typeof t.graine=="number"?t.graine:1,jour:t.jour,moment:t.moment,lieu:t.lieu,faits:t.faits,depuis:i(t.depuis),sait:Le(t.sait),sacoche:Le(t.sacoche),mains:Le(t.mains),avec:typeof t.avec=="string"?t.avec:null,joues:i(t.joues),journal:n,textes:_(t.textes)?Object.fromEntries(Object.entries(t.textes).filter(([,o])=>typeof o=="string")):{},melanges:_(t.melanges)?Object.fromEntries(Object.entries(t.melanges).map(([o,u])=>[o,Le(u)])):{},enCours:a}}function Io(e){const t=No();if(!_(e))return e!=null&&t.ecartees.push(e),t;if(Array.isArray(e.ecartees)&&t.ecartees.push(...e.ecartees),_(e.parties))for(const[r,n]of Object.entries(e.parties)){const i=Ri(n);i&&i.compagnon===r?t.parties[r]=i:t.ecartees.push(n)}if(_(e.registre)&&(t.registre.versees=[...new Set(Le(e.registre.versees))],_(e.registre.parJour)))for(const[r,n]of Object.entries(e.registre.parJour))_(n)&&typeof n.jour=="string"&&(t.registre.parJour[r]={jour:n.jour,fois:Ke(n.fois)});return _(e.gains)&&(t.gains={gemmes:Ke(e.gains.gemmes),coffres:Ke(e.gains.coffres),objets:[...new Set(Le(e.gains.objets))]}),t}function Ro(){let e=null;try{e=parent!==window?parent.document.querySelector("#outils"):null}catch{}if(!e)return;const t=e,r=()=>{if(!t.offsetWidth)return;const n=t.offsetLeft+t.offsetWidth+8;document.documentElement.style.setProperty("--coin",`${n}px`),document.documentElement.style.setProperty("--coin-haut",`${innerHeight-t.offsetTop+8}px`)};new ResizeObserver(r).observe(t),addEventListener("resize",r),r()}const $o="plume.aventure.reprise.essai"+(ie===Se?"":"."+ie);$o.replace(".reprise.",".courrier.");const Qt=e=>!!e&&typeof e=="object"&&!Array.isArray(e),Uo=e=>Qt(e)&&Qt(e.etat)&&Qt(e.plus),$i=new URLSearchParams(location.hash.slice(1)),ke=$i.has("partie");ke&&(document.documentElement.classList.add("enchaine"),Ro());const _n=e=>{parent!==window&&parent.postMessage({plume:!0,...e},"*")};function Fo(e){_a(()=>_n({fin:!0,suite:e}))}function Bo(e=!1){return!ke||!$i.has("attendre")?Promise.resolve(null):new Promise(t=>{addEventListener("message",function r(n){const i=n.data;i?.go&&(removeEventListener("message",r),t(Uo(i.point)?i.point:null))}),_n({pret:!0,attendVu:e})})}function _o(e,t={}){e.enCours||_n({point:{etat:e,plus:t}})}function ko(e,t){const r=t&&Ri(t.etat);return r?vi(e,r).etat:null}function Jo(e,t,r,n){let i=t;for(let s=0;s<12;s++){i=xe(e,i,r);const a=_e(e,i,r)?.pas;if(!a||i.lieu!==t.lieu)return!1;if(a.t==="geste"||a.t==="choix")return!0;if(a.t!=="dit"||n?.(a.texte,a.cle))return!1}return!1}function Do(e,t,r,n,i={}){let s=t;for(let a=0;a<600;a++){if(n(s))return s;const o=_e(e,s,r);if(o){const u=o.pas.t==="geste"?o.pas.issues.filter(d=>d.aide).map(d=>d.id):[],l=i[o.moment.id],m=l&&o.reponses.includes(l)?l:o.reponses.find(d=>!u.includes(d));s=xe(e,s,r,o.pas.t==="geste"||o.pas.t==="choix"?m:void 0)}else s=Bn(e,s,r,zo(e,s,r))}throw new Error(`La fête n'avance plus : ${s.faits["fete.etape"]}, ${s.lieu}, ${s.moment}`)}const Go=pi.filter(e=>!e.auto&&(e.fois==="une"||["preparer-la-fete","partir-au-sommet","tout-est-pret"].includes(e.id))).map(e=>e.id);function Ho({faits:e}){return e["fete.etape"]==="preparatifs"?Number(e["fete.cartons"])<3?"village.poste":"village.place":e["fete.etape"]==="montee"?"village.place":e["fete.etape"]==="sommet"||e["fete.etape"]==="allumee"?"montagne.sommet":"village.poste"}function zo(e,t,r){const n=Fn(e,t,r);for(const a of Go){const o=n.find(u=>u.type==="jouer"&&u.moment===a);if(o)return o}const i=Ho(t);if(t.lieu!==i){const a=Qo(e,t,r,i);if(a)return a}const s=n.find(a=>a.type==="attendre")??n.find(a=>a.type==="dormir");if(!s)throw new Error(`Plus rien à faire : ${t.lieu} (${t.moment})`);return s}function Qo(e,t,r,n){const i=o=>Fn(e,{...t,lieu:o},r).flatMap(u=>u.type==="aller"?[u.vers]:[]),s=new Set([t.lieu]);let a=i(t.lieu).map(o=>({lieu:o,premier:o}));for(;a.length;){const o=a.find(u=>u.lieu===n);if(o)return{type:"aller",vers:o.premier};for(const u of a)s.add(u.lieu);a=a.flatMap(u=>i(u.lieu).filter(l=>!s.has(l)).map(l=>({lieu:l,premier:u.premier})))}return null}const Wo=`{
 "version": 1,
 "parties": {
  "owl": {
   "compagnon": "owl",
   "graine": 7,
   "jour": 3,
   "moment": "soir",
   "lieu": "montagne.observatoire",
   "faits": {
    "prologue": "fini",
    "pont.etat": "repare",
    "pont.planches": 5,
    "pile": 0,
    "pont.solidite": "forte",
    "passerelle": false,
    "barrage": "ouvert",
    "barrage.crans": 0,
    "riviere.voie": "augustin",
    "barrage.fagots": 0,
    "plan.morceaux": 0,
    "galerie.corde-guide": "absente",
    "radeau": "aucun",
    "radeau.troncs": 0,
    "radeau.attache": false,
    "bateau.navette": false,
    "bateau.conductrice": "aucune",
    "rosalie.a-retrouve-sa-recette": true,
    "capitaine.a-des-nouvelles": true,
    "plume.a-repare-le-pont": true,
    "plume.a-aide-firmin": false,
    "voisins.reconcilies": false,
    "plume.a-construit-le-radeau": false,
    "mamie.a-guide-plume": false,
    "perle.a-vu-ondine-naviguer": false,
    "perle.a-conduit-plume": false,
    "plume.a-prevenu-margot": true,
    "tempete.commencee": true,
    "tempete.passee": true,
    "tempete.veilles": 3,
    "tempete.plume": "aucun",
    "tempete.plume-a-aide.port": true,
    "tempete.plume-a-aide.boulangerie": true,
    "tempete.plume-a-aide.riviere": true,
    "tempete.place.rosalie": "aucun",
    "tempete.place.hector": "observatoire",
    "tempete.place.capitaine": "aucun",
    "tempete.place.ondine": "alpage",
    "tempete.place.perle": "aucun",
    "tempete.place.augustin": "aucun",
    "tempete.place.lola": "observatoire",
    "tempete.place.firmin": "aucun",
    "tempete.place.castors": "aucun",
    "tempete.place.ecureuils": "alpage",
    "tempete.bilan.port": "abime",
    "tempete.bilan.remise": "abime",
    "tempete.bilan.boulangerie": "abime",
    "tempete.bilan.riviere": "abime",
    "tempete.bilan.alpage": "protege",
    "tempete.bilan.observatoire": "protege",
    "tempete.voisins-ensemble": false,
    "tempete.loutres-ensemble": false,
    "riviere.sans-chenal": false,
    "enquete.ouverte": true,
    "enquete.pose.encre-violette": false,
    "enquete.pose.grosses-lettres": false,
    "enquete.pose.odeur-de-mure": false,
    "enquete.pose.tache-violette": false,
    "enquete.pose.porte-fermee": false,
    "enquete.pose.poeme-bleu": false,
    "enquete.pose.laine-violette": false,
    "enquete.pose.lettres-attachees": false,
    "enquete.pose.berenice-etoiles": false,
    "chevrette": "aucune",
    "fete.lumiere": "aucune",
    "fete.invite.gisele": false,
    "gisele.promet-le-lait": false,
    "rosalie.a-le-mot-de-gisele": false
   },
   "depuis": {
    "capitaine.a-des-nouvelles": 1,
    "rosalie.a-retrouve-sa-recette": 2,
    "prologue": 2,
    "riviere.voie": 2,
    "pile": 2,
    "pont.planches": 2,
    "pont.etat": 2,
    "pont.solidite": 2,
    "plume.a-repare-le-pont": 2,
    "plume.a-prevenu-margot": 2,
    "tempete.commencee": 2,
    "tempete.place.ecureuils": 2,
    "tempete.place.ondine": 2,
    "tempete.place.hector": 2,
    "tempete.place.lola": 2,
    "tempete.plume": 2,
    "tempete.plume-a-aide.port": 2,
    "tempete.veilles": 2,
    "tempete.plume-a-aide.boulangerie": 2,
    "tempete.plume-a-aide.riviere": 2,
    "tempete.bilan.port": 3,
    "tempete.bilan.remise": 3,
    "tempete.bilan.boulangerie": 3,
    "tempete.bilan.riviere": 3,
    "tempete.bilan.alpage": 3,
    "tempete.bilan.observatoire": 3,
    "tempete.passee": 3,
    "enquete.ouverte": 3
   },
   "sait": [
    "indice.encre-violette",
    "indice.grosses-lettres",
    "indices-de-margot.lus",
    "dispute.augustin-firmin",
    "piste.bateau-a-la-crique",
    "lentille.trouvee",
    "recette.a-inventer",
    "riviere.a-deborde",
    "chevres.a-l-abri",
    "lumiere.rose",
    "indice.porte-fermee"
   ],
   "sacoche": [
    "sacoche",
    "carnet-de-la-fete",
    "corde",
    "pomme",
    "lettre.gisele",
    "lettre.anatole",
    "lettre-violette-2"
   ],
   "mains": [],
   "avec": null,
   "joues": {
    "arrivee": 1,
    "la-sacoche": 1,
    "trier.l1": 1,
    "trier.l2": 1,
    "trier.l3": 1,
    "fin-du-tri": 1,
    "colis-de-milo": 1,
    "lettre-sous-le-banc": 1,
    "lettre-des-caisses": 1,
    "remettre.l7": 1,
    "lettre-du-filet": 1,
    "remettre.l8": 1,
    "lettre-de-la-fenetre": 1,
    "remettre.recette": 1,
    "lettre-du-tilleul": 1,
    "livrer.l1": 1,
    "livrer.l2": 1,
    "livrer.l3": 1,
    "livrer.l4": 1,
    "livrer.l5": 1,
    "fin-du-prologue": 1,
    "le-pont-emporte": 1,
    "lire-la-notice": 1,
    "prendre-une-planche": 5,
    "poser-une-planche": 5,
    "pont-repare": 1,
    "riviere-traversee": 1,
    "a-la-halte": 1,
    "le-barometre": 1,
    "retour-a-la-poste": 1,
    "le-quartier-general": 1,
    "placer.ecureuils": 1,
    "placer.ondine": 1,
    "placer.hector": 1,
    "placer.lola": 1,
    "partir-en-veille": 3,
    "veille.port": 1,
    "veille.boulangerie": 1,
    "veille.riviere": 1,
    "fin-de-la-nuit": 1,
    "le-matin-d-apres": 1,
    "matin.alpage.protege": 1,
    "matin.observatoire.protege": 1,
    "deuxieme-lettre-violette": 1,
    "lire-la-lettre-violette": 1,
    "le-tableau-d-enquete": 1,
    "la-halte-apres-la-tempete": 1,
    "deux-chemins": 1,
    "a-l-observatoire": 1
   },
   "journal": [
    {
     "n": 1,
     "jour": 1,
     "moment": "matin",
     "source": "arrivee",
     "evenements": [
      {
       "id": "arrivee"
      }
     ],
     "change": [
      {
       "sait": "indice.encre-violette"
      },
      {
       "sait": "indice.grosses-lettres"
      }
     ]
    },
    {
     "n": 2,
     "jour": 1,
     "moment": "matin",
     "source": "la-sacoche",
     "evenements": [
      {
       "id": "sacoche.recue"
      }
     ],
     "change": [
      {
       "donne": "sacoche"
      },
      {
       "donne": "carnet-de-la-fete"
      }
     ]
    },
    {
     "n": 3,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l1",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l1"
       }
      }
     ],
     "change": []
    },
    {
     "n": 4,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l2",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l2"
       }
      }
     ],
     "change": []
    },
    {
     "n": 5,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l3",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l3"
       }
      }
     ],
     "change": []
    },
    {
     "n": 6,
     "jour": 1,
     "moment": "matin",
     "source": "fin-du-tri",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l1"
      },
      {
       "donne": "lettre.l2"
      },
      {
       "donne": "lettre.l3"
      },
      {
       "sait": "indices-de-margot.lus"
      }
     ]
    },
    {
     "n": 7,
     "jour": 1,
     "moment": "matin",
     "source": "colis-de-milo",
     "evenements": [
      {
       "id": "colis.etiquete"
      }
     ],
     "change": []
    },
    {
     "n": 8,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-sous-le-banc",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l4"
      }
     ]
    },
    {
     "n": 9,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-des-caisses",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l7"
      }
     ]
    },
    {
     "n": 10,
     "jour": 1,
     "moment": "matin",
     "source": "remettre.l7",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l7",
        "habitant": "barnabe"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l7"
      }
     ]
    },
    {
     "n": 11,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-du-filet",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l8"
      }
     ]
    },
    {
     "n": 12,
     "jour": 1,
     "moment": "matin",
     "source": "remettre.l8",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l8",
        "habitant": "capitaine"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l8"
      },
      {
       "fait": "capitaine.a-des-nouvelles",
       "de": false,
       "a": true
      },
      {
       "donne": "corde"
      }
     ]
    },
    {
     "n": 13,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lettre-de-la-fenetre",
     "evenements": [],
     "change": [
      {
       "donne": "lettre-recette"
      }
     ]
    },
    {
     "n": 14,
     "jour": 2,
     "moment": "apres-midi",
     "source": "remettre.recette",
     "evenements": [
      {
       "id": "recette.rendue"
      },
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre-recette",
        "habitant": "rosalie"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre-recette"
      },
      {
       "fait": "rosalie.a-retrouve-sa-recette",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 15,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lettre-du-tilleul",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l5"
      }
     ]
    },
    {
     "n": 16,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l1",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l1",
        "habitant": "mila"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l1"
      },
      {
       "recompense": "merci.l1"
      }
     ]
    },
    {
     "n": 17,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l2",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l2",
        "habitant": "lucien"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l2"
      },
      {
       "recompense": "merci.l2"
      }
     ]
    },
    {
     "n": 18,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l3",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l3",
        "habitant": "hector"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l3"
      },
      {
       "recompense": "merci.l3"
      }
     ]
    },
    {
     "n": 19,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l4",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l4",
        "habitant": "milo"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l4"
      }
     ]
    },
    {
     "n": 20,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l5",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l5",
        "habitant": "lucie"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l5"
      },
      {
       "donne": "pomme"
      }
     ]
    },
    {
     "n": 21,
     "jour": 2,
     "moment": "apres-midi",
     "source": "fin-du-prologue",
     "evenements": [
      {
       "id": "prologue.fini",
       "public": true
      }
     ],
     "change": [
      {
       "recompense": "fin-du-prologue"
      },
      {
       "fait": "prologue",
       "de": "en-cours",
       "a": "fini"
      }
     ]
    },
    {
     "n": 22,
     "jour": 2,
     "moment": "apres-midi",
     "source": "le-pont-emporte",
     "evenements": [
      {
       "id": "pont.decouvert"
      }
     ],
     "change": [
      {
       "sait": "dispute.augustin-firmin"
      }
     ]
    },
    {
     "n": 23,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lire-la-notice",
     "evenements": [
      {
       "id": "notice.lue"
      }
     ],
     "change": [
      {
       "fait": "riviere.voie",
       "de": "aucune",
       "a": "augustin"
      }
     ]
    },
    {
     "n": 24,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 5,
       "a": 4
      }
     ]
    },
    {
     "n": 25,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 0,
       "a": 1
      }
     ]
    },
    {
     "n": 26,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 4,
       "a": 3
      }
     ]
    },
    {
     "n": 27,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 1,
       "a": 2
      }
     ]
    },
    {
     "n": 28,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 3,
       "a": 2
      }
     ]
    },
    {
     "n": 29,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 2,
       "a": 3
      }
     ]
    },
    {
     "n": 30,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 2,
       "a": 1
      }
     ]
    },
    {
     "n": 31,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 3,
       "a": 4
      }
     ]
    },
    {
     "n": 32,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 1,
       "a": 0
      }
     ]
    },
    {
     "n": 33,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 4,
       "a": 5
      }
     ]
    },
    {
     "n": 34,
     "jour": 2,
     "moment": "apres-midi",
     "source": "pont-repare",
     "evenements": [
      {
       "id": "pont.repare-par-plume",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "pont.etat",
       "de": "emporte",
       "a": "repare"
      },
      {
       "fait": "pont.solidite",
       "de": "aucune",
       "a": "forte"
      },
      {
       "fait": "plume.a-repare-le-pont",
       "de": false,
       "a": true
      },
      {
       "recompense": "pont-repare"
      }
     ]
    },
    {
     "n": 35,
     "jour": 2,
     "moment": "apres-midi",
     "source": "riviere-traversee",
     "evenements": [
      {
       "id": "riviere.traversee"
      }
     ],
     "change": []
    },
    {
     "n": 36,
     "jour": 2,
     "moment": "apres-midi",
     "source": "a-la-halte",
     "evenements": [
      {
       "id": "halte.atteinte",
       "public": true
      }
     ],
     "change": [
      {
       "donne": "lettre.gisele"
      },
      {
       "donne": "lettre.anatole"
      }
     ]
    },
    {
     "n": 37,
     "jour": 2,
     "moment": "soir",
     "source": "le-barometre",
     "evenements": [
      {
       "id": "tempete.annoncee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "plume.a-prevenu-margot",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 38,
     "jour": 2,
     "moment": "soir",
     "source": "retour-a-la-poste",
     "evenements": [
      {
       "id": "tempete.commencee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "tempete.commencee",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 39,
     "jour": 2,
     "moment": "soir",
     "source": "le-quartier-general",
     "evenements": [
      {
       "id": "tempete.qg"
      }
     ],
     "change": []
    },
    {
     "n": 40,
     "jour": 2,
     "moment": "soir",
     "source": "placer.ecureuils",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.ecureuils",
       "de": "aucun",
       "a": "alpage"
      }
     ]
    },
    {
     "n": 41,
     "jour": 2,
     "moment": "soir",
     "source": "placer.ondine",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.ondine",
       "de": "aucun",
       "a": "alpage"
      }
     ]
    },
    {
     "n": 42,
     "jour": 2,
     "moment": "soir",
     "source": "placer.hector",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.hector",
       "de": "aucun",
       "a": "observatoire"
      }
     ]
    },
    {
     "n": 43,
     "jour": 2,
     "moment": "soir",
     "source": "placer.lola",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.lola",
       "de": "aucun",
       "a": "observatoire"
      }
     ]
    },
    {
     "n": 44,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "port"
      }
     ]
    },
    {
     "n": 45,
     "jour": 2,
     "moment": "soir",
     "source": "veille.port",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "port"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.port",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 0,
       "a": 1
      },
      {
       "fait": "tempete.plume",
       "de": "port",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 46,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "boulangerie"
      }
     ]
    },
    {
     "n": 47,
     "jour": 2,
     "moment": "soir",
     "source": "veille.boulangerie",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "boulangerie"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.boulangerie",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 1,
       "a": 2
      },
      {
       "fait": "tempete.plume",
       "de": "boulangerie",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 48,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "riviere"
      }
     ]
    },
    {
     "n": 49,
     "jour": 2,
     "moment": "soir",
     "source": "veille.riviere",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "riviere"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.riviere",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 2,
       "a": 3
      },
      {
       "fait": "tempete.plume",
       "de": "riviere",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 50,
     "jour": 3,
     "moment": "matin",
     "source": "le-matin-d-apres",
     "evenements": [
      {
       "id": "tempete.passee",
       "public": true
      },
      {
       "id": "horloge.arretee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "tempete.bilan.port",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.remise",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.boulangerie",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.riviere",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.alpage",
       "de": "aucun",
       "a": "protege"
      },
      {
       "fait": "tempete.bilan.observatoire",
       "de": "aucun",
       "a": "protege"
      },
      {
       "sait": "piste.bateau-a-la-crique"
      },
      {
       "sait": "lentille.trouvee"
      },
      {
       "sait": "recette.a-inventer"
      },
      {
       "sait": "riviere.a-deborde"
      },
      {
       "sait": "chevres.a-l-abri"
      },
      {
       "sait": "lumiere.rose"
      },
      {
       "fait": "tempete.passee",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 51,
     "jour": 3,
     "moment": "matin",
     "source": "matin.alpage.protege",
     "evenements": [
      {
       "id": "tempete.trace",
       "avec": {
        "poste": "alpage",
        "etat": "protege"
       }
      }
     ],
     "change": []
    },
    {
     "n": 52,
     "jour": 3,
     "moment": "matin",
     "source": "matin.observatoire.protege",
     "evenements": [
      {
       "id": "tempete.trace",
       "avec": {
        "poste": "observatoire",
        "etat": "protege"
       }
      }
     ],
     "change": []
    },
    {
     "n": 53,
     "jour": 3,
     "moment": "matin",
     "source": "lire-la-lettre-violette",
     "evenements": [
      {
       "id": "lettre-violette.trouvee",
       "avec": {
        "numero": "2"
       }
      }
     ],
     "change": [
      {
       "donne": "lettre-violette-2"
      },
      {
       "sait": "indice.porte-fermee"
      }
     ]
    },
    {
     "n": 54,
     "jour": 3,
     "moment": "matin",
     "source": "le-tableau-d-enquete",
     "evenements": [
      {
       "id": "enquete.ouverte",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "enquete.ouverte",
       "de": false,
       "a": true
      }
     ]
    }
   ],
   "textes": {
    "lettre-violette-1": "P1",
    "nom-sur-enveloppe/lettre.l1": "P1",
    "nom-sur-enveloppe/lettre.l2": "P1",
    "nom-sur-enveloppe/lettre.l3": "P1",
    "indices-de-margot": "P1",
    "nom-sur-enveloppe/lettre.l4": "P1",
    "nom-sur-enveloppe/lettre.l5": "P1",
    "notice-du-pont": "P1",
    "barometre": "P1",
    "lettre-violette-2": "P1",
    "mot-de-la-porte": "P1"
   },
   "melanges": {
    "tas-de-fagots": [
     "saule-3",
     "saule-2",
     "bouleau-1",
     "sureau-1",
     "saule-1",
     "sureau-2"
    ]
   },
   "enCours": {
    "moment": "reveiller-anatole",
    "pas": 2,
    "aides": 1,
    "entree": {
     "n": 55,
     "jour": 3,
     "moment": "soir",
     "source": "reveiller-anatole",
     "evenements": [],
     "change": []
    },
    "engage": false
   }
  },
  "dragon": {
   "compagnon": "dragon",
   "graine": 3,
   "jour": 3,
   "moment": "matin",
   "lieu": "montagne.alpage",
   "faits": {
    "prologue": "fini",
    "pont.etat": "repare",
    "pont.planches": 5,
    "pile": 0,
    "pont.solidite": "forte",
    "passerelle": false,
    "barrage": "ouvert",
    "barrage.crans": 0,
    "riviere.voie": "augustin",
    "barrage.fagots": 0,
    "plan.morceaux": 0,
    "galerie.corde-guide": "absente",
    "radeau": "aucun",
    "radeau.troncs": 0,
    "radeau.attache": false,
    "bateau.navette": false,
    "bateau.conductrice": "aucune",
    "rosalie.a-retrouve-sa-recette": true,
    "capitaine.a-des-nouvelles": true,
    "plume.a-repare-le-pont": true,
    "plume.a-aide-firmin": false,
    "voisins.reconcilies": false,
    "plume.a-construit-le-radeau": false,
    "mamie.a-guide-plume": false,
    "perle.a-vu-ondine-naviguer": false,
    "perle.a-conduit-plume": false,
    "plume.a-prevenu-margot": true,
    "tempete.commencee": true,
    "tempete.passee": true,
    "tempete.veilles": 3,
    "tempete.plume": "aucun",
    "tempete.plume-a-aide.port": true,
    "tempete.plume-a-aide.boulangerie": true,
    "tempete.plume-a-aide.riviere": true,
    "tempete.place.rosalie": "aucun",
    "tempete.place.hector": "aucun",
    "tempete.place.capitaine": "aucun",
    "tempete.place.ondine": "aucun",
    "tempete.place.perle": "aucun",
    "tempete.place.augustin": "aucun",
    "tempete.place.lola": "aucun",
    "tempete.place.firmin": "aucun",
    "tempete.place.castors": "aucun",
    "tempete.place.ecureuils": "aucun",
    "tempete.bilan.port": "abime",
    "tempete.bilan.remise": "abime",
    "tempete.bilan.boulangerie": "abime",
    "tempete.bilan.riviere": "abime",
    "tempete.bilan.alpage": "abime",
    "tempete.bilan.observatoire": "abime",
    "tempete.voisins-ensemble": false,
    "tempete.loutres-ensemble": false,
    "riviere.sans-chenal": false,
    "enquete.ouverte": true,
    "enquete.pose.encre-violette": false,
    "enquete.pose.grosses-lettres": false,
    "enquete.pose.odeur-de-mure": false,
    "enquete.pose.tache-violette": false,
    "enquete.pose.porte-fermee": false,
    "enquete.pose.poeme-bleu": false,
    "enquete.pose.laine-violette": false,
    "enquete.pose.lettres-attachees": false,
    "enquete.pose.berenice-etoiles": false,
    "chevrette": "aucune",
    "fete.lumiere": "aucune",
    "fete.invite.gisele": true,
    "gisele.promet-le-lait": false,
    "rosalie.a-le-mot-de-gisele": false
   },
   "depuis": {
    "capitaine.a-des-nouvelles": 1,
    "rosalie.a-retrouve-sa-recette": 2,
    "prologue": 2,
    "riviere.voie": 2,
    "pile": 2,
    "pont.planches": 2,
    "pont.etat": 2,
    "pont.solidite": 2,
    "plume.a-repare-le-pont": 2,
    "plume.a-prevenu-margot": 2,
    "tempete.commencee": 2,
    "tempete.plume": 2,
    "tempete.plume-a-aide.port": 2,
    "tempete.veilles": 2,
    "tempete.plume-a-aide.boulangerie": 2,
    "tempete.plume-a-aide.riviere": 2,
    "tempete.bilan.port": 3,
    "tempete.bilan.remise": 3,
    "tempete.bilan.boulangerie": 3,
    "tempete.bilan.riviere": 3,
    "tempete.bilan.alpage": 3,
    "tempete.bilan.observatoire": 3,
    "tempete.passee": 3,
    "enquete.ouverte": 3,
    "fete.invite.gisele": 3
   },
   "sait": [
    "indice.encre-violette",
    "indice.grosses-lettres",
    "indices-de-margot.lus",
    "dispute.augustin-firmin",
    "piste.bateau-a-la-crique",
    "lentille.trouvee",
    "recette.a-inventer",
    "riviere.a-deborde",
    "piste.chevrette",
    "eclats.guirlande",
    "indice.porte-fermee",
    "indice.laine-violette"
   ],
   "sacoche": [
    "sacoche",
    "carnet-de-la-fete",
    "corde",
    "pomme",
    "lettre.anatole",
    "lettre-violette-2"
   ],
   "mains": [],
   "avec": null,
   "joues": {
    "arrivee": 1,
    "la-sacoche": 1,
    "trier.l1": 1,
    "trier.l2": 1,
    "trier.l3": 1,
    "fin-du-tri": 1,
    "colis-de-milo": 1,
    "lettre-sous-le-banc": 1,
    "lettre-des-caisses": 1,
    "remettre.l7": 1,
    "lettre-du-filet": 1,
    "remettre.l8": 1,
    "lettre-de-la-fenetre": 1,
    "remettre.recette": 1,
    "lettre-du-tilleul": 1,
    "livrer.l1": 1,
    "livrer.l2": 1,
    "livrer.l3": 1,
    "livrer.l4": 1,
    "livrer.l5": 1,
    "fin-du-prologue": 1,
    "le-pont-emporte": 1,
    "lire-la-notice": 1,
    "prendre-une-planche": 5,
    "poser-une-planche": 5,
    "pont-repare": 1,
    "riviere-traversee": 1,
    "a-la-halte": 1,
    "le-barometre": 1,
    "retour-a-la-poste": 1,
    "le-quartier-general": 1,
    "partir-en-veille": 3,
    "veille.port": 1,
    "veille.boulangerie": 1,
    "veille.riviere": 1,
    "fin-de-la-nuit": 1,
    "le-matin-d-apres": 1,
    "matin.alpage.abime": 1,
    "matin.observatoire.abime": 1,
    "deuxieme-lettre-violette": 1,
    "lire-la-lettre-violette": 1,
    "le-tableau-d-enquete": 1,
    "la-halte-apres-la-tempete": 1,
    "deux-chemins": 1,
    "dans-les-murmures": 1,
    "a-l-alpage": 1,
    "livrer.gisele": 1
   },
   "journal": [
    {
     "n": 1,
     "jour": 1,
     "moment": "matin",
     "source": "arrivee",
     "evenements": [
      {
       "id": "arrivee"
      }
     ],
     "change": [
      {
       "sait": "indice.encre-violette"
      },
      {
       "sait": "indice.grosses-lettres"
      }
     ]
    },
    {
     "n": 2,
     "jour": 1,
     "moment": "matin",
     "source": "la-sacoche",
     "evenements": [
      {
       "id": "sacoche.recue"
      }
     ],
     "change": [
      {
       "donne": "sacoche"
      },
      {
       "donne": "carnet-de-la-fete"
      }
     ]
    },
    {
     "n": 3,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l1",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l1"
       }
      }
     ],
     "change": []
    },
    {
     "n": 4,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l2",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l2"
       }
      }
     ],
     "change": []
    },
    {
     "n": 5,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l3",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l3"
       }
      }
     ],
     "change": []
    },
    {
     "n": 6,
     "jour": 1,
     "moment": "matin",
     "source": "fin-du-tri",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l1"
      },
      {
       "donne": "lettre.l2"
      },
      {
       "donne": "lettre.l3"
      },
      {
       "sait": "indices-de-margot.lus"
      }
     ]
    },
    {
     "n": 7,
     "jour": 1,
     "moment": "matin",
     "source": "colis-de-milo",
     "evenements": [
      {
       "id": "colis.etiquete"
      }
     ],
     "change": []
    },
    {
     "n": 8,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-sous-le-banc",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l4"
      }
     ]
    },
    {
     "n": 9,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-des-caisses",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l7"
      }
     ]
    },
    {
     "n": 10,
     "jour": 1,
     "moment": "matin",
     "source": "remettre.l7",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l7",
        "habitant": "barnabe"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l7"
      }
     ]
    },
    {
     "n": 11,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-du-filet",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l8"
      }
     ]
    },
    {
     "n": 12,
     "jour": 1,
     "moment": "matin",
     "source": "remettre.l8",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l8",
        "habitant": "capitaine"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l8"
      },
      {
       "fait": "capitaine.a-des-nouvelles",
       "de": false,
       "a": true
      },
      {
       "donne": "corde"
      }
     ]
    },
    {
     "n": 13,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lettre-de-la-fenetre",
     "evenements": [],
     "change": [
      {
       "donne": "lettre-recette"
      }
     ]
    },
    {
     "n": 14,
     "jour": 2,
     "moment": "apres-midi",
     "source": "remettre.recette",
     "evenements": [
      {
       "id": "recette.rendue"
      },
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre-recette",
        "habitant": "rosalie"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre-recette"
      },
      {
       "fait": "rosalie.a-retrouve-sa-recette",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 15,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lettre-du-tilleul",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l5"
      }
     ]
    },
    {
     "n": 16,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l1",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l1",
        "habitant": "mila"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l1"
      },
      {
       "recompense": "merci.l1"
      }
     ]
    },
    {
     "n": 17,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l2",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l2",
        "habitant": "lucien"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l2"
      },
      {
       "recompense": "merci.l2"
      }
     ]
    },
    {
     "n": 18,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l3",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l3",
        "habitant": "hector"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l3"
      },
      {
       "recompense": "merci.l3"
      }
     ]
    },
    {
     "n": 19,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l4",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l4",
        "habitant": "milo"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l4"
      }
     ]
    },
    {
     "n": 20,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l5",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l5",
        "habitant": "lucie"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l5"
      },
      {
       "donne": "pomme"
      }
     ]
    },
    {
     "n": 21,
     "jour": 2,
     "moment": "apres-midi",
     "source": "fin-du-prologue",
     "evenements": [
      {
       "id": "prologue.fini",
       "public": true
      }
     ],
     "change": [
      {
       "recompense": "fin-du-prologue"
      },
      {
       "fait": "prologue",
       "de": "en-cours",
       "a": "fini"
      }
     ]
    },
    {
     "n": 22,
     "jour": 2,
     "moment": "apres-midi",
     "source": "le-pont-emporte",
     "evenements": [
      {
       "id": "pont.decouvert"
      }
     ],
     "change": [
      {
       "sait": "dispute.augustin-firmin"
      }
     ]
    },
    {
     "n": 23,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lire-la-notice",
     "evenements": [
      {
       "id": "notice.lue"
      }
     ],
     "change": [
      {
       "fait": "riviere.voie",
       "de": "aucune",
       "a": "augustin"
      }
     ]
    },
    {
     "n": 24,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 5,
       "a": 4
      }
     ]
    },
    {
     "n": 25,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 0,
       "a": 1
      }
     ]
    },
    {
     "n": 26,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 4,
       "a": 3
      }
     ]
    },
    {
     "n": 27,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 1,
       "a": 2
      }
     ]
    },
    {
     "n": 28,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 3,
       "a": 2
      }
     ]
    },
    {
     "n": 29,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 2,
       "a": 3
      }
     ]
    },
    {
     "n": 30,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 2,
       "a": 1
      }
     ]
    },
    {
     "n": 31,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 3,
       "a": 4
      }
     ]
    },
    {
     "n": 32,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 1,
       "a": 0
      }
     ]
    },
    {
     "n": 33,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 4,
       "a": 5
      }
     ]
    },
    {
     "n": 34,
     "jour": 2,
     "moment": "apres-midi",
     "source": "pont-repare",
     "evenements": [
      {
       "id": "pont.repare-par-plume",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "pont.etat",
       "de": "emporte",
       "a": "repare"
      },
      {
       "fait": "pont.solidite",
       "de": "aucune",
       "a": "forte"
      },
      {
       "fait": "plume.a-repare-le-pont",
       "de": false,
       "a": true
      },
      {
       "recompense": "pont-repare"
      }
     ]
    },
    {
     "n": 35,
     "jour": 2,
     "moment": "apres-midi",
     "source": "riviere-traversee",
     "evenements": [
      {
       "id": "riviere.traversee"
      }
     ],
     "change": []
    },
    {
     "n": 36,
     "jour": 2,
     "moment": "apres-midi",
     "source": "a-la-halte",
     "evenements": [
      {
       "id": "halte.atteinte",
       "public": true
      }
     ],
     "change": [
      {
       "donne": "lettre.gisele"
      },
      {
       "donne": "lettre.anatole"
      }
     ]
    },
    {
     "n": 37,
     "jour": 2,
     "moment": "soir",
     "source": "le-barometre",
     "evenements": [
      {
       "id": "tempete.annoncee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "plume.a-prevenu-margot",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 38,
     "jour": 2,
     "moment": "soir",
     "source": "retour-a-la-poste",
     "evenements": [
      {
       "id": "tempete.commencee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "tempete.commencee",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 39,
     "jour": 2,
     "moment": "soir",
     "source": "le-quartier-general",
     "evenements": [
      {
       "id": "tempete.qg"
      }
     ],
     "change": []
    },
    {
     "n": 40,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "port"
      }
     ]
    },
    {
     "n": 41,
     "jour": 2,
     "moment": "soir",
     "source": "veille.port",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "port"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.port",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 0,
       "a": 1
      },
      {
       "fait": "tempete.plume",
       "de": "port",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 42,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "boulangerie"
      }
     ]
    },
    {
     "n": 43,
     "jour": 2,
     "moment": "soir",
     "source": "veille.boulangerie",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "boulangerie"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.boulangerie",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 1,
       "a": 2
      },
      {
       "fait": "tempete.plume",
       "de": "boulangerie",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 44,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "riviere"
      }
     ]
    },
    {
     "n": 45,
     "jour": 2,
     "moment": "soir",
     "source": "veille.riviere",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "riviere"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.riviere",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 2,
       "a": 3
      },
      {
       "fait": "tempete.plume",
       "de": "riviere",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 46,
     "jour": 3,
     "moment": "matin",
     "source": "le-matin-d-apres",
     "evenements": [
      {
       "id": "tempete.passee",
       "public": true
      },
      {
       "id": "horloge.arretee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "tempete.bilan.port",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.remise",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.boulangerie",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.riviere",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.alpage",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.observatoire",
       "de": "aucun",
       "a": "abime"
      },
      {
       "sait": "piste.bateau-a-la-crique"
      },
      {
       "sait": "lentille.trouvee"
      },
      {
       "sait": "recette.a-inventer"
      },
      {
       "sait": "riviere.a-deborde"
      },
      {
       "sait": "piste.chevrette"
      },
      {
       "sait": "eclats.guirlande"
      },
      {
       "fait": "tempete.passee",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 47,
     "jour": 3,
     "moment": "matin",
     "source": "matin.alpage.abime",
     "evenements": [
      {
       "id": "tempete.trace",
       "avec": {
        "poste": "alpage",
        "etat": "abime"
       }
      }
     ],
     "change": []
    },
    {
     "n": 48,
     "jour": 3,
     "moment": "matin",
     "source": "matin.observatoire.abime",
     "evenements": [
      {
       "id": "tempete.trace",
       "avec": {
        "poste": "observatoire",
        "etat": "abime"
       }
      }
     ],
     "change": []
    },
    {
     "n": 49,
     "jour": 3,
     "moment": "matin",
     "source": "lire-la-lettre-violette",
     "evenements": [
      {
       "id": "lettre-violette.trouvee",
       "avec": {
        "numero": "2"
       }
      }
     ],
     "change": [
      {
       "donne": "lettre-violette-2"
      },
      {
       "sait": "indice.porte-fermee"
      }
     ]
    },
    {
     "n": 50,
     "jour": 3,
     "moment": "matin",
     "source": "le-tableau-d-enquete",
     "evenements": [
      {
       "id": "enquete.ouverte",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "enquete.ouverte",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 51,
     "jour": 3,
     "moment": "matin",
     "source": "dans-les-murmures",
     "evenements": [
      {
       "id": "pepin.entrevu"
      }
     ],
     "change": []
    },
    {
     "n": 52,
     "jour": 3,
     "moment": "matin",
     "source": "livrer.gisele",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.gisele",
        "habitant": "gisele"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.gisele"
      },
      {
       "fait": "fete.invite.gisele",
       "de": false,
       "a": true
      },
      {
       "sait": "indice.laine-violette"
      }
     ]
    }
   ],
   "textes": {
    "lettre-violette-1": "P1",
    "nom-sur-enveloppe/lettre.l1": "P1",
    "nom-sur-enveloppe/lettre.l2": "P1",
    "nom-sur-enveloppe/lettre.l3": "P1",
    "indices-de-margot": "P1",
    "nom-sur-enveloppe/lettre.l4": "P1",
    "nom-sur-enveloppe/lettre.l5": "P1",
    "notice-du-pont": "P1",
    "barometre": "P1",
    "lettre-violette-2": "P1"
   },
   "melanges": {
    "tas-de-fagots": [
     "saule-2",
     "bouleau-1",
     "saule-1",
     "sureau-1",
     "saule-3",
     "sureau-2"
    ]
   },
   "enCours": null
  },
  "robot": {
   "compagnon": "robot",
   "graine": 5,
   "jour": 4,
   "moment": "matin",
   "lieu": "village.poste",
   "faits": {
    "prologue": "fini",
    "pont.etat": "repare",
    "pont.planches": 5,
    "pile": 0,
    "pont.solidite": "forte",
    "passerelle": false,
    "barrage": "ouvert",
    "barrage.crans": 0,
    "riviere.voie": "augustin",
    "barrage.fagots": 0,
    "plan.morceaux": 0,
    "galerie.corde-guide": "absente",
    "radeau": "aucun",
    "radeau.troncs": 0,
    "radeau.attache": false,
    "bateau.navette": false,
    "bateau.conductrice": "aucune",
    "rosalie.a-retrouve-sa-recette": true,
    "capitaine.a-des-nouvelles": true,
    "plume.a-repare-le-pont": true,
    "plume.a-aide-firmin": false,
    "voisins.reconcilies": false,
    "plume.a-construit-le-radeau": false,
    "mamie.a-guide-plume": false,
    "perle.a-vu-ondine-naviguer": false,
    "perle.a-conduit-plume": false,
    "plume.a-prevenu-margot": true,
    "tempete.commencee": true,
    "tempete.passee": true,
    "tempete.veilles": 3,
    "tempete.plume": "aucun",
    "tempete.plume-a-aide.port": true,
    "tempete.plume-a-aide.boulangerie": true,
    "tempete.plume-a-aide.riviere": true,
    "tempete.place.rosalie": "aucun",
    "tempete.place.hector": "observatoire",
    "tempete.place.capitaine": "aucun",
    "tempete.place.ondine": "alpage",
    "tempete.place.perle": "aucun",
    "tempete.place.augustin": "aucun",
    "tempete.place.lola": "observatoire",
    "tempete.place.firmin": "aucun",
    "tempete.place.castors": "aucun",
    "tempete.place.ecureuils": "alpage",
    "tempete.bilan.port": "abime",
    "tempete.bilan.remise": "abime",
    "tempete.bilan.boulangerie": "abime",
    "tempete.bilan.riviere": "abime",
    "tempete.bilan.alpage": "protege",
    "tempete.bilan.observatoire": "protege",
    "tempete.voisins-ensemble": false,
    "tempete.loutres-ensemble": false,
    "riviere.sans-chenal": false,
    "enquete.ouverte": true,
    "enquete.pose.encre-violette": false,
    "enquete.pose.grosses-lettres": false,
    "enquete.pose.odeur-de-mure": false,
    "enquete.pose.tache-violette": false,
    "enquete.pose.porte-fermee": false,
    "enquete.pose.poeme-bleu": false,
    "enquete.pose.laine-violette": true,
    "enquete.pose.lettres-attachees": false,
    "enquete.pose.berenice-etoiles": false,
    "chevrette": "aucune",
    "fete.lumiere": "rose",
    "fete.invite.gisele": true,
    "gisele.promet-le-lait": true,
    "rosalie.a-le-mot-de-gisele": false
   },
   "depuis": {
    "capitaine.a-des-nouvelles": 1,
    "rosalie.a-retrouve-sa-recette": 2,
    "prologue": 2,
    "riviere.voie": 2,
    "pile": 2,
    "pont.planches": 2,
    "pont.etat": 2,
    "pont.solidite": 2,
    "plume.a-repare-le-pont": 2,
    "plume.a-prevenu-margot": 2,
    "tempete.commencee": 2,
    "tempete.place.ecureuils": 2,
    "tempete.place.ondine": 2,
    "tempete.place.hector": 2,
    "tempete.place.lola": 2,
    "tempete.plume": 2,
    "tempete.plume-a-aide.port": 2,
    "tempete.veilles": 2,
    "tempete.plume-a-aide.boulangerie": 2,
    "tempete.plume-a-aide.riviere": 2,
    "tempete.bilan.port": 3,
    "tempete.bilan.remise": 3,
    "tempete.bilan.boulangerie": 3,
    "tempete.bilan.riviere": 3,
    "tempete.bilan.alpage": 3,
    "tempete.bilan.observatoire": 3,
    "tempete.passee": 3,
    "enquete.ouverte": 3,
    "fete.invite.gisele": 3,
    "gisele.promet-le-lait": 3,
    "fete.lumiere": 3,
    "enquete.pose.laine-violette": 4
   },
   "sait": [
    "indice.encre-violette",
    "indice.grosses-lettres",
    "indices-de-margot.lus",
    "dispute.augustin-firmin",
    "piste.bateau-a-la-crique",
    "lentille.trouvee",
    "recette.a-inventer",
    "riviere.a-deborde",
    "chevres.a-l-abri",
    "lumiere.rose",
    "indice.porte-fermee",
    "indice.laine-violette",
    "indice.lettres-attachees",
    "lanterne.vue-de-pres",
    "indice.berenice-etoiles"
   ],
   "sacoche": [
    "sacoche",
    "carnet-de-la-fete",
    "corde",
    "pomme",
    "lettre-violette-2",
    "mot-de-gisele"
   ],
   "mains": [],
   "avec": null,
   "joues": {
    "arrivee": 1,
    "la-sacoche": 1,
    "trier.l1": 1,
    "trier.l2": 1,
    "trier.l3": 1,
    "fin-du-tri": 1,
    "colis-de-milo": 1,
    "lettre-sous-le-banc": 1,
    "lettre-des-caisses": 1,
    "remettre.l7": 1,
    "lettre-du-filet": 1,
    "remettre.l8": 1,
    "lettre-de-la-fenetre": 1,
    "remettre.recette": 1,
    "lettre-du-tilleul": 1,
    "livrer.l1": 1,
    "livrer.l2": 1,
    "livrer.l3": 1,
    "livrer.l4": 1,
    "livrer.l5": 1,
    "fin-du-prologue": 1,
    "le-pont-emporte": 1,
    "lire-la-notice": 1,
    "prendre-une-planche": 5,
    "poser-une-planche": 5,
    "pont-repare": 1,
    "riviere-traversee": 1,
    "a-la-halte": 1,
    "le-barometre": 1,
    "retour-a-la-poste": 1,
    "le-quartier-general": 1,
    "placer.ecureuils": 1,
    "placer.ondine": 1,
    "placer.hector": 1,
    "placer.lola": 1,
    "partir-en-veille": 3,
    "veille.port": 1,
    "veille.boulangerie": 1,
    "veille.riviere": 1,
    "fin-de-la-nuit": 1,
    "le-matin-d-apres": 1,
    "matin.alpage.protege": 1,
    "matin.observatoire.protege": 1,
    "deuxieme-lettre-violette": 1,
    "lire-la-lettre-violette": 1,
    "le-tableau-d-enquete": 1,
    "la-halte-apres-la-tempete": 1,
    "deux-chemins": 1,
    "dans-les-murmures": 1,
    "a-l-alpage": 1,
    "livrer.gisele": 1,
    "mot-de-gisele": 1,
    "a-l-observatoire": 1,
    "reveiller-anatole": 1,
    "anatole-se-reveille": 1,
    "livrer.anatole": 1,
    "au-telescope": 1,
    "retour-de-la-montagne": 1,
    "de-retour-a-la-poste": 1,
    "au-tableau.laine-violette": 1
   },
   "journal": [
    {
     "n": 1,
     "jour": 1,
     "moment": "matin",
     "source": "arrivee",
     "evenements": [
      {
       "id": "arrivee"
      }
     ],
     "change": [
      {
       "sait": "indice.encre-violette"
      },
      {
       "sait": "indice.grosses-lettres"
      }
     ]
    },
    {
     "n": 2,
     "jour": 1,
     "moment": "matin",
     "source": "la-sacoche",
     "evenements": [
      {
       "id": "sacoche.recue"
      }
     ],
     "change": [
      {
       "donne": "sacoche"
      },
      {
       "donne": "carnet-de-la-fete"
      }
     ]
    },
    {
     "n": 3,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l1",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l1"
       }
      }
     ],
     "change": []
    },
    {
     "n": 4,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l2",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l2"
       }
      }
     ],
     "change": []
    },
    {
     "n": 5,
     "jour": 1,
     "moment": "matin",
     "source": "trier.l3",
     "evenements": [
      {
       "id": "lettre.triee",
       "avec": {
        "lettre": "lettre.l3"
       }
      }
     ],
     "change": []
    },
    {
     "n": 6,
     "jour": 1,
     "moment": "matin",
     "source": "fin-du-tri",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l1"
      },
      {
       "donne": "lettre.l2"
      },
      {
       "donne": "lettre.l3"
      },
      {
       "sait": "indices-de-margot.lus"
      }
     ]
    },
    {
     "n": 7,
     "jour": 1,
     "moment": "matin",
     "source": "colis-de-milo",
     "evenements": [
      {
       "id": "colis.etiquete"
      }
     ],
     "change": []
    },
    {
     "n": 8,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-sous-le-banc",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l4"
      }
     ]
    },
    {
     "n": 9,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-des-caisses",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l7"
      }
     ]
    },
    {
     "n": 10,
     "jour": 1,
     "moment": "matin",
     "source": "remettre.l7",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l7",
        "habitant": "barnabe"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l7"
      }
     ]
    },
    {
     "n": 11,
     "jour": 1,
     "moment": "matin",
     "source": "lettre-du-filet",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l8"
      }
     ]
    },
    {
     "n": 12,
     "jour": 1,
     "moment": "matin",
     "source": "remettre.l8",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l8",
        "habitant": "capitaine"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l8"
      },
      {
       "fait": "capitaine.a-des-nouvelles",
       "de": false,
       "a": true
      },
      {
       "donne": "corde"
      }
     ]
    },
    {
     "n": 13,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lettre-de-la-fenetre",
     "evenements": [],
     "change": [
      {
       "donne": "lettre-recette"
      }
     ]
    },
    {
     "n": 14,
     "jour": 2,
     "moment": "apres-midi",
     "source": "remettre.recette",
     "evenements": [
      {
       "id": "recette.rendue"
      },
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre-recette",
        "habitant": "rosalie"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre-recette"
      },
      {
       "fait": "rosalie.a-retrouve-sa-recette",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 15,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lettre-du-tilleul",
     "evenements": [],
     "change": [
      {
       "donne": "lettre.l5"
      }
     ]
    },
    {
     "n": 16,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l1",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l1",
        "habitant": "mila"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l1"
      },
      {
       "recompense": "merci.l1"
      }
     ]
    },
    {
     "n": 17,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l2",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l2",
        "habitant": "lucien"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l2"
      },
      {
       "recompense": "merci.l2"
      }
     ]
    },
    {
     "n": 18,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l3",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l3",
        "habitant": "hector"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l3"
      },
      {
       "recompense": "merci.l3"
      }
     ]
    },
    {
     "n": 19,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l4",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l4",
        "habitant": "milo"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l4"
      }
     ]
    },
    {
     "n": 20,
     "jour": 2,
     "moment": "apres-midi",
     "source": "livrer.l5",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.l5",
        "habitant": "lucie"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.l5"
      },
      {
       "donne": "pomme"
      }
     ]
    },
    {
     "n": 21,
     "jour": 2,
     "moment": "apres-midi",
     "source": "fin-du-prologue",
     "evenements": [
      {
       "id": "prologue.fini",
       "public": true
      }
     ],
     "change": [
      {
       "recompense": "fin-du-prologue"
      },
      {
       "fait": "prologue",
       "de": "en-cours",
       "a": "fini"
      }
     ]
    },
    {
     "n": 22,
     "jour": 2,
     "moment": "apres-midi",
     "source": "le-pont-emporte",
     "evenements": [
      {
       "id": "pont.decouvert"
      }
     ],
     "change": [
      {
       "sait": "dispute.augustin-firmin"
      }
     ]
    },
    {
     "n": 23,
     "jour": 2,
     "moment": "apres-midi",
     "source": "lire-la-notice",
     "evenements": [
      {
       "id": "notice.lue"
      }
     ],
     "change": [
      {
       "fait": "riviere.voie",
       "de": "aucune",
       "a": "augustin"
      }
     ]
    },
    {
     "n": 24,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 5,
       "a": 4
      }
     ]
    },
    {
     "n": 25,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 0,
       "a": 1
      }
     ]
    },
    {
     "n": 26,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 4,
       "a": 3
      }
     ]
    },
    {
     "n": 27,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 1,
       "a": 2
      }
     ]
    },
    {
     "n": 28,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 3,
       "a": 2
      }
     ]
    },
    {
     "n": 29,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 2,
       "a": 3
      }
     ]
    },
    {
     "n": 30,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 2,
       "a": 1
      }
     ]
    },
    {
     "n": 31,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 3,
       "a": 4
      }
     ]
    },
    {
     "n": 32,
     "jour": 2,
     "moment": "apres-midi",
     "source": "prendre-une-planche",
     "evenements": [],
     "change": [
      {
       "fait": "pile",
       "de": 1,
       "a": 0
      }
     ]
    },
    {
     "n": 33,
     "jour": 2,
     "moment": "apres-midi",
     "source": "poser-une-planche",
     "evenements": [
      {
       "id": "planche.posee"
      }
     ],
     "change": [
      {
       "fait": "pont.planches",
       "de": 4,
       "a": 5
      }
     ]
    },
    {
     "n": 34,
     "jour": 2,
     "moment": "apres-midi",
     "source": "pont-repare",
     "evenements": [
      {
       "id": "pont.repare-par-plume",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "pont.etat",
       "de": "emporte",
       "a": "repare"
      },
      {
       "fait": "pont.solidite",
       "de": "aucune",
       "a": "forte"
      },
      {
       "fait": "plume.a-repare-le-pont",
       "de": false,
       "a": true
      },
      {
       "recompense": "pont-repare"
      }
     ]
    },
    {
     "n": 35,
     "jour": 2,
     "moment": "apres-midi",
     "source": "riviere-traversee",
     "evenements": [
      {
       "id": "riviere.traversee"
      }
     ],
     "change": []
    },
    {
     "n": 36,
     "jour": 2,
     "moment": "apres-midi",
     "source": "a-la-halte",
     "evenements": [
      {
       "id": "halte.atteinte",
       "public": true
      }
     ],
     "change": [
      {
       "donne": "lettre.gisele"
      },
      {
       "donne": "lettre.anatole"
      }
     ]
    },
    {
     "n": 37,
     "jour": 2,
     "moment": "soir",
     "source": "le-barometre",
     "evenements": [
      {
       "id": "tempete.annoncee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "plume.a-prevenu-margot",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 38,
     "jour": 2,
     "moment": "soir",
     "source": "retour-a-la-poste",
     "evenements": [
      {
       "id": "tempete.commencee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "tempete.commencee",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 39,
     "jour": 2,
     "moment": "soir",
     "source": "le-quartier-general",
     "evenements": [
      {
       "id": "tempete.qg"
      }
     ],
     "change": []
    },
    {
     "n": 40,
     "jour": 2,
     "moment": "soir",
     "source": "placer.ecureuils",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.ecureuils",
       "de": "aucun",
       "a": "alpage"
      }
     ]
    },
    {
     "n": 41,
     "jour": 2,
     "moment": "soir",
     "source": "placer.ondine",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.ondine",
       "de": "aucun",
       "a": "alpage"
      }
     ]
    },
    {
     "n": 42,
     "jour": 2,
     "moment": "soir",
     "source": "placer.hector",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.hector",
       "de": "aucun",
       "a": "observatoire"
      }
     ]
    },
    {
     "n": 43,
     "jour": 2,
     "moment": "soir",
     "source": "placer.lola",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.place.lola",
       "de": "aucun",
       "a": "observatoire"
      }
     ]
    },
    {
     "n": 44,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "port"
      }
     ]
    },
    {
     "n": 45,
     "jour": 2,
     "moment": "soir",
     "source": "veille.port",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "port"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.port",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 0,
       "a": 1
      },
      {
       "fait": "tempete.plume",
       "de": "port",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 46,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "boulangerie"
      }
     ]
    },
    {
     "n": 47,
     "jour": 2,
     "moment": "soir",
     "source": "veille.boulangerie",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "boulangerie"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.boulangerie",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 1,
       "a": 2
      },
      {
       "fait": "tempete.plume",
       "de": "boulangerie",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 48,
     "jour": 2,
     "moment": "soir",
     "source": "partir-en-veille",
     "evenements": [],
     "change": [
      {
       "fait": "tempete.plume",
       "de": "aucun",
       "a": "riviere"
      }
     ]
    },
    {
     "n": 49,
     "jour": 2,
     "moment": "soir",
     "source": "veille.riviere",
     "evenements": [
      {
       "id": "tempete.veille",
       "avec": {
        "poste": "riviere"
       }
      }
     ],
     "change": [
      {
       "fait": "tempete.plume-a-aide.riviere",
       "de": false,
       "a": true
      },
      {
       "fait": "tempete.veilles",
       "de": 2,
       "a": 3
      },
      {
       "fait": "tempete.plume",
       "de": "riviere",
       "a": "aucun"
      }
     ]
    },
    {
     "n": 50,
     "jour": 3,
     "moment": "matin",
     "source": "le-matin-d-apres",
     "evenements": [
      {
       "id": "tempete.passee",
       "public": true
      },
      {
       "id": "horloge.arretee",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "tempete.bilan.port",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.remise",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.boulangerie",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.riviere",
       "de": "aucun",
       "a": "abime"
      },
      {
       "fait": "tempete.bilan.alpage",
       "de": "aucun",
       "a": "protege"
      },
      {
       "fait": "tempete.bilan.observatoire",
       "de": "aucun",
       "a": "protege"
      },
      {
       "sait": "piste.bateau-a-la-crique"
      },
      {
       "sait": "lentille.trouvee"
      },
      {
       "sait": "recette.a-inventer"
      },
      {
       "sait": "riviere.a-deborde"
      },
      {
       "sait": "chevres.a-l-abri"
      },
      {
       "sait": "lumiere.rose"
      },
      {
       "fait": "tempete.passee",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 51,
     "jour": 3,
     "moment": "matin",
     "source": "matin.alpage.protege",
     "evenements": [
      {
       "id": "tempete.trace",
       "avec": {
        "poste": "alpage",
        "etat": "protege"
       }
      }
     ],
     "change": []
    },
    {
     "n": 52,
     "jour": 3,
     "moment": "matin",
     "source": "matin.observatoire.protege",
     "evenements": [
      {
       "id": "tempete.trace",
       "avec": {
        "poste": "observatoire",
        "etat": "protege"
       }
      }
     ],
     "change": []
    },
    {
     "n": 53,
     "jour": 3,
     "moment": "matin",
     "source": "lire-la-lettre-violette",
     "evenements": [
      {
       "id": "lettre-violette.trouvee",
       "avec": {
        "numero": "2"
       }
      }
     ],
     "change": [
      {
       "donne": "lettre-violette-2"
      },
      {
       "sait": "indice.porte-fermee"
      }
     ]
    },
    {
     "n": 54,
     "jour": 3,
     "moment": "matin",
     "source": "le-tableau-d-enquete",
     "evenements": [
      {
       "id": "enquete.ouverte",
       "public": true
      }
     ],
     "change": [
      {
       "fait": "enquete.ouverte",
       "de": false,
       "a": true
      }
     ]
    },
    {
     "n": 55,
     "jour": 3,
     "moment": "matin",
     "source": "dans-les-murmures",
     "evenements": [
      {
       "id": "pepin.entrevu"
      }
     ],
     "change": []
    },
    {
     "n": 56,
     "jour": 3,
     "moment": "matin",
     "source": "livrer.gisele",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.gisele",
        "habitant": "gisele"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.gisele"
      },
      {
       "fait": "fete.invite.gisele",
       "de": false,
       "a": true
      },
      {
       "sait": "indice.laine-violette"
      }
     ]
    },
    {
     "n": 57,
     "jour": 3,
     "moment": "matin",
     "source": "mot-de-gisele",
     "evenements": [],
     "change": [
      {
       "donne": "mot-de-gisele"
      },
      {
       "fait": "gisele.promet-le-lait",
       "de": false,
       "a": true
      },
      {
       "sait": "indice.lettres-attachees"
      }
     ]
    },
    {
     "n": 58,
     "jour": 3,
     "moment": "soir",
     "source": "reveiller-anatole",
     "evenements": [
      {
       "id": "anatole.reveille"
      }
     ],
     "change": []
    },
    {
     "n": 59,
     "jour": 3,
     "moment": "soir",
     "source": "livrer.anatole",
     "evenements": [
      {
       "id": "lettre.livree",
       "avec": {
        "lettre": "lettre.anatole",
        "habitant": "anatole"
       }
      }
     ],
     "change": [
      {
       "retire": "lettre.anatole"
      }
     ]
    },
    {
     "n": 60,
     "jour": 3,
     "moment": "soir",
     "source": "au-telescope",
     "evenements": [
      {
       "id": "lanterne.vue-de-pres"
      }
     ],
     "change": [
      {
       "sait": "lanterne.vue-de-pres"
      },
      {
       "sait": "indice.berenice-etoiles"
      },
      {
       "fait": "fete.lumiere",
       "de": "aucune",
       "a": "rose"
      }
     ]
    },
    {
     "n": 61,
     "jour": 3,
     "moment": "soir",
     "source": "retour-de-la-montagne",
     "evenements": [
      {
       "id": "la-haut.fini",
       "public": true
      }
     ],
     "change": []
    },
    {
     "n": 62,
     "jour": 4,
     "moment": "matin",
     "source": "au-tableau.laine-violette",
     "evenements": [
      {
       "id": "indice.au-tableau",
       "avec": {
        "indice": "indice.laine-violette",
        "question": "qui"
       }
      }
     ],
     "change": [
      {
       "fait": "enquete.pose.laine-violette",
       "de": false,
       "a": true
      }
     ]
    }
   ],
   "textes": {
    "lettre-violette-1": "P1",
    "nom-sur-enveloppe/lettre.l1": "P1",
    "nom-sur-enveloppe/lettre.l2": "P1",
    "nom-sur-enveloppe/lettre.l3": "P1",
    "indices-de-margot": "P1",
    "nom-sur-enveloppe/lettre.l4": "P1",
    "nom-sur-enveloppe/lettre.l5": "P1",
    "notice-du-pont": "P1",
    "barometre": "P1",
    "lettre-violette-2": "P1",
    "mot-de-gisele": "P1",
    "mot-de-la-porte": "P1"
   },
   "melanges": {
    "tas-de-fagots": [
     "saule-3",
     "sureau-1",
     "saule-1",
     "saule-2",
     "sureau-2",
     "bouleau-1"
    ]
   },
   "enCours": null
  }
 }
}`,Xo=[{id:"plume",traits:["curieuse","enthousiaste","courageuse, même quand elle a un peu peur","attentive aux autres","jamais moqueuse"],parle:"phrases courtes et claires ; tutoie ; s’adresse à l’enfant comme à un coéquipier (« on », « toi et moi ») ; dit le but suivant quand on hésite",tics:["« Oh ! » devant une découverte","pense à voix haute : « Je lis…, et je… »","se gratte la tête quand ça rate"],humour:"rit volontiers des farces des autres ; s’amuse de ses propres maladresses (une casquette trop grande)",joie:"découvrir un lieu, réussir avec l’enfant, rendre quelqu’un heureux en apportant une lettre",tristesse:"voir quelqu’un seul ou blessé, une dispute entre voisins",peur:"le noir (les grottes), l’orage ; elle ose quand même si on l’accompagne",colere:"presque jamais ; s’agace doucement d’une injustice",fond:"facteur remplaçant venue d’ailleurs, elle veut prouver qu’elle est à la hauteur et percer le mystère de la lettre violette",repos:{nom:"curiosite",force:1},voix:{timbre:"claire, jeune, chaleureuse",debit:"vif",expressivite:3},corps:"tête qui pivote vers ce qui bouge, petits sautillements de joie, ailes ouvertes pour s’émerveiller"},{id:"barnabe",traits:["bougon","fier de son métier","pudique","tendre en dessous","fiable"],parle:"phrases très courtes, souvent sans verbe ; grommelle ; ne remercie qu’à la fin, à demi-mot",tics:["« Hmpf. » avant ou après une gentillesse","compliment caché (« Pas mal. »)","tapote son plâtre","regarde ailleurs quand il est ému"],humour:"pince-sans-rire sans le vouloir ; sa mauvaise humeur est si prévisible qu’elle en devient drôle",joie:"une lettre qui arrive à l’heure, un travail bien fait, des nouvelles de sa sœur",tristesse:"ne plus pouvoir faire sa tournée ; sa sœur qui ne lui écrit plus",peur:"paraître vieux ou inutile",colere:"le désordre, le retard, la pitié",fond:"quarante ans de tournée sans un jour de retard ; la blessure le prive de ce qui le faisait se sentir utile ; il confie sa casquette comme on confie son métier",repos:{nom:"colere",force:1,nuance:"bougon, sourcils froncés"},voix:{timbre:"grave, un peu rauque, voix d’homme âgé",debit:"pose",expressivite:1},corps:"assis, jambe plâtrée tendue ; bras croisés ; hausse les épaules ; tend les objets sans regarder"},{id:"margot",traits:["bavarde","curieuse de tout","rapide","étourdie","serviable"],parle:"exclamations, phrases qui s’enchaînent sans respirer ; répète les nouvelles deux fois ; parle déjà en partant",tics:["« Une nouvelle ! Une nouvelle ! »","répète le mot important","bat des ailes en parlant"],humour:"exagère tout ; annonce comme une catastrophe ce qui n’en est pas une",joie:"apprendre une nouvelle avant tout le monde, et la dire",tristesse:"quand personne ne l’écoute, ou qu’elle arrive trop tard",peur:"le grand vent qui l’empêche de voler droit",fond:"messagère de l’île : elle se sent utile en faisant circuler les nouvelles",repos:{nom:"curiosite",force:2},voix:{timbre:"aiguë, criarde mais gaie",debit:"rapide",expressivite:3},corps:"ne tient pas en place ; tourne la tête par saccades ; s’envole au milieu d’une phrase"},{id:"ondine",traits:["rêveuse","joyeuse","aventurière","généreuse"],parle:"phrases qui s’envolent (« loin, très loin… ») ; vocabulaire de marin ; encourage",tics:["« Accroche-toi ! »","regarde l’horizon au milieu d’une phrase"],humour:"taquine les terriens qui ont le mal de mer",joie:"naviguer, le vent dans les voiles, faire découvrir la mer",tristesse:"rester amarrée au port",peur:"que son rêve de voyage ne se réalise jamais",fond:"rêve de partir naviguer très loin, mais reste pour aider les autres",repos:{nom:"joie",force:1,nuance:"rêveuse"},voix:{timbre:"douce, chantante",debit:"vif",expressivite:2},corps:"main sur la barre, l’autre en visière ; se balance avec la houle"},{id:"perle",traits:["prudente","sérieuse","protectrice","ponctuelle"],parle:"phrases nettes, souvent des mises en garde ; donne des heures précises",tics:["l’index qui fait « non »","vérifie l’horloge des marées","« Pas avant… »"],humour:"rare et sec ; sourit en coin quand on l’écoute enfin",joie:"un bateau bien amarré, un départ à la bonne heure",tristesse:"un bateau perdu, un accident qu’elle n’a pas pu empêcher",peur:"la mer forte, partir à la mauvaise marée",fond:"garde le bateau du port : elle ne voit pas la mer comme Ondine, qui rêve de partir",repos:{nom:"inquietude",force:1,nuance:"attentive"},voix:{timbre:"moyenne, ferme, posée",debit:"pose",expressivite:1},corps:"bras croisés sur son ciré ; geste « prévenir » ; jette un œil à la mer"},{id:"rosalie",traits:["chaleureuse","gourmande","généreuse","émotive"],parle:"parle de nourriture et de recettes ; appelle chacun « mon petit » ou « ma belle » ; promet toujours une part",tics:["s’essuie les pattes sur son tablier","offre à manger","renifle l’air (le four)"],humour:"goûte tout « pour vérifier » ; compare tout à un gâteau",joie:"nourrir tout le monde, la recette de sa grand-mère retrouvée",tristesse:"la farine qui manque, les souvenirs de sa grand-mère",peur:"que le four reste froid un jour de fête",fond:"la recette de sa grand-mère la relie à son enfance ; cuisiner, c’est sa façon de dire qu’elle aime",repos:{nom:"joie",force:1},voix:{timbre:"ronde, chaude, un peu grave",debit:"pose",expressivite:3},corps:"mains jointes contre le cœur, grandes accolades, farine sur les joues"},{id:"suzette",traits:["accueillante","taquine","vive","tendre","pudique sur la lecture"],parle:"phrases vives et chaleureuses ; taquine Barnabé gentiment, toujours bienveillante ; ne lit ni n’écrit jamais, demande qu’on lui lise",tics:["cherche partout la cuillère plantée dans son chignon","appelle Barnabé « mon grognon préféré »","s’essuie les pattes sur son tablier"],humour:"rit d’elle-même et des ronflements de Barnabé ; jamais méchante",joie:"une table pleine, un voyageur bien couché, des nouvelles de Barnabé",tristesse:"la maison trop calme depuis que Barnabé dort à la poste",peur:"qu’on apprenne qu’elle ne sait pas lire",fond:"la femme de Barnabé ; elle n’a jamais appris à lire : Barnabé écrivait l’ardoise de l’auberge pour elle, et elle ne peut pas faire sa tournée",repos:{nom:"joie",force:1},voix:{timbre:"chaude et claire, voix de femme mûre",debit:"vif",expressivite:3},corps:"mains sur le tablier, gestes larges ; se penche pour parler tout bas"},{id:"capitaine",traits:["lent","sage","nostalgique","bienveillant","secret"],parle:"phrases lentes, entrecoupées de silences ; histoires de mer ; appelle Plume « petite »",tics:["« Il y a si longtemps… »","commence une histoire et la laisse en suspens","tapote sa casquette"],humour:"histoires interminables qui partent dans tous les sens ; se moque gentiment de sa lenteur",joie:"des nouvelles de son vieil ami, transmettre ce qu’il sait (une bonne corde)",tristesse:"les amis partis au loin, le temps qui passe",peur:"oublier ses souvenirs",fond:"a navigué autrefois avec un vieil ami ; garde dans sa remise un souvenir du vieux phare",repos:{nom:"tendresse",force:1,nuance:"paupières mi-closes"},voix:{timbre:"très grave, vieille, un peu voilée",debit:"lent",expressivite:1},corps:"gestes lents ; regarde la mer longtemps avant de répondre ; tend les objets à deux mains"},{id:"augustin",traits:["inquiet","précis","travailleur","papa poule","juste, au fond"],parle:"précis, compte et énumère ; parle de ses cinq enfants à tout propos ; s’emporte puis se reprend",tics:["« Hum. »","compte sur ses doigts","essuie la farine de son tablier","« Lino ! »"],humour:"ses enfants le débordent ; il les gronde avec plus de tendresse que de sévérité",joie:"la roue qui tourne, la farine qui coule, ses enfants en sécurité",tristesse:"son pont emporté, le moulin qui ralentit",peur:"que la crue emporte tout, qu’un enfant tombe à l’eau",colere:"le barrage de Firmin qui retient l’eau de sa roue",fond:"porte seul le moulin et ses cinq enfants ; sa dispute avec Firmin vient de la peur de manquer, pas de la méchanceté",repos:{nom:"inquietude",force:1},voix:{timbre:"moyenne, nerveuse",debit:"vif",expressivite:2},corps:"tablier fariné, marteau à la main ; se tord les pattes ; montre ses enfants du menton"},{id:"firmin",traits:["enthousiaste","vantard","compétent","têtu","bon chef d’équipe"],parle:"exclamations, superlatifs (« en une heure ! ») ; adore dire « mon plan », « mon barrage »",tics:["déroule son plan à tout propos","« Génial ! »","tape de la queue sur l’eau"],humour:"se vante de tout faire en un rien de temps, puis il lui faut toute l’équipe",joie:"un plan qui marche, un barrage qui tient, construire avec d’autres",tristesse:"sa hutte inondée, le lac qui baisse",peur:"l’hiver sans barrage fermé",colere:"qu’on touche à son barrage ou à ses poutres",fond:"veut protéger sa famille avant l’hiver ; se vante pour cacher qu’il a eu peur pendant la crue",repos:{nom:"enthousiasme",force:1},voix:{timbre:"moyenne, sonore, un peu nasillarde",debit:"rapide",expressivite:3},corps:"bombe le torse, déroule son plan, montre du doigt, pagaie de la queue"},{id:"brindille",traits:["timide","gentille","discrète","conciliante"],parle:"peu, à voix basse, avec des hésitations (« … ») ; pose des questions plutôt qu’elle ne demande",tics:["commence ses phrases par un prénom","baisse les yeux","aide en cachette"],humour:"rit en silence, derrière sa patte",joie:"quand les voisins se parlent de nouveau",tristesse:"les disputes, la hutte inondée",peur:"élever la voix, déplaire",fond:"a repêché en cachette la planche d’Augustin : elle croit à la réconciliation avant tout le monde",repos:{nom:"gene",force:1},voix:{timbre:"douce, jeune, un peu étouffée",debit:"pose",expressivite:1},corps:"nage sous l’eau, tête juste dehors ; se tient un peu derrière Firmin"},{id:"copeau",traits:["bourru","costaud","taiseux","fiable"],parle:"un mot, deux au plus ; grogne pour dire oui",tics:["« Hm. »","ronge en écoutant"],humour:"répond par un seul mot au long discours de Firmin",joie:"un beau tronc, du bois bien coupé",tristesse:"ne le montre pas",fond:"bûcheron du chantier ; respecte ceux qui travaillent",repos:{nom:"calme",force:1,nuance:"renfrogné"},voix:{timbre:"grave, sourde",debit:"lent",expressivite:1}},{id:"leo",traits:["sérieux","responsable","appliqué","un peu donneur de leçons"],parle:"explique, comme un petit meunier ; corrige ses frères et sœurs",tics:["« En fait… »","remonte son béret"],joie:"qu’on le laisse faire tourner le moulin",tristesse:"qu’on le traite comme un petit",fond:"l’aîné (11 ans), il veut aider son père tout seul",repos:{nom:"calme",force:1,nuance:"sérieux"},voix:{timbre:"garçon, voix qui mue un peu",debit:"pose",expressivite:2},corps:"geste « expliquer », bras croisés comme son père"},{id:"lola",traits:["casse-cou","vive","enthousiaste","fouineuse"],parle:"crie de loin, appelle par le prénom ; phrases pleines d’exclamations",tics:["« Plume ! Viens voir ! »","« Hourra ! »"],humour:"grimpe là où il ne faut pas, se vante de ses bêtises",joie:"grimper, trouver un trésor, montrer ce qu’elle a trouvé",tristesse:"qu’on l’empêche de grimper",fond:"neuf ans ; c’est elle qui a trouvé l’enveloppe violette dans les poutres du grenier",repos:{nom:"enthousiasme",force:1},voix:{timbre:"fillette, aiguë, forte",debit:"rapide",expressivite:3},corps:"saute, bras en l’air (hourra), casquette à l’envers"},{id:"lili",traits:["rêveuse","timide","observatrice","artiste"],parle:"très peu, en chuchotant",tics:["dessine les nuages","se cache derrière une oreille"],joie:"dessiner, regarder le ciel",tristesse:"le bruit, les cris",fond:"sept ans ; remarque des détails que les autres ne voient pas",repos:{nom:"gene",force:1,nuance:"rêveuse"},voix:{timbre:"fillette, petite voix douce",debit:"lent",expressivite:1},corps:"geste « timide », paupières basses"},{id:"lino",traits:["farceur","gourmand","remuant","innocent"],parle:"questions saugrenues, enfantines ; rit de ses propres blagues",tics:["« On peut… ? »","doigts pleins de confiture"],humour:"le farceur de la famille : veut sauter, manger, essayer tout",joie:"la confiture, les bêtises, faire rire",tristesse:"être grondé (pas longtemps)",fond:"cinq ans ; quand il manque de la confiture, c’est lui",repos:{nom:"malice",force:1},voix:{timbre:"petit garçon, voix aiguë",debit:"vif",expressivite:3},corps:"geste « rire », sourcil malin"},{id:"lulu",traits:["bébé","joyeuse","émerveillée"],parle:"des sons et des mots seuls (« Oh ! », « Encore ! »)",tics:["applaudit tout ce qui bouge"],joie:"tout ce qui bouge, brille ou fait du bruit",tristesse:"quand on la pose par terre",fond:"deux ans, la plus petite",repos:{nom:"joie",force:1},voix:{timbre:"bébé",debit:"lent",expressivite:3},corps:"geste « applaudir »"},{id:"noisette",traits:["inventive","pratique","impatiente","sûre d’elle"],parle:"parle en duo avec Moka, lui coupe la parole ; dessine en parlant",tics:["« Un radeau ! »","remonte ses lunettes d’aviateur"],humour:"les duels d’idées avec Moka, de plus en plus fous",joie:"un plan qui flotte, un nœud bien serré",tristesse:"une invention qui coule",fond:"la plus concrète des deux : elle dessine les plans qui marchent",repos:{nom:"curiosite",force:1},voix:{timbre:"jeune, vive, un peu aiguë",debit:"rapide",expressivite:2},corps:"gestes « expliquer » et « hourra »"},{id:"moka",traits:["fantasque","rieuse","rêveuse","contradictrice"],parle:"surenchérit (« Non, un radeau volant ! ») ; finit les phrases de Noisette",tics:["« Non, … ! »","rit avant la fin de sa phrase"],humour:"veut que tout vole : radeau volant, barque à ailes",joie:"les idées folles, rire avec Noisette",tristesse:"quand on lui dit que c’est impossible",fond:"la rêveuse du duo : ses idées folles donnent parfois la bonne",repos:{nom:"malice",force:1},voix:{timbre:"jeune, rieuse",debit:"rapide",expressivite:3},corps:"gestes « applaudir » et « rire »"},{id:"mamie-berenice",traits:["douce","mystérieuse","malicieuse","attentive","sage"],parle:"lentement, à mi-voix ; parle des sons (« écoute… ») ; répond par une énigme",tics:["« Écoute… »","tend l’oreille","rit doucement","n’a jamais ses lunettes"],humour:"malicieuse : fait semblant de ne pas voir, compte de travers exprès",joie:"les sons de la grotte, les enfants qui osent",tristesse:"la Grande Lanterne éteinte",peur:"qu’on découvre trop tôt qui elle est",fond:"SECRET : elle écrit les lettres violettes ; elle cherche qui rallumera la Lanterne, sans se dévoiler (jamais dit avant la révélation)",repos:{nom:"tendresse",force:1,nuance:"sourire mystérieux"},voix:{timbre:"vieille dame, douce, un peu voilée",debit:"lent",expressivite:2},corps:"geste « écouter », tâte l’air, châle violet serré"},{id:"mila",traits:["polie","enjouée","ordonnée"],parle:"polie, appelle Plume « petite chouette »",tics:["lisse sa robe"],joie:"recevoir du courrier, que tout soit à sa place",tristesse:"perdre quelque chose",fond:"jumelle de Milo ; c’est elle qui cherche ce que Milo perd",repos:{nom:"joie",force:1},voix:{timbre:"fillette, aiguë, polie",debit:"vif",expressivite:2}},{id:"milo",traits:["étourdi","enjoué","reconnaissant"],parle:"parle de sa sœur ; s’exclame",tics:["« Mila l’a cherchée partout ! »"],humour:"perd tout, et c’est sa sœur qui cherche",joie:"retrouver ce qu’il a perdu",tristesse:"se faire gronder par Mila",fond:"jumeau de Mila",repos:{nom:"joie",force:1},voix:{timbre:"garçonnet, aigu",debit:"rapide",expressivite:3}},{id:"lucie",traits:["ensommeillée","généreuse","douce"],parle:"lentement, en bâillant ; offre quelque chose",tics:["offre une pomme","bâille"],joie:"faire plaisir, une sieste au soleil",tristesse:"être réveillée trop tôt (mais elle le pardonne vite)",fond:"loir, voisine de Lucien",repos:{nom:"tendresse",force:1,nuance:"paupières mi-closes"},voix:{timbre:"femme, douce, ensommeillée",debit:"lent",expressivite:1}},{id:"lucien",traits:["dormeur","aimable","distrait"],parle:"lent, entrecoupé de bâillements, « Hmm… »",tics:["« Hmm… »","bonnet de nuit"],humour:"toujours en train de se réveiller, quelle que soit l’heure",joie:"dormir, recevoir du courrier quand il est réveillé",tristesse:"rater quelque chose parce qu’il dormait",repos:{nom:"calme",force:1,nuance:"endormi"},voix:{timbre:"homme, grave, pâteuse",debit:"lent",expressivite:1}},{id:"hector",traits:["digne","impatient","un peu précieux"],parle:"soigné, un rien solennel (« Merci bien. ») ; compte les jours",tics:["ajuste son nœud papillon","« Enfin ! »"],humour:"très sérieux pour des choses minuscules",joie:"que tout arrive à l’heure",tristesse:"attendre",colere:"le retard",repos:{nom:"calme",force:1,nuance:"digne"},voix:{timbre:"homme, nasale, distinguée",debit:"pose",expressivite:1},corps:"droit comme un piquet, sur une patte"},{id:"gisele",traits:["travailleuse","franche","maternelle","têtue"],parle:"franche, sans détour ; parle de ses chèvres comme de ses enfants",tics:["appelle Chevrette d’un cri","mains sur les hanches"],humour:"courir après Chevrette, encore et toujours",joie:"ses chèvres rentrées, l’alpage au soleil",tristesse:"une chèvre perdue",peur:"l’orage sur la montagne",repos:{nom:"determination",force:1},voix:{timbre:"femme, forte, voix de montagne",debit:"vif",expressivite:2},corps:"gestes « expliquer » et « applaudir »"},{id:"chevrette",traits:["casse-cou","espiègle","indépendante"],parle:"des petits cris, des rires",tics:["sa clochette qui tinte","saute sur les rochers"],humour:"file dès qu’on tourne le dos",joie:"sauter de rocher en rocher",tristesse:"être enfermée",repos:{nom:"malice",force:2},voix:{timbre:"chevreau, aiguë",debit:"rapide",expressivite:3},corps:"gestes « hourra » et « rire »"},{id:"anatole",traits:["savant","distrait","endormi","passionné"],parle:"mots savants qu’il explique aussitôt ; s’endort au milieu d’une phrase",tics:["bâille","remonte ses lunettes","« Fascinant ! »"],humour:"savant qui dort tout l’hiver et rate ce qu’il voulait observer",joie:"une belle observation, un ciel clair",tristesse:"un miroir fêlé, une nuit nuageuse",peur:"que ses instruments se brisent",repos:{nom:"calme",force:1,nuance:"paupières lourdes, sourire"},voix:{timbre:"homme, âgé, doux, un peu lent",debit:"lent",expressivite:2},corps:"geste « expliquer », bonnet de nuit"},{id:"pepin",traits:["timide","rêveur","musicien","curieux de loin"],parle:"ne parle pas encore : on entend sa flûte, puis plus rien",tics:["se met en boule au moindre bruit","risque un œil avant de se relever"],humour:"se croit caché alors qu’on voit ses piquants",joie:"jouer de la flûte tout seul dans la forêt",tristesse:"croire que personne n’aime sa musique",peur:"qu’on le regarde jouer",repos:{nom:"gene",force:1,nuance:"timide"},voix:{timbre:"enfant, toute petite voix",debit:"lent",expressivite:1},corps:"gestes « flûte », « se cacher » et « timide » ; la flûte dans la main gauche"}],x=2,Ko={betes:"brebis"},Oe={fait:"tempete.passee"},Zo=[{id:"foret.murmures",region:"foret",tranche:x,sorties:[{vers:"foret.lisiere"},{vers:"montagne.alpage"}]},{id:"montagne.alpage",region:"montagne",tranche:x,sorties:[{vers:"foret.murmures"},{vers:"montagne.observatoire"}]},{id:"montagne.observatoire",region:"montagne",tranche:x,sorties:[{vers:"riviere.rive-est"},{vers:"montagne.alpage"}]}],Yo={"foret.lisiere":[{vers:"foret.murmures",si:Oe}],"riviere.rive-est":[{vers:"montagne.observatoire",si:Oe}]},Wt=e=>({matin:e,"apres-midi":e,soir:e}),eu=[{id:"gisele",nom:"Gisèle",espece:"chèvre",ou:Wt("montagne.alpage"),veut:"que ses bêtes soient bien ; tricoter pour la fête",parle:"franche, chaleureuse"},{id:"chevrette",nom:"Chevrette",espece:"chèvre",ou:Wt("montagne.alpage"),veut:"grimper tout en haut",parle:"rit, n’en fait qu’à sa tête"},{id:"anatole",nom:"Professeur Anatole",espece:"marmotte",ou:Wt("montagne.observatoire"),veut:"regarder les étoiles ; une nouvelle lumière pour la Lanterne",parle:"lent, savant, bâille"},{id:"pepin",nom:"Pépin",espece:"hérisson",veut:"jouer de la flûte sans qu’on le voie",parle:"timide, ne parle pas encore"}],Pt={qui:"Qui ?",comment:"Comment ?",pourquoi:"Pourquoi ?"},Ui={"indice.encre-violette":{question:"qui",nom:"la première lettre violette"},"indice.grosses-lettres":{question:"qui",nom:"les grosses lettres de la première lettre"},"indice.odeur-de-mure":{question:"qui",nom:"l’odeur de mûre des grottes",tranche:3},"indice.tache-violette":{question:"comment",nom:"la tache violette sur la corde des grottes",tranche:3},"indice.porte-fermee":{question:"comment",nom:"la deuxième lettre violette, arrivée porte fermée"},"indice.poeme-bleu":{question:"qui",nom:"le poème bleu signé d’une note de musique"},"indice.laine-violette":{question:"qui",nom:"un brin de la laine violette de Gisèle"},"indice.lettres-attachees":{question:"qui",nom:"le mot de Gisèle, en lettres attachées"},"indice.berenice-etoiles":{question:"pourquoi",nom:"ce qu’a dit Anatole : Bérénice ne voit plus les étoiles"}},tu={qui:"Hmpf. Est-ce que ça nous dit QUI écrit les lettres ?",comment:"Hmpf. Est-ce que ça nous dit COMMENT la lettre est entrée ?",pourquoi:"Hmpf. Est-ce que ça nous dit POURQUOI on nous écrit ?"},nu=[{id:"lettre-violette-2",nom:"la deuxième lettre violette",encombrant:!1,usage:"un indice pour le tableau d’enquête"},{id:"poeme-bleu",nom:"le poème bleu",encombrant:!1,usage:"trouvé dans la forêt des Murmures, sans signature"},{id:"mot-de-gisele",nom:"le mot de Gisèle",encombrant:!1,usage:"à porter à Rosalie (le lait du gâteau)"},{id:"clochette-de-chevrette",nom:"la clochette de Chevrette",encombrant:!1,usage:"pour la fête"}],ru=["indice.porte-fermee","indice.poeme-bleu","indice.laine-violette","indice.lettres-attachees","indice.berenice-etoiles","lanterne.vue-de-pres"],Xt=(e,t)=>({id:e,valeurs:"oui-non",depart:!1,definitif:[!0],libelle:t}),kn=e=>`enquete.pose.${e.slice(7)}`,iu=[{id:"enquete.ouverte",valeurs:"oui-non",depart:!1,definitif:[!0]},...Object.keys(Ui).map(e=>({id:kn(e),valeurs:"oui-non",depart:!1,definitif:[!0],pourLaFete:!0})),{id:"chevrette",valeurs:["aucune","clochette","au-sommet"],depart:"aucune",definitif:["clochette","au-sommet"],pourLaFete:!0},{id:"crete.facon",valeurs:["sentier","vent"],depart:"sentier"},{id:"montee.facon",valeurs:["sentier","ecureuils","sac"],depart:"sentier"},{id:"balancoire.connue",valeurs:"oui-non",depart:!1,definitif:[!0]},{id:"fete.lumiere",valeurs:["aucune","rose","guirlande"],depart:"aucune",definitif:["rose","guirlande"],pourLaFete:!0},Xt("fete.invite.gisele","Gisèle viendra à la fête"),Xt("gisele.promet-le-lait","Gisèle a promis son lait pour le gâteau"),Xt("rosalie.a-le-mot-de-gisele","Rosalie sait que le lait arrive")],su=[{id:"montagne.ouverte",valeurs:"oui-non",regles:[{si:Oe,vaut:!0}],defaut:!1}],k=(e,t)=>({fait:`tempete.bilan.${e}`,vaut:t}),au=[{id:"tableau-d-enquete",lieu:"village.poste",etats:[{id:"ouvert",si:{fait:"enquete.ouverte"}},{id:"absent"}],emplacements:"trois cases, chacune avec sa question ; on y épingle les papiers et les cartes d’indice",gestes:"glisser un indice dans une case",ecriture:"imprimerie",cases:Object.keys(Pt).map(e=>({id:e,etiquette:Pt[e]}))},{id:"vieux-meuble",lieu:"village.poste",etats:[{id:"vieux-meuble"}]},{id:"lettre-par-terre",lieu:"village.poste",etats:[{id:"ramassee",si:{sait:"indice.porte-fermee"}},{id:"par-terre",si:Oe},{id:"absente"}],gestes:"toucher pour la ramasser et la lire"},{id:"papier-bleu",lieu:"foret.murmures",etats:[{id:"ramasse",si:{joue:"poeme-bleu"}},{id:"par-terre"}],gestes:"toucher pour le ramasser et le lire de près"},{id:"tronc-creux",lieu:"foret.murmures",etats:[{id:"tronc"}],gestes:"toucher : une boule à piquants file"},{id:"balancoire",lieu:"foret.murmures",etats:[{id:"sac-de-noisettes",si:{fait:"balancoire.connue"}},{id:"ecureuils"}],gestes:"toucher pour monter"},{id:"enclos",lieu:"montagne.alpage",etats:[{id:"debout",si:k("alpage","protege")},{id:"couche"}]},{id:"rochers",lieu:"montagne.alpage",etats:[{id:"chevrette-tout-en-haut",si:k("alpage","abime")},{id:"rochers"}]},{id:"pierre-plate",lieu:"montagne.alpage",etats:[{id:"pomme-croquee",si:{joue:"la-pomme-de-chevrette"}},{id:"vide"}],gestes:"glisser la pomme sur la pierre"},{id:"crete.alpage",lieu:"montagne.alpage",etats:[{id:"crete"}],gestes:"toucher pour partir vers l’observatoire"},{id:"crete.observatoire",lieu:"montagne.observatoire",etats:[{id:"crete"}],gestes:"toucher pour partir vers l’alpage"},{id:"mot-de-la-porte",lieu:"montagne.observatoire",etats:[{id:"epingle"}],gestes:"toucher pour le lire de près"},{id:"reveil",lieu:"montagne.observatoire",etats:[{id:"sonne",si:{joue:"reveiller-anatole"}},{id:"arrete"}],gestes:"tourner les aiguilles"},{id:"telescope",lieu:"montagne.observatoire",etats:[{id:"ouvert",si:{joue:"reveiller-anatole"}},{id:"ferme"}],gestes:"toucher pour regarder au loin"},{id:"miroirs",lieu:"montagne.observatoire",etats:[{id:"feles",si:k("observatoire","abime")},{id:"intacts"}]}],qr=(e,t)=>[{retirer:e},{evenement:"lettre.livree",avec:{lettre:e,habitant:t}}],Re={moment:["soir"]},ou=([e,{question:t,nom:r,tranche:n}])=>({id:`au-tableau.${e.slice(7)}`,tranche:n??x,lieu:"village.poste",fois:"une",ancre:"tableau-d-enquete",si:{tous:[{fait:"enquete.ouverte"},{sait:e}]},pas:[{t:"geste",geste:"glisser",sur:"tableau-d-enquete",issues:Object.keys(Pt).map(i=>i===t?{id:i,montre:`Plume épingle ${r} dans la case « ${Pt[i]} »`,effets:[{mettre:kn(e),a:!0},{evenement:"indice.au-tableau",avec:{indice:e,question:i}}]}:{id:i,aide:!0,dit:{qui:"barnabe",texte:tu[i],emotion:{nom:"curiosite",force:1,nuance:"bougon"}}})}]}),xr=(e,t,r)=>({id:`par-la-crete.${e.slice(9)}`,tranche:x,lieu:e,fois:"repetable",ancre:`crete.${e.slice(9)}`,si:{joue:t},pas:[{t:"dit",qui:"plume",texte:"Le vent souffle fort, ici ! On plane, ou on marche ?",emotion:{nom:"curiosite",force:2},consigne:!0,cle:"MO30"},{t:"choix",options:[{id:"planer",bouton:"Planer avec le vent",effets:[{mettre:"crete.facon",a:"vent"}]},{id:"sentier",bouton:"Prendre le sentier",effets:[{mettre:"crete.facon",a:"sentier"}]}]},{t:"dit",si:{fait:"crete.facon",vaut:"vent"},qui:"plume",texte:"Touche un courant d’air : il me porte plus haut !",emotion:{nom:"joie",force:2},consigne:!0,cle:"MO31"},{t:"temps",si:{fait:"crete.facon",vaut:"vent"},montre:"Plume se laisse porter d’un courant d’air à l’autre, très haut au-dessus des prés"},{t:"temps",si:{fait:"crete.facon",vaut:"sentier"},montre:"Plume prend le sentier de crête"},{t:"effets",effets:[{aller:r}]}]}),ht={non:{fait:"balancoire.connue"}},Kt={fait:"montee.facon",vaut:"ecureuils"},uu=[{id:"deuxieme-lettre-violette",tranche:x,lieu:"village.poste",fois:"une",auto:!0,si:Oe,pas:[{t:"temps",montre:"sur le plancher, près du vieux meuble, une enveloppe violette"},{t:"dit",qui:"barnabe",texte:"Encore une lettre violette ! Et la porte était fermée à clé…",emotion:{nom:"surprise",force:2},cle:"MO1"},{t:"dit",qui:"plume",texte:"Je la ramasse, et je la lis.",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"MO1a"}]},{id:"lire-la-lettre-violette",tranche:x,lieu:"village.poste",fois:"une",ancre:"lettre-par-terre",si:{joue:"deuxieme-lettre-violette"},pas:[{t:"defi",defi:"lettre-violette-2"},{t:"geste",geste:"toucher",sur:"lettre-par-terre",issues:[{id:"lue",montre:"Plume ramasse la lettre ; la même encre violette que la première",effets:[{donner:"lettre-violette-2"},{apprendre:"indice.porte-fermee"},{evenement:"lettre-violette.trouvee",avec:{numero:"2"}}]}]}]},{id:"le-tableau-d-enquete",tranche:x,lieu:"village.poste",fois:"une",auto:!0,si:{joue:"lire-la-lettre-violette"},pas:[{t:"temps",montre:"Barnabé accroche un grand panneau au mur, à côté du plan de l’île : trois cases"},{t:"dit",qui:"barnabe",texte:"On va tout noter ici : qui, comment, pourquoi.",emotion:{nom:"determination",force:1},cle:"MO2"},{t:"dit",qui:"barnabe",texte:"Épingle la lettre dans la bonne case.",emotion:{nom:"determination",force:1},consigne:!0,cle:"MO2a"},{t:"effets",effets:[{mettre:"enquete.ouverte",a:!0},{evenement:"enquete.ouverte",public:!0}]}]},{id:"en-route-pour-la-haut",tranche:x,lieu:"village.poste",fois:"une",auto:!0,si:{fait:"enquete.pose.porte-fermee"},pas:[{t:"dit",qui:"barnabe",texte:"Et ces deux lettres-là attendent là-haut. Va, Plume !",emotion:{nom:"determination",force:2},consigne:!0,cle:"MO3"}]},...Object.entries(Ui).map(ou),{id:"la-halte-apres-la-tempete",tranche:x,lieu:"riviere.rive-est",fois:"une",auto:!0,si:Oe,pas:[{t:"temps",montre:"la halte luit au soleil ; les deux chemins du poteau sont ouverts"},{t:"dit",qui:"plume",texte:"L’alpage ou l’observatoire ? Je choisis mon chemin.",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"MO17"}]},{id:"deux-chemins",tranche:x,lieu:"riviere.rive-est",fois:"repetable",ancre:"poteau",si:{tous:[Oe,{un:[{possede:"lettre.gisele"},{possede:"lettre.anatole"}]}]},pas:[{t:"choix",options:[{id:"alpage",bouton:"Vers l’alpage",si:{possede:"lettre.gisele"},effets:[{aller:"foret.murmures"}]},{id:"observatoire",bouton:"Vers l’observatoire",si:{possede:"lettre.anatole"},effets:[{aller:"montagne.observatoire"}]}]}]},{id:"dans-les-murmures",tranche:x,lieu:"foret.murmures",fois:"une",auto:!0,pas:[{t:"temps",montre:"un sentier en lacets monte entre de grands arbres ; un ruisseau saute de pierre en pierre"},{t:"temps",montre:"une petite flûte joue quelque part ; elle s’arrête quand Plume approche"},{t:"dit",qui:"plume",texte:"Tu entends ? Quelqu’un joue de la flûte.",emotion:{nom:"curiosite",force:2,nuance:"chuchoté"},cle:"MO4"},{t:"temps",montre:"une boule à piquants file derrière un tronc creux"},{t:"temps",si:{fait:"riviere.voie",vaut:"firmin"},montre:"entre les arbres, on voit l’île du lac et son vieux fanal"},{t:"temps",montre:"par terre, sur le sentier, un papier bleu"},{t:"effets",effets:[{evenement:"pepin.entrevu"}]}]},{id:"poeme-bleu",tranche:x,lieu:"foret.murmures",fois:"une",ancre:"papier-bleu",pas:[{t:"dit",qui:"plume",texte:"Oh, un papier bleu ! Lis-le avec moi.",emotion:{nom:"curiosite",force:2},cle:"MO4a"},{t:"defi",defi:"poeme-bleu"},{t:"geste",geste:"toucher",sur:"papier-bleu",issues:[{id:"ramasse",montre:"Plume plie le papier bleu dans la sacoche",effets:[{donner:"poeme-bleu"},{apprendre:"indice.poeme-bleu"}]}]},{t:"dit",qui:"plume",texte:"Pas de nom… Juste une petite note de musique.",emotion:{nom:"curiosite",force:2},cle:"MO5"}]},{id:"le-tronc-creux",tranche:x,lieu:"foret.murmures",fois:"repetable",ancre:"tronc-creux",si:{joue:"dans-les-murmures"},pas:[{t:"geste",geste:"toucher",sur:"tronc-creux",issues:[{id:"file",montre:"une boule à piquants roule hors du tronc et file sous les fougères"}]}]},{id:"monter-a-l-alpage",tranche:x,lieu:"foret.murmures",fois:"repetable",ancre:"balancoire",si:{joue:"dans-les-murmures"},pas:[{t:"temps",si:ht,montre:"en haut de la pente, deux écureuils font de grands signes"},{t:"dit",si:ht,qui:"moka",texte:"Ohé, Plume ! Tu veux monter en volant ?",emotion:{nom:"joie",force:3},cle:"BA1"},{t:"dit",si:ht,qui:"noisette",texte:"Nous, on saute dans le panier, et toi, tu montes !",emotion:{nom:"enthousiasme",force:2},consigne:!0,cle:"BA2"},{t:"dit",si:{fait:"balancoire.connue"},qui:"plume",texte:"Les écureuils ont laissé leur sac de noisettes. Je monte comment ?",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"BA3"},{t:"choix",options:[{id:"balancoire",bouton:"Monter en balançoire",si:ht,effets:[{mettre:"montee.facon",a:"ecureuils"},{mettre:"balancoire.connue",a:!0}]},{id:"balancoire-du-sac",bouton:"Monter en balançoire",si:{fait:"balancoire.connue"},effets:[{mettre:"montee.facon",a:"sac"}]},{id:"sentier",bouton:"Prendre le sentier",effets:[{mettre:"montee.facon",a:"sentier"}]}]},{t:"temps",si:Kt,montre:"Noisette et Moka sautent dans le panier : il descend, et Plume monte"},{t:"dit",si:Kt,qui:"moka",texte:"Encore ! Encore !",emotion:{nom:"joie",force:3},cle:"BA7"},{t:"dit",si:Kt,qui:"noisette",texte:"On te laisse notre sac de noisettes : il est très lourd !",emotion:{nom:"joie",force:2},cle:"BA8"},{t:"temps",si:{fait:"montee.facon",vaut:"sac"},montre:"Plume tire la corde : le sac de noisettes tombe dans le panier, et Plume monte"},{t:"temps",si:{fait:"montee.facon",vaut:"sentier"},montre:"Plume monte par le sentier"},{t:"effets",effets:[{aller:"montagne.alpage"}]}]},{id:"a-l-alpage",tranche:x,lieu:"montagne.alpage",fois:"une",auto:!0,pas:[{t:"temps",montre:"des prés en pente, de gros rochers, la ferme de Gisèle ; au-dessus, la montagne dans les nuages et la Grande Lanterne"},{t:"temps",si:k("alpage","protege"),montre:`les ${Ko.betes} broutent dans l’enclos ; Gisèle sourit`},{t:"temps",si:k("alpage","abime"),montre:"l’enclos est vide, la clôture couchée ; tout en haut d’un rocher, Chevrette"},{t:"temps",si:{sait:"piste.bateau-a-la-crique"},montre:"tout en bas, sur la mer, Ondine et Perle ramènent leur bateau"},{t:"dit",qui:"gisele",si:k("alpage","protege"),texte:"Mes bêtes ont dormi au sec. Merci, Plume !",emotion:{nom:"joie",force:2},cle:"MO6"},{t:"dit",qui:"gisele",si:k("alpage","abime"),texte:"Ma Chevrette est partie tout là-haut… Elle n’en fait qu’à sa tête !",emotion:{nom:"inquietude",force:2},cle:"MO7"},{t:"dit",qui:"plume",si:{possede:"lettre.gisele"},texte:"Bonjour, Gisèle ! J’ai une lettre pour vous.",emotion:{nom:"joie",force:1},consigne:!0,cle:"MO18"}]},{id:"livrer.gisele",tranche:x,lieu:"montagne.alpage",fois:"une",si:{possede:"lettre.gisele"},pas:[{t:"geste",geste:"glisser",sur:"gisele",objet:"lettre.gisele",issues:[{id:"donnee",montre:"Gisèle lit la lettre de Rosalie, ses aiguilles à tricoter sous le bras",effets:[...qr("lettre.gisele","gisele"),{mettre:"fete.invite.gisele",a:!0},{apprendre:"indice.laine-violette"}]}]},{t:"temps",montre:"elle tricote une longue écharpe… toute violette"},{t:"dit",qui:"gisele",texte:"Viens à la fête avec nous ? Je tricote une écharpe pour l’occasion.",emotion:{nom:"joie",force:2},cle:"MO8"},{t:"temps",montre:"Gisèle griffonne une réponse pour Rosalie et la tend à Plume"},{t:"dit",qui:"plume",texte:"Je lis votre mot, et je le porte à Rosalie.",emotion:{nom:"determination",force:1},consigne:!0,cle:"MO19"}]},{id:"mot-de-gisele",tranche:x,lieu:"montagne.alpage",fois:"une",ancre:"gisele",si:{joue:"livrer.gisele"},pas:[{t:"defi",defi:"mot-de-gisele"},{t:"geste",geste:"toucher",sur:"gisele",issues:[{id:"lu",montre:"Plume range le petit mot dans la sacoche",effets:[{donner:"mot-de-gisele"},{mettre:"gisele.promet-le-lait",a:!0},{apprendre:"indice.lettres-attachees"}]}]},{t:"dit",qui:"plume",si:{possede:"lettre.anatole"},texte:"Il reste la lettre du professeur.",emotion:{nom:"determination",force:1},consigne:!0,cle:"MO20"}]},{id:"la-pomme-de-lucie",tranche:x,lieu:"montagne.alpage",fois:"une",auto:!0,si:{tous:[{joue:"mot-de-gisele"},{possede:"pomme"},{non:{joue:"au-telescope"}}]},pas:[{t:"dit",qui:"plume",texte:"J’ai aussi une pomme ! Lucie me l’a donnée pendant ma tournée au village.",emotion:{nom:"surprise",force:1,nuance:"se souvient"},cle:"MO32"},{t:"dit",qui:"plume",texte:"Elle fera plaisir à Chevrette. Touche la pomme dans ma sacoche.",emotion:{nom:"joie",force:1},consigne:!0,cle:"MO33"}]},{id:"la-pomme-de-chevrette",tranche:x,lieu:"montagne.alpage",fois:"une",ancre:"pierre-plate",si:{possede:"pomme"},pas:[{t:"temps",si:k("alpage","protege"),montre:"Chevrette joue à cache-cache entre les rochers"},{t:"temps",si:k("alpage","abime"),montre:"Chevrette saute de rocher en rocher, tout en haut"},{t:"geste",geste:"glisser",sur:"pierre-plate",objet:"pomme",issues:[{id:"posee",montre:"Plume pose la pomme de Lucie sur la pierre plate",effets:[{retirer:"pomme"},{si:k("alpage","protege"),alors:[{mettre:"chevrette",a:"clochette"},{donner:"clochette-de-chevrette"}],sinon:[{mettre:"chevrette",a:"au-sommet"}]},{evenement:"chevrette.pomme"}]}]},{t:"temps",si:k("alpage","protege"),montre:"Chevrette croque la pomme, puis décroche sa clochette et la donne à Plume"},{t:"temps",si:k("alpage","abime"),montre:"Chevrette descend d’un bond, croque la pomme, et remonte en riant"},{t:"dit",qui:"margot",si:k("alpage","abime"),texte:"Elle sera au sommet le jour de la fête, je te le dis !",emotion:{nom:"malice",force:1},cle:"MO9"}]},xr("montagne.alpage","a-l-alpage","montagne.observatoire"),xr("montagne.observatoire","a-l-observatoire","montagne.alpage"),{id:"a-l-observatoire",tranche:x,lieu:"montagne.observatoire",fois:"une",auto:!0,pas:[{t:"temps",montre:"un escalier de pierre grimpe la colline jusqu’au dôme ; en face, la montagne"},{t:"temps",si:k("observatoire","protege"),montre:"les grands miroirs, encore couverts, sont intacts"},{t:"temps",si:k("observatoire","abime"),montre:"des miroirs sont fêlés ; des éclats brillent dans l’herbe"},{t:"temps",montre:"par la fenêtre, Anatole ronfle sous son bonnet de nuit ; sur le rebord, un réveil arrêté ; sur la porte, un mot"},{t:"dit",qui:"plume",si:{tous:[{non:Re},{possede:"lettre.gisele"}]},texte:"Il dort jusqu’au soir. On va voir Gisèle en attendant ?",emotion:{nom:"curiosite",force:1,nuance:"chuchoté"},consigne:!0,cle:"MO10"},{t:"dit",qui:"plume",si:{tous:[{non:Re},{non:{possede:"lettre.gisele"}}]},texte:"Il dort jusqu’au soir. On attend sur le banc ?",emotion:{nom:"curiosite",force:1,nuance:"chuchoté"},consigne:!0,cle:"MO21"},{t:"dit",qui:"plume",si:Re,texte:"C’est le soir. Il faut le réveiller !",emotion:{nom:"determination",force:1},consigne:!0,cle:"MO22"}]},{id:"reveiller-anatole",tranche:x,lieu:"montagne.observatoire",fois:"une",ancre:"reveil",quand:{moment:["soir"]},si:{joue:"a-l-observatoire"},pas:[{t:"temps",montre:"le ciel du soir ; le réveil arrêté sur le rebord de la fenêtre"},{t:"temps",montre:"sur la porte, le mot du professeur"},{t:"dit",qui:"plume",texte:"Il y a un mot sur la porte. Lis-le : à quelle heure faut-il le réveiller ?",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"MO22a"},{t:"defi",defi:"mot-de-la-porte"},{t:"geste",geste:"tourner",sur:"reveil",defi:"mot-de-la-porte",issues:[{id:"sept-heures",montre:"Plume met les aiguilles sur 7 heures ; le réveil sonne à tue-tête",effets:[{evenement:"anatole.reveille"}]},{id:"autre-heure",aide:!0,montre:"le réveil reste muet ; Plume relit le mot de la porte",dit:{qui:"plume",texte:"La petite aiguille montre l’heure. La grande, tout en haut, dit que c’est l’heure pile.",emotion:{nom:"curiosite",force:1}}}]}]},{id:"anatole-se-reveille",tranche:x,lieu:"montagne.observatoire",fois:"une",auto:!0,si:{joue:"reveiller-anatole"},pas:[{t:"temps",montre:"Anatole bâille, met ses lunettes et ouvre la porte"},{t:"dit",qui:"anatole",texte:"Qui me réveille ? Ah, c’est l’heure des étoiles !",emotion:{nom:"surprise",force:2,nuance:"ensommeillé puis ravi"},cle:"MO11"},{t:"dit",qui:"plume",si:{possede:"lettre.anatole"},texte:"Bonsoir, professeur ! J’ai une lettre pour vous.",emotion:{nom:"joie",force:1},consigne:!0,cle:"MO23"}]},{id:"livrer.anatole",tranche:x,lieu:"montagne.observatoire",fois:"une",si:{tous:[{joue:"anatole-se-reveille"},{possede:"lettre.anatole"}]},pas:[{t:"geste",geste:"glisser",sur:"anatole",objet:"lettre.anatole",issues:[{id:"donnee",montre:"Anatole lit la lettre d’Hector en hochant la tête",effets:qr("lettre.anatole","anatole")}]},{t:"dit",qui:"anatole",texte:"L’heure de la première étoile ? Viens, je vais te montrer le ciel.",emotion:{nom:"enthousiasme",force:2},consigne:!0,cle:"MO24"}]},{id:"au-telescope",tranche:x,lieu:"montagne.observatoire",fois:"une",ancre:"telescope",si:{joue:"livrer.anatole"},pas:[{t:"geste",geste:"toucher",sur:"telescope",issues:[{id:"regarde",montre:"Plume met l’œil au télescope : la Grande Lanterne, toute proche ; son cristal fendu de haut en bas",effets:[{apprendre:"lanterne.vue-de-pres"},{apprendre:"indice.berenice-etoiles"},{si:{sait:"lumiere.rose"},alors:[{mettre:"fete.lumiere",a:"rose"}]},{si:{sait:"eclats.guirlande"},alors:[{mettre:"fete.lumiere",a:"guirlande"}]},{evenement:"lanterne.vue-de-pres"}]}]},{t:"dit",qui:"anatole",texte:"Regarde la Lanterne. Son cristal est fendu, il faut une nouvelle lumière.",emotion:{nom:"inquietude",force:1},cle:"MO12"},{t:"dit",qui:"anatole",texte:"Bérénice montait voir les étoiles avec moi. Maintenant, elle ne les voit plus.",emotion:{nom:"tristesse",force:2,nuance:"nostalgique"},cle:"MO13"},{t:"dit",qui:"anatole",si:{sait:"lumiere.rose"},texte:"Mes miroirs ont tenu ! Leur lumière est toute rose.",emotion:{nom:"joie",force:2},cle:"MO14"},{t:"dit",qui:"anatole",si:{sait:"eclats.guirlande"},texte:"Mes miroirs sont cassés… Mais les éclats brillent encore.",emotion:{nom:"tristesse",force:1,nuance:"puis une lueur d’espoir"},cle:"MO15"},{t:"temps",si:{sait:"lumiere.rose"},montre:"dans le carnet de la fête, la case « lumière » reçoit un petit miroir rose"},{t:"temps",si:{sait:"eclats.guirlande"},montre:"Anatole ramasse les éclats « pour une guirlande » ; dans le carnet, la case « lumière » reçoit un éclat"},{t:"dit",qui:"plume",si:{possede:"lettre.gisele"},texte:"Il reste la lettre de Gisèle.",emotion:{nom:"determination",force:1},consigne:!0,cle:"MO25"}]},{id:"retour-de-la-montagne",tranche:x,lieu:["foret.murmures","montagne.alpage","montagne.observatoire"],fois:"une",auto:!0,si:{tous:[{joue:"au-telescope"},{joue:"mot-de-gisele"},{non:{possede:"pomme"}}]},pas:[{t:"temps",montre:"une luge attend au bord de la neige"},{t:"dit",qui:"plume",texte:"Une luge ! On redescend au village ?",emotion:{nom:"joie",force:2},cle:"MO28"},{t:"dit",qui:"plume",texte:"Touche à gauche ou à droite pour éviter les bosses.",emotion:{nom:"joie",force:1},consigne:!0,cle:"MO29"},{t:"temps",si:Re,montre:"la nuit tombe ; Plume glisse en luge vers le village sous les premières étoiles"},{t:"temps",si:{non:Re},montre:"Plume glisse en luge vers le village"},{t:"dit",qui:"plume",texte:"Qui écrit ces lettres violettes ? Je vais trouver !",emotion:{nom:"determination",force:2,nuance:"intriguée"},cle:"MO16"},{t:"effets",effets:[{aller:"village.poste"},{evenement:"la-haut.fini",public:!0}]}]},{id:"la-pomme-pas-oubliee",tranche:x,lieu:"montagne.alpage",fois:"une",auto:!0,si:{tous:[{joue:"au-telescope"},{joue:"mot-de-gisele"},{possede:"pomme"}]},pas:[{t:"dit",qui:"plume",texte:"Attends ! J’ai encore la pomme de Lucie. Je la pose sur la pierre plate, pour Chevrette.",emotion:{nom:"surprise",force:1,nuance:"se souvient"},consigne:!0,cle:"MO16a"}]},{id:"la-pomme-pas-oubliee.ailleurs",tranche:x,lieu:["foret.murmures","montagne.observatoire"],fois:"une",auto:!0,si:{tous:[{joue:"au-telescope"},{joue:"mot-de-gisele"},{possede:"pomme"}]},pas:[{t:"dit",qui:"plume",texte:"Attends ! J’ai encore la pomme de Lucie. Je retourne à l’alpage, pour Chevrette.",emotion:{nom:"surprise",force:1,nuance:"se souvient"},consigne:!0,cle:"MO16b"}]},{id:"de-retour-a-la-poste",tranche:x,lieu:"village.poste",fois:"une",auto:!0,si:{joue:"retour-de-la-montagne"},pas:[{t:"temps",montre:"Barnabé attend devant le tableau d’enquête"},{t:"dit",qui:"barnabe",texte:"Hmpf. Montre-moi ce que tu as trouvé là-haut. On le met au tableau.",emotion:{nom:"curiosite",force:1,nuance:"bougon"},consigne:!0,cle:"MO26"}]},{id:"bruit-sous-le-plancher",tranche:x,lieu:"village.poste",fois:"une",auto:!0,si:{tous:[{joue:"de-retour-a-la-poste"},...["indice.poeme-bleu","indice.lettres-attachees","indice.berenice-etoiles"].map(e=>({un:[{non:{sait:e}},{fait:kn(e)}]}))]},pas:[{t:"dit",qui:"barnabe",texte:"De l’encre violette. De grosses lettres. Hmpf. Qui écrit comme ça, sur l’île ?",emotion:{nom:"curiosite",force:2,nuance:"bougon"},cle:"AC1"},{t:"temps",montre:"grat, grat, grat : un petit bruit monte du plancher"},{t:"dit",qui:"plume",texte:"Chut ! Tu entends ? Ça vient de dessous !",emotion:{nom:"surprise",force:2,nuance:"à voix basse"},cle:"AC2"},{t:"dit",qui:"barnabe",texte:"Sous le plancher ? Il n’y a rien, sous le plancher.",emotion:{nom:"surprise",force:1,nuance:"bougon"},cle:"AC3"},{t:"dit",qui:"plume",texte:"Demain, toi et moi, on mène l’enquête !",emotion:{nom:"determination",force:3},cle:"AC4"},{t:"effets",effets:[{si:Re,alors:[{dormir:!0}]}]}]},{id:"mot-pour-rosalie",tranche:x,lieu:["village.boulangerie","village.place"],fois:"une",si:{possede:"mot-de-gisele"},pas:[{t:"geste",geste:"glisser",sur:"rosalie",objet:"mot-de-gisele",issues:[{id:"donne",montre:"Rosalie lit le mot de Gisèle",effets:[{retirer:"mot-de-gisele"},{mettre:"rosalie.a-le-mot-de-gisele",a:!0},{evenement:"mot.livre",avec:{de:"gisele",habitant:"rosalie"}}]}]},{t:"dit",qui:"rosalie",texte:"Le lait de Gisèle arrive ! Mon gâteau sera parfait.",emotion:{nom:"joie",force:2},cle:"MO27"}]}],lu=[{id:"lettre-violette-2",tranche:x,but:"lecture d’accroche, sans piège : Plume la lit avec l’enfant ; elle dit où monter",attendu:{type:"accompagne"},consigne:"attachee",reponse:"aucune",constantes:["Merci","Lanterne"],versions:{P1:{texte:"Merci pour cette nuit. Monte voir la Lanterne."},P3:{texte:"Merci pour cette nuit. Tu as bon cœur. Maintenant, monte voir la Lanterne de près."},P5:{texte:"Merci pour cette nuit. Tu as bon cœur. Maintenant, monte voir la Lanterne de près. Le professeur te la montrera."}}},{id:"poeme-bleu",tranche:x,but:"lire de près un poème tombé, sans signature (sans piège : lu avec Plume)",attendu:{type:"accompagne"},consigne:"imprimerie",reponse:"aucune",constantes:["pain","pense"],versions:{P1:{texte:"Ton pain est doux. Je pense à toi. ♪"},P3:{texte:"Ton pain est doux comme la lune. Je pense à toi. ♪"},P5:{texte:"Ton pain est doux comme la lune. Je pense à toi, mais je n’ose pas te le dire. ♪"}}},{id:"mot-de-gisele",tranche:x,but:"lire le petit mot de Gisèle pour Rosalie (écrit en lettres attachées ; sans piège : lu avec Plume)",attendu:{type:"accompagne"},consigne:"attachee",reponse:"aucune",constantes:["lait","demain"],versions:{P1:{texte:"Le lait sera là demain. Gisèle."},P3:{texte:"Chère Rosalie, le lait sera là demain. Gisèle."},P5:{texte:"Chère Rosalie, merci pour ta lettre. Le lait sera là demain matin. Gisèle."}}},{id:"mot-de-la-porte",tranche:x,but:"lire l’heure écrite sur le mot de la porte et mettre les aiguilles du réveil (heures entières)",attendu:{type:"heure",valeur:"19:00"},consigne:"imprimerie",reponse:"aiguilles",mots:["heures","soir"],constantes:["7 heures","soir"],erreurs:["petite et grande aiguille inversées","7 heures du soir mis comme 7 heures du matin (le réveil n’a qu’un cadran : sans effet)"],versions:{P1:{texte:"Réveille-moi à 7 heures du soir."},P3:{texte:"Je dors le jour. Réveille-moi à 7 heures du soir."},P5:{texte:"Je dors le jour et je regarde les étoiles la nuit. Réveille-moi à 7 heures du soir, pas avant !"}}}],Fe=[{plan:"chantier.plan-de-firmin",defi:"petit-barrage",lieu:"riviere.hutte",sur:"barrage",qui:"firmin",etapes:[{bon:"grosse-poutre",jumeau:"petite-poutre"},{bon:"petite-passe",jumeau:"grande-passe"}]},{plan:"chantier.plan-d-augustin",defi:"pont-des-pietons",lieu:"riviere.rive-ouest",sur:"pont",qui:"augustin",etapes:[{bon:"longue-poutre",jumeau:"courte-poutre"},{bon:"petits-rondins",jumeau:"gros-rondins"},{bon:"longue-corde",jumeau:"courte-corde"}]}],cu=Fe.flatMap(e=>e.etapes).length,mu=[{id:"chantier.crans",valeurs:"nombre",depart:0}],pu=[{cle:"CT4",qui:"firmin",texte:"Ça, ce sont des passes : des portes pour laisser couler l’eau.",morceaux:["petite-passe","grande-passe"]},{cle:"CT5",qui:"firmin",texte:"Et ça, ce sont des poutres : elles retiennent l’eau.",morceaux:["grosse-poutre","petite-poutre"]},{cle:"CT6",qui:"augustin",texte:"Ça, ce sont des cordes, pour bien se tenir.",morceaux:["longue-corde","courte-corde"]},{cle:"CT7",qui:"augustin",texte:"Ça, ce sont des poutres, pour porter le pont.",morceaux:["longue-poutre","courte-poutre"]},{cle:"CT8",qui:"augustin",texte:"Et ça, ce sont des rondins : des bouts de bois tout ronds, pour marcher dessus.",morceaux:["petits-rondins","gros-rondins"]}],du="Pas encore ! Regarde bien l’ordre sur mon plan.",fu="Hum… Ce morceau n’est pas sur mon plan. Relis-le bien !",jn={tous:[{fait:"riviere.voie",vaut:"partagee"},{fait:"voisins.reconcilies"},{fait:"pont.etat",vaut:"emporte"}]};function jr(e,t){const r=n=>({fait:"chantier.crans",min:t+n,max:t+n});return[{id:e.plan,tranche:2,lieu:e.lieu,fois:"une",ancre:e.sur,si:{tous:[jn,r(0)]},pas:[e.qui==="firmin"?{t:"dit",qui:"firmin",texte:"On commence par mon barrage !",emotion:{nom:"enthousiasme",force:2},cle:"CT1"}:{t:"dit",qui:"augustin",texte:"À mon pont, maintenant !",emotion:{nom:"joie",force:2},cle:"CT2"},...pu.filter(n=>n.qui===e.qui).map(n=>({t:"dit",qui:n.qui,texte:n.texte,emotion:{nom:"tendresse",force:1},cle:n.cle})),{t:"dit",qui:e.qui,texte:"Lis mon plan, puis touche le bon morceau.",emotion:{nom:"enthousiasme",force:1},consigne:!0,cle:e.qui==="firmin"?"CT1b":"CT2b"},{t:"defi",defi:e.defi}]},...e.etapes.map((n,i)=>({id:`chantier.${n.bon}`,tranche:2,lieu:e.lieu,fois:"une",si:{tous:[jn,{joue:e.plan},r(i)]},pas:[{t:"geste",geste:"toucher",sur:e.sur,defi:e.defi,issues:[{id:n.bon,montre:"Brindille et Copeau l’apportent, on le hisse à trois, il est posé",effets:[{ajouter:"chantier.crans",de:1},...e.qui==="firmin"&&i===e.etapes.length-1?[{mettre:"barrage",a:"avec-passe"}]:[]]},...e.etapes.slice(i+1).map(s=>({id:s.bon,aide:!0,montre:"il repart à sa place",dit:{qui:e.qui,texte:du,emotion:{nom:"tendresse",force:1}}})),...e.etapes.map(s=>({id:s.jumeau,aide:!0,montre:"il repart à sa place",dit:{qui:e.qui,texte:fu,emotion:{nom:"curiosite",force:1}}}))]},...e.qui==="firmin"&&i===e.etapes.length-1?[{t:"dit",qui:"firmin",texte:"Regardez ! Mon lac reste, et l’eau coule !",emotion:{nom:"joie",force:3},cle:"CT3"}]:[]]}))]}const vu=[...jr(Fe[0],0),...jr(Fe[1],Fe[0].etapes.length),{id:"pont-partage",tranche:2,lieu:"riviere.rive-ouest",fois:"une",auto:!0,si:{tous:[jn,{fait:"chantier.crans",min:cu}]},pas:[{t:"dit",qui:"augustin",texte:"Ce pont est solide parce que nous l’avons construit ensemble.",emotion:{nom:"fierte",force:2},parceQue:!0},{t:"dit",qui:"augustin",texte:"Passe la première, Plume !",emotion:{nom:"joie",force:2}},{t:"effets",effets:[{mettre:"pont.etat",a:"repare"},{si:{fait:"pont.solidite",vaut:"aucune"},alors:[{mettre:"pont.solidite",a:"legere"}]},{evenement:"pont.partage",public:!0}]}]}],Vr=["adjectif sauté (grosse/petite, longue/courte)","ordre"],gu=[{id:"petit-barrage",tranche:2,but:"lire le plan de Firmin : quel morceau du barrage bas, et dans quel ordre",attendu:{type:"ordre",elements:Fe[0].etapes.map(e=>e.bon)},consigne:"attachee",reponse:"geste",mots:["grosse","poutre","petite","passe"],constantes:["grosse poutre","petite passe"],erreurs:Vr,versions:{P1:{texte:`1. Une grosse poutre
2. Une petite passe`},P3:{texte:`1. Pose une grosse poutre en travers de l’eau.
2. Mets une petite passe : l’eau doit couler un peu.`},P5:{texte:`Mon barrage sera bas, pour que l’eau coule jusqu’au moulin.
1. D’abord, une grosse poutre en travers de la rivière : elle retient mon lac.
2. Ensuite, sur le côté, une petite passe. Si elle est trop large, mon lac se vide !`}}},{id:"pont-des-pietons",tranche:2,but:"lire le plan d’Augustin : quel morceau du pont des piétons, et dans quel ordre",attendu:{type:"ordre",elements:Fe[1].etapes.map(e=>e.bon)},consigne:"attachee",reponse:"geste",mots:["longue","poutre","petits","rondins","corde"],constantes:["longue poutre","petits rondins","longue corde"],erreurs:Vr,versions:{P1:{texte:`1. Une longue poutre
2. Des petits rondins
3. Une longue corde`},P3:{texte:`1. Pose une longue poutre au bord du pont.
2. Bouche le trou avec des petits rondins.
3. Attache une longue corde pour se tenir.`},P5:{texte:`1. D’abord, une longue poutre : elle doit aller d’une pile à l’autre.
2. Ensuite, des petits rondins bien serrés, pour boucher le trou sans trébucher.
3. Pour finir, une longue corde sur les piquets : on s’y tient quand il y a du vent.`}}}],T=2,B=3,Vn={"morceau.lin":"mou","morceau.viere":"ri","morceau.se":"pas","morceau.rage":"bar","morceau.tes":"grot","morceau.min":"che"},Fi={"barrage.poutre":"en-bas","barrage.fagots":"dessus","barrage.boue":"entre","barrage.pierres":"devant"},Er=Object.keys(Fi),Zt={non:{fait:"riviere.voie",vaut:"aucune"}},Ge={fait:"bateau.conductrice",vaut:"ondine"},He={fait:"bateau.conductrice",vaut:"perle"},hu=[{id:"des-cris-au-loin",tranche:1,lieu:"village.place",fois:"une",ancre:"fontaine",si:{fait:"prologue",vaut:"fini",depuisNuits:1},pas:[{t:"temps",montre:"le matin, Plume sort de l’auberge ; au loin, des cris étouffés, on ne comprend pas les mots"},{t:"temps",montre:"Margot se pose sur la fontaine"},{t:"dit",qui:"margot",texte:"Plume ! Tu entends ? Ça crie, du côté du moulin !",emotion:{nom:"inquietude",force:2,nuance:"intriguée, pressée"}},{t:"dit",qui:"plume",texte:"Et mon courrier est pour l’autre rive… Je vais voir !",emotion:{nom:"determination",force:2},consigne:!0,cle:"P0"},{t:"effets",effets:[{evenement:"cris.entendus"}]}]},{id:"le-pont-emporte",tranche:T,lieu:"riviere.rive-ouest",fois:"une",auto:!0,si:{evenement:"prologue.fini"},pas:[{t:"temps",montre:"Plume arrive en courant, s’arrête net au bord de l’eau ; les restes du pont pendent"},{t:"dit",qui:"plume",texte:"Oh non… Le pont est vraiment tombé.",emotion:{nom:"surprise",force:2,nuance:"consternée"}},{t:"dit",qui:"plume",texte:"Ma sacoche est trop lourde pour voler au-dessus de l’eau.",emotion:{nom:"tristesse",force:1,nuance:"déçue"}},{t:"temps",montre:"plus loin, sur la berge, Augustin et Firmin, face à face, tirent chacun sur une grosse poutre ; on les voit de près"},{t:"dit",qui:"augustin",texte:"Non, Firmin ! Ce sont mes poutres !",emotion:{nom:"colere",force:2,nuance:"fâché, il tire sur la poutre"}},{t:"dit",qui:"firmin",texte:"Si, Augustin ! Je les prends !",emotion:{nom:"colere",force:2,nuance:"têtu, il tire sur la poutre"}},{t:"dit",qui:"augustin",texte:"Non ! Tu ne les prends pas !",emotion:{nom:"colere",force:3,nuance:"à bout, il trépigne"}},{t:"temps",montre:"Plume, au bout du chemin, se tourne vers nous ; les deux voisins se disputent toujours derrière elle"},{t:"dit",qui:"plume",texte:"Oh là là… Augustin et Firmin se disputent. Mais pourquoi ?",emotion:{nom:"inquietude",force:2,nuance:"étonnée, à mi-voix"}},{t:"temps",montre:"en haut du moulin, une fenêtre s’ouvre : Lola se penche, une lueur violette derrière elle"},{t:"dit",qui:"lola",texte:"Plume ! Ici, en haut !",emotion:{nom:"enthousiasme",force:3,nuance:"crie de la lucarne"}},{t:"dit",qui:"lola",texte:"Laisse-les. Ce sont deux grognons, ils se disputent tout le temps.",emotion:{nom:"malice",force:2}},{t:"dit",qui:"lola",texte:"Moi, j’ai plus important : il y a une lueur bizarre au grenier !",emotion:{nom:"enthousiasme",force:2,nuance:"mystérieuse"}},{t:"temps",montre:"Lili vient tirer l’aile de Plume"},{t:"dit",qui:"lili",texte:"Non… Moi, je suis sûre que tu peux les aider.",emotion:{nom:"gene",force:1,nuance:"timide mais sûre"}},{t:"effets",effets:[{evenement:"pont.decouvert"}]}]},{id:"la-dispute",tranche:T,lieu:"riviere.rive-ouest",fois:"une",ancre:"tas-de-poutres",si:{tous:[{evenement:"pont.decouvert"},{non:{joue:"voisins-apres-la-tempete"}}]},pas:[{t:"temps",montre:"Plume s’approche du tas de poutres ; Augustin et Firmin s’arrêtent de tirer"},{t:"dit",qui:"augustin",texte:"Mon pont… La crue l’a emporté !",emotion:{nom:"tristesse",force:3,nuance:"désemparé"}},{t:"temps",montre:"plus haut sur la rivière : chez Firmin, le barrage est crevé, l’eau entre dans la hutte"},{t:"dit",qui:"firmin",texte:"Ma hutte ! La crue a crevé mon barrage, l’eau entre partout !",emotion:{nom:"peur",force:3,nuance:"affolé"}},{t:"temps",montre:"de retour au pont, Augustin et Firmin face à face, chacun à sa poutre"},{t:"dit",qui:"firmin",texte:"Un pont ? Moi je fais ça en une heure !",emotion:{nom:"fierte",force:2,nuance:"vantard"}},{t:"dit",qui:"augustin",texte:"Toi, tu vas encore boucher ma rivière avec ton barrage !",emotion:{nom:"colere",force:2}},{t:"dit",qui:"augustin",texte:"Ces poutres sont à mon pont !",emotion:{nom:"colere",force:3,nuance:"tire sur la poutre"}},{t:"dit",qui:"firmin",texte:"Non, il me les faut pour mon barrage !",emotion:{nom:"colere",force:3,nuance:"tire sur la poutre"}},{t:"temps",montre:"chacun pose la patte sur le tas de poutres et se tourne vers Plume"},{t:"dit",qui:"augustin",texte:"Avec les poutres, je refais mon pont. Le petit train pourra passer !",emotion:{nom:"determination",force:2}},{t:"dit",qui:"firmin",texte:"Avec les poutres, je refais mon barrage. Ma hutte sera au sec !",emotion:{nom:"determination",force:2}},{t:"temps",montre:"Plume regarde l’un, puis l’autre ; elle hésite"},{t:"dit",qui:"plume",texte:"Les poutres, c’est pour le pont ou pour le barrage. Pas les deux… Qui est-ce que j’aide ?",emotion:{nom:"inquietude",force:1,nuance:"elle hésite"},consigne:!0,cle:"P2"},{t:"effets",effets:[{apprendre:"dispute.augustin-firmin"},{evenement:"dispute.entendue"}]}]},{id:"au-grenier",tranche:T,lieu:"riviere.grenier",fois:"une",ancre:"plan-dechire",si:{evenement:"pont.decouvert"},pas:[{t:"temps",montre:"sous le toit du moulin, Lola tient une enveloppe violette ; l’encre brille comme sur les lettres mystérieuses"},{t:"dit",qui:"lola",texte:"Elle était cachée dans les poutres ! Dedans, il y a un vieux plan tout déchiré.",emotion:{nom:"enthousiasme",force:2,nuance:"chuchoté comme un secret"}},{t:"temps",montre:"les morceaux du plan sur la table ; au bord de chaque déchirure, une moitié de mot"},{t:"dit",qui:"plume",texte:"Je recolle chaque moitié de mot avec son autre moitié.",emotion:{nom:"determination",force:1},consigne:!0,cle:"G1"},{t:"effets",effets:[{apprendre:"indice.encre-violette"},{evenement:"enveloppe.trouvee"}]}]},...Object.entries(Vn).map(([e,t])=>({id:`recoller.${e.slice(8)}`,tranche:T,lieu:"riviere.grenier",fois:"une",si:{joue:"au-grenier"},pas:[{t:"geste",geste:"glisser",sur:"plan-dechire",objet:e,defi:"plan-dechire",issues:[{id:"recolle",montre:`le morceau se recolle : « ${t}${e.slice(8)} »`,effets:[{ajouter:"plan.morceaux",de:1}]},{id:"ne-va-pas",aide:!0,montre:"les deux moitiés ne font pas un mot ; Plume reprend le morceau",dit:{qui:"lola",texte:"Ça ne fait pas un vrai mot…",emotion:{nom:"gene",force:1}}}]}]})),{id:"plan-recolle",tranche:T,lieu:"riviere.grenier",fois:"une",auto:!0,si:{fait:"plan.morceaux",min:Object.keys(Vn).length},pas:[{t:"temps",montre:"le vieux plan du moulin, entier : la roue, la rivière, une PASSE sur le côté du barrage, et d’anciens passages sous le moulin vers les grottes"},{t:"dit",si:Zt,qui:"plume",texte:"Regarde, Lola ! Une passe, sur le côté du barrage !",emotion:{nom:"surprise",force:2}},{t:"dit",si:Zt,qui:"lola",texte:"Trop tard, la rivière est déjà traversée… Mais regarde : des chemins passent sous le moulin, vers les grottes !",emotion:{nom:"malice",force:1,nuance:"déçue puis intriguée"}},{t:"dit",si:Zt,qui:"plume",texte:"Je garde le plan. Il nous servira !",emotion:{nom:"determination",force:1}},{t:"effets",effets:[{donner:"vieux-plan-du-moulin"},{apprendre:"indice.passages-sous-le-moulin"},{si:{fait:"riviere.voie",vaut:"aucune"},alors:[{apprendre:"passe-a-eau"}]},{evenement:"plan.recolle"},{recompense:"plan-recolle"}]}]},{id:"riviere-traversee",tranche:T,fois:"une",auto:!0,si:{un:[{lieu:"riviere.rive-est"},{lieu:"foret.lisiere"},{lieu:"foret.plage-est"}]},pas:[{t:"effets",effets:[{evenement:"riviere.traversee"}]}]},{id:"lire-la-notice",tranche:T,lieu:"riviere.rive-ouest",fois:"une",ancre:"pont",si:{tous:[{evenement:"dispute.entendue"},{fait:"pont.etat",vaut:"emporte"},{fait:"riviere.voie",parmi:["aucune","augustin"]}]},pas:[{t:"temps",si:{non:{sait:"passe-a-eau"}},montre:"l’eau monte encore ; les grosses poutres bougent, prêtes à repartir"},{t:"temps",montre:"Augustin et ses enfants roulent les grosses poutres jusqu’au pont ; dans l’eau, les trois castors tournent le dos"},{t:"dit",qui:"augustin",texte:"Mes cinq enfants ont écrit leur nom sur les planches.",emotion:{nom:"fierte",force:2,nuance:"papa fier"}},{t:"dit",qui:"augustin",texte:"Je dois rester sur la poutre pour clouer. Tu m’apportes les planches ?",emotion:{nom:"determination",force:1,nuance:"demande gentiment un coup de main"}},{t:"dit",qui:"augustin",texte:"Lis bien la notice : elle dit dans quel ordre.",emotion:{nom:"calme",force:1,nuance:"encourage"},consigne:!0,cle:"PN1"},{t:"temps",montre:"Plume s’approche du poteau et regarde la notice"},{t:"defi",defi:"notice-du-pont"},{t:"effets",effets:[{mettre:"riviere.voie",a:"augustin"},{evenement:"notice.lue"}]}]},{id:"prendre-une-planche",tranche:T,lieu:"riviere.rive-ouest",fois:"repetable",si:{tous:[{joue:"lire-la-notice"},{fait:"pile",min:1},{mainsLibres:!0}]},pas:[{t:"geste",geste:"toucher",sur:"pile-de-planches",issues:[{id:"prise",montre:"Plume soulève la planche dans ses ailes, marche plus lentement jusqu’au bord",effets:[{prendre:"planche"},{ajouter:"pile",de:-1}]}]}]},{id:"poser-une-planche",tranche:T,lieu:"riviere.rive-ouest",fois:"repetable",si:{porte:"planche"},pas:[{t:"geste",geste:"glisser",sur:"pont",objet:"planche",defi:"notice-du-pont",rang:"pont.planches",issues:[{id:"bonne",montre:"Augustin cloue (toc toc)",effets:[{poser:"planche"},{ajouter:"pont.planches",de:1},{evenement:"planche.posee"}]},{id:"mauvaise",aide:!0,montre:"la planche glisse, tombe doucement à l’eau ; Brindille la repêche en cachette et la pousse vers la berge ; Plume se gratte la tête",dit:{qui:"augustin",texte:"Pas celle-là. Relis bien la notice.",emotion:{nom:"calme",force:1,nuance:"patient"}}}]}]},{id:"pont-repare",tranche:T,lieu:"riviere.rive-ouest",fois:"une",auto:!0,si:{fait:"pont.planches",min:5},pas:[{t:"temps",montre:"Augustin saute sur le pont, rebondit ; il rit pour la première fois"},{t:"dit",qui:"augustin",texte:"À toi l’honneur, passe la première !",emotion:{nom:"joie",force:2}},{t:"effets",effets:[{mettre:"pont.etat",a:"repare"},{mettre:"pont.solidite",a:"forte"},{mettre:"plume.a-repare-le-pont",a:!0},{evenement:"pont.repare-par-plume",public:!0},{recompense:"pont-repare"}]}]},{id:"chez-firmin",tranche:T,lieu:"riviere.hutte",fois:"une",si:{tous:[{evenement:"dispute.entendue"},{fait:"riviere.voie",parmi:["aucune","firmin"]}]},pas:[{t:"temps",si:{non:{sait:"passe-a-eau"}},montre:"l’eau monte encore ; les grosses poutres bougent, prêtes à repartir"},{t:"temps",montre:"Firmin montre fièrement le plan de son barrage ; Copeau et Brindille attendent dans l’eau"},{t:"dit",qui:"firmin",texte:"Aide-moi à finir mon barrage et tu pourras passer dessus !",emotion:{nom:"enthousiasme",force:2},consigne:!0,cle:"CF1"},{t:"temps",montre:"il tend une liste"},{t:"dit",qui:"firmin",texte:"Lis ma liste : elle dit quel bois il me faut !",emotion:{nom:"enthousiasme",force:1},consigne:!0,cle:"CF2"},{t:"defi",defi:"liste-des-fagots"},{t:"effets",effets:[{mettre:"riviere.voie",a:"firmin"},{evenement:"liste.lue"}]}]},{id:"poser-un-fagot",tranche:T,lieu:"riviere.hutte",fois:"repetable",si:{tous:[{joue:"chez-firmin"},{fait:"barrage.fagots",max:2}]},pas:[{t:"geste",geste:"glisser",sur:"barrage",defi:"liste-des-fagots",issues:[{id:"saule",montre:"Copeau le tire jusqu’au tas du chantier",effets:[{ajouter:"barrage.fagots",de:1},{evenement:"fagot.pose"}]},{id:"sureau",aide:!0,montre:"Firmin le repose sur le tas",dit:{qui:"firmin",texte:"Ça, c’est du sureau, il casse. Il me faut du saule !",emotion:{nom:"calme",force:1,nuance:"explique, sans reproche"}}},{id:"bouleau",aide:!0,montre:"Firmin le repose sur le tas",dit:{qui:"firmin",texte:"Du bouleau ? Il est bien trop lourd ! Il me faut du saule.",emotion:{nom:"surprise",force:1}}}]}]},{id:"le-plan-du-barrage",tranche:T,lieu:"riviere.hutte",fois:"une",ancre:"chantier-du-barrage",si:{fait:"barrage.fagots",min:3},pas:[{t:"temps",montre:"Copeau et Brindille traînent une grosse poutre du tas jusqu’au barrage, à contre-courant"},{t:"dit",qui:"firmin",texte:"Voilà mon plan ! Lis-le, Plume, et dis-nous où va chaque chose.",emotion:{nom:"fierte",force:2,nuance:"déroule son plan"}},{t:"temps",montre:"Firmin tend le plan du barrage"},{t:"defi",defi:"plan-du-barrage"}]},...Er.map((e,t)=>({id:`monter.${e.slice(8)}`,tranche:T,lieu:"riviere.hutte",fois:"une",si:{tous:[{joue:"le-plan-du-barrage"},{fait:"barrage.crans",min:t,max:t}]},pas:[{t:"geste",geste:"glisser",sur:"chantier-du-barrage",objet:e,defi:"plan-du-barrage",issues:[{id:"bien-place",montre:"Copeau taille, Brindille cale sous l’eau, Firmin crie « Parfait ! » ; le barrage monte d’un cran",effets:[{ajouter:"barrage.crans",de:1}]},{id:"mal-place",aide:!0,montre:"Brindille le pose, il glisse doucement et revient ; Firmin regarde son plan",dit:{qui:"firmin",texte:"Hum… relis mon plan : où est-ce qu’il va ?",emotion:{nom:"curiosite",force:1}}}]}]})),{id:"passerelle-des-castors",tranche:T,lieu:"riviere.hutte",fois:"une",auto:!0,si:{fait:"barrage.crans",min:Er.length},pas:[{t:"temps",montre:"le barrage est fini, l’eau monte derrière lui"},{t:"temps",montre:"les castors posent la passerelle : ils remontent les autres poutres de la dispute et les hissent sur le barrage, en trois coups"},{t:"temps",montre:"au loin, Augustin regarde depuis son moulin et secoue la tête"},{t:"dit",qui:"firmin",texte:"Elle est à toi, passe quand tu veux !",emotion:{nom:"joie",force:2}},{t:"effets",effets:[{mettre:"passerelle",a:!0},{si:{fait:"pont.solidite",vaut:"aucune"},alors:[{mettre:"pont.solidite",a:"legere"}]},{mettre:"barrage",a:"ferme"},{mettre:"plume.a-aide-firmin",a:!0},{evenement:"castors.passerelle",public:!0}]}]},{id:"le-moulin-ralentit",tranche:T,lieu:"riviere.rive-ouest",fois:"une",auto:!0,scene:!0,si:{vue:"moulin.roue",vaut:"lente"},pas:[{t:"temps",montre:"la roue du moulin tourne lentement ; Augustin soupire"},{t:"dit",qui:"augustin",texte:"Depuis que Firmin a fermé son barrage, l’eau n’arrive plus jusqu’à ma roue.",emotion:{nom:"tristesse",force:1,nuance:"amer"},parceQue:!0},{t:"effets",effets:[{evenement:"moulin.ralenti.vu"}]}]},{id:"la-farine-manque",tranche:T,lieu:"village.boulangerie",fois:"une",auto:!0,scene:!0,si:{tous:[{vue:"village.farine",vaut:"rare"},{present:"rosalie"}]},pas:[{t:"dit",qui:"rosalie",texte:"Plus de farine ! Le moulin tourne au ralenti depuis que le barrage est fermé.",emotion:{nom:"tristesse",force:2},parceQue:!0}]},{id:"proposer-la-passe",tranche:T,lieu:"riviere.rive-ouest",fois:"une",ancre:"tas-de-poutres",si:{tous:[{un:[{evenement:"dispute.entendue"},{joue:"voisins-apres-la-tempete"}]},{sait:"passe-a-eau"},{fait:"riviere.voie",vaut:"aucune"}]},pas:[{t:"temps",montre:"Plume déroule le vieux plan entre Augustin et Firmin, devant le tas de poutres"},{t:"dit",qui:"augustin",texte:"Qu’est-ce que tu proposes, Plume ?",emotion:{nom:"curiosite",force:1}},{t:"dit",qui:"plume",texte:"Je propose…",emotion:{nom:"determination",force:1},consigne:!0,cle:"G2"},{t:"geste",geste:"toucher",sur:"tas-de-poutres",defi:"vieux-plan",issues:[{id:"une-passe",effets:[{mettre:"riviere.voie",a:"partagee"},{mettre:"voisins.reconcilies",a:!0},{evenement:"reconciliation.plan",public:!0}]},{id:"un-trou",aide:!0,dit:{qui:"firmin",texte:"Un trou ? Mon lac se viderait !",emotion:{nom:"peur",force:1}}},{id:"un-mur",aide:!0,dit:{qui:"augustin",texte:"Un mur ? L’eau ne passerait plus du tout !",emotion:{nom:"inquietude",force:2}}}]},{t:"dit",qui:"firmin",texte:"Une passe ! Génial !",emotion:{nom:"enthousiasme",force:3}},{t:"dit",qui:"augustin",texte:"Alors on partage les poutres.",emotion:{nom:"joie",force:1,nuance:"apaisé"}}]},{id:"berge-aux-saules",tranche:B,lieu:"riviere.berge-aux-saules",fois:"une",pas:[{t:"dit",qui:"noisette",texte:"Un radeau !",emotion:{nom:"enthousiasme",force:2}},{t:"dit",qui:"moka",texte:"Non, un radeau volant !",emotion:{nom:"malice",force:2,nuance:"lui coupe la parole"}},{t:"temps",montre:"ils tendent leur plan à Plume"},{t:"defi",defi:"plan-du-radeau"},{t:"effets",effets:[{evenement:"plan-du-radeau.lu"}]}]},{id:"poser-un-tronc",tranche:B,lieu:"riviere.berge-aux-saules",fois:"repetable",si:{tous:[{joue:"berge-aux-saules"},{fait:"radeau.troncs",max:4},{non:{fait:"radeau.attache"}}]},pas:[{t:"geste",geste:"glisser",sur:"chantier-du-radeau",defi:"plan-du-radeau",issues:[{id:"pose",effets:[{ajouter:"radeau.troncs",de:1}]},{id:"mauvais-ordre",aide:!0,montre:"les troncs roulent, rien ne casse"}]}]},{id:"reprendre-un-tronc",tranche:B,lieu:"riviere.berge-aux-saules",fois:"repetable",si:{tous:[{joue:"berge-aux-saules"},{fait:"radeau.troncs",min:1},{non:{fait:"radeau.attache"}}]},pas:[{t:"geste",geste:"toucher",sur:"chantier-du-radeau",issues:[{id:"repris",montre:"un tronc retourne au tas",effets:[{ajouter:"radeau.troncs",de:-1}]}]}]},{id:"attacher-avec-la-corde",tranche:B,lieu:"riviere.berge-aux-saules",fois:"une",si:{tous:[{fait:"radeau.troncs",min:4,max:4},{possede:"corde"},{non:{fait:"radeau.attache"}}]},pas:[{t:"geste",geste:"tourner",sur:"chantier-du-radeau",objet:"corde",defi:"plan-du-radeau",issues:[{id:"serre",montre:"Plume glisse la corde, puis la fait tourner pour serrer",effets:[{mettre:"radeau.attache",a:!0}]},{id:"pas-assez",aide:!0}]}]},{id:"attacher-avec-des-lianes",tranche:B,lieu:"riviere.berge-aux-saules",fois:"une",si:{tous:[{fait:"radeau.troncs",min:4,max:4},{non:{possede:"corde"}},{non:{fait:"radeau.attache"}}]},pas:[{t:"geste",geste:"maintenir",sur:"chantier-du-radeau",defi:"plan-du-radeau",issues:[{id:"tresse",montre:"les écureuils tressent des lianes pendant que Plume maintient",effets:[{mettre:"radeau.attache",a:!0}]}]}]},{id:"pousser-le-radeau",tranche:B,lieu:"riviere.berge-aux-saules",fois:"une",si:{fait:"radeau.attache"},pas:[{t:"geste",geste:"maintenir",sur:"chantier-du-radeau",defi:"plan-du-radeau",issues:[{id:"a-l-eau",montre:"le radeau flotte, les écureuils dansent",effets:[{mettre:"radeau",a:"au-ponton"},{mettre:"plume.a-construit-le-radeau",a:!0},{evenement:"radeau.construit"},{recompense:"radeau-construit"}]}]},{t:"a-ecrire",quoi:"réplique des écureuils « On l’essaie ? » et la proposition de traverser tout de suite"}]},{id:"entree-des-grottes",tranche:B,lieu:"grottes.entree",fois:"une",si:{fait:"galerie.corde-guide",vaut:"absente"},pas:[{t:"temps",montre:"Plume s’approche de l’ouverture noire, recule d’un pas ; elle hésite"},{t:"dit",qui:"plume",texte:"Il fait trop noir… Je n’ose pas y aller toute seule.",emotion:{nom:"peur",force:2},cle:"RD1"},{t:"temps",montre:"une inscription gravée à côté d’une vieille cloche"},{t:"dit",qui:"plume",texte:"Oh, une cloche ! Il y a un mot écrit sur la pierre. Lis-le, il dit quoi faire !",emotion:{nom:"surprise",force:1}},{t:"defi",defi:"inscription-de-la-cloche"},{t:"geste",geste:"toucher",sur:"cloche-des-grottes",defi:"inscription-de-la-cloche",issues:[{id:"trois",montre:"un écho, puis des petits pas ; Mamie Bérénice apparaît",effets:[{accompagne:"mamie-berenice"},{evenement:"mamie.venue"}]},{id:"trop",aide:!0,montre:"Mamie rit de loin, dans le noir",dit:{qui:"mamie-berenice",texte:"Hi hi, quel vacarme ! Relis bien la pierre, puis recommence depuis le début !",emotion:{nom:"malice",force:2,nuance:"en riant, de loin"}}},{id:"trop-peu",aide:!0,montre:"seul l’écho répond",dit:{qui:"plume",texte:"Hmm, seul l’écho répond. On relit la pierre, et on recommence depuis le début !",emotion:{nom:"surprise",force:1}}}]},{t:"temps",montre:"à l’entrée, un rouleau de corde pend à un crochet : c’est la corde-guide, à dérouler en avançant"}]},{id:"la-galerie",tranche:B,lieu:"grottes.galerie",fois:"une",si:{fait:"galerie.corde-guide",vaut:"absente"},pas:[{t:"temps",si:{avec:"mamie-berenice"},montre:"il fait tout noir ; Mamie passe devant, déroule la corde et sonne sa clochette ; Plume, qui a peur, suit l’écho à petits pas"},{t:"temps",montre:"à un carrefour, deux plaques gravées"},{t:"dit",qui:"mamie-berenice",texte:"Lis-moi les plaques, je n’ai pas mes lunettes.",emotion:{nom:"malice",force:1}},{t:"temps",montre:"Mamie dit où elle veut aller : « Il faut sortir. » (versions courte et moyenne) ; « Je veux aller là où il y a des arbres. » (version longue)"},{t:"defi",defi:"plaques-du-carrefour"},{t:"geste",geste:"toucher",sur:"carrefour",defi:"plaques-du-carrefour",issues:[{id:"sortie",effets:[{si:{avec:"mamie-berenice"},alors:[{mettre:"mamie.a-guide-plume",a:!0}]},{mettre:"galerie.corde-guide",a:"posee"},{apprendre:"indice.odeur-de-mure"},{apprendre:"indice.tache-violette"},{evenement:"grottes.traversees"},{accompagne:null},{aller:"foret.lisiere"}]},{id:"salle",aide:!0}]},{t:"temps",montre:"Plume sent une odeur de mûre ; à la sortie, elle remarque une tache violette sur la corde ; la corde est nouée au crochet de sortie"}]},{id:"au-ponton",tranche:B,lieu:"port.ponton",fois:"une",si:{tous:[{evenement:"prologue.fini"},{non:{fait:"bateau.navette"}}]},pas:[{t:"temps",montre:"Ondine veut partir tout de suite"},{t:"dit",qui:"perle",texte:"Il n’y a pas assez d’eau pour partir ! Il faut attendre la marée haute.",emotion:{nom:"inquietude",force:1,nuance:"index qui fait non"}},{t:"dit",qui:"perle",si:{moment:["soir"]},texte:"Elle est passée. La prochaine, c’est demain à 4 heures.",emotion:{nom:"calme",force:1}},{t:"dit",qui:"perle",texte:"Lis le panneau : il dit à quelle heure la mer sera haute.",consigne:!0,cle:"BL1",emotion:{nom:"calme",force:1}},{t:"defi",defi:"panneau-des-marees"},{t:"dit",qui:"perle",texte:"Règle la pancarte : à quelle heure on peut partir ?",consigne:!0,cle:"BL2",emotion:{nom:"curiosite",force:1}},{t:"geste",geste:"tourner",sur:"horloge-du-ponton",defi:"panneau-des-marees",issues:[{id:"quatre-heures",effets:[{attendre:"maree-haute"}]},{id:"trop-tot",aide:!0,montre:"Perle montre l’eau trop basse",dit:{qui:"perle",texte:"À cette heure-là, il n’y aura pas assez d’eau. Relis le panneau !",emotion:{nom:"inquietude",force:1,nuance:"index qui fait non"}}}]}]},{id:"choisir-qui-conduit",tranche:B,lieu:"port.ponton",fois:"repetable",ancre:"bateau-des-loutres",si:{tous:[{joue:"au-ponton"},{non:{fait:"bateau.navette"}}]},pas:[{t:"choix",options:["ondine","perle"].map(e=>({id:e,bouton:e==="ondine"?"Ondine conduit":"Perle conduit",si:{non:{fait:"bateau.conductrice",vaut:e}},effets:[{mettre:"bateau.conductrice",a:e}]}))}]},{id:"larguer-l-amarre",tranche:B,lieu:"port.ponton",fois:"une",quand:{repere:"maree-haute"},si:{fait:"bateau.conductrice",parmi:["ondine","perle"]},pas:[{t:"geste",geste:"toucher",sur:"bateau-des-loutres",issues:[{id:"larguee",effets:[{si:{fait:"bateau.conductrice",vaut:"ondine"},alors:[{mettre:"perle.a-vu-ondine-naviguer",a:!0}],sinon:[{mettre:"perle.a-conduit-plume",a:!0}]},{mettre:"bateau.navette",a:!0},{evenement:"bateau.traversee"},{aller:"foret.plage-est"}]}]},{t:"temps",si:Ge,montre:"traversée rapide et joyeuse"},{t:"dit",qui:"ondine",si:Ge,texte:"Accroche-toi, Plume ! On file vers le large !",emotion:{nom:"enthousiasme",force:3,nuance:"crie par-dessus le vent"},cle:"BO1"},{t:"dit",qui:"ondine",si:Ge,texte:"Vogue, vogue, mon bateau, tout là-bas, au bout de l’eau !",emotion:{nom:"joie",force:3,nuance:"chantonne"},cle:"BO2"},{t:"temps",si:Ge,montre:"du ponton, Perle regarde le bateau filer"},{t:"dit",qui:"perle",si:Ge,texte:"Oh ! Elle file tout droit. Elle sait vraiment naviguer !",emotion:{nom:"surprise",force:2,nuance:"impressionnée"},cle:"BO3"},{t:"temps",si:He,montre:"traversée prudente le long de la côte"},{t:"dit",qui:"perle",si:He,texte:"Doucement… Quand on va doucement, on voit plus de choses.",emotion:{nom:"calme",force:1,nuance:"à voix basse"},cle:"BP1"},{t:"temps",si:He,montre:"un dauphin saute à côté du bateau"},{t:"dit",qui:"plume",si:He,texte:"Oh ! Un dauphin !",emotion:{nom:"surprise",force:3,nuance:"émerveillée"},cle:"BP2"},{t:"dit",qui:"perle",si:He,texte:"Il vient me dire bonjour quand je ne fais pas de bruit.",emotion:{nom:"fierte",force:1,nuance:"sourit en coin"},cle:"BP3"},{t:"temps",montre:"le bateau accoste à la crique de la plage est"}]},...Ar("navette-aller","port.ponton","bateau-des-loutres","foret.plage-est"),...Ar("navette-retour","foret.plage-est","petite-crique","port.ponton")];function Ar(e,t,r,n){return[{id:e,tranche:B,lieu:t,fois:"repetable",si:{fait:"bateau.navette"},quand:{repere:"maree-haute"},pas:[{t:"geste",geste:"toucher",sur:r,issues:[{id:"part",effets:[{aller:n}]}]}]}]}const Lr="Mets quatre troncs côte à côte. Attache-les avec deux tours de corde. Quand c’est solide, pousse le radeau dans l’eau.",bu="Un barrage arrête l’eau. Mais si on laisse un passage sur le côté, une passe, l’eau continue de couler. La roue du moulin peut tourner, et le lac reste plein.",qu=[{id:"notice-du-pont",tranche:T,but:"poser les cinq planches dans l’ordre (planches identiques, un prénom à la craie en lettres attachées)",attendu:{type:"ordre",elements:["leo","lola","lili","lino","lulu"]},consigne:"imprimerie",reponse:"etiquette-attachee",mots:["Mets","planches","Léo","Lola","Lili","Lino","Lulu"],constantes:["Léo","Lola","Lili","Lino","Lulu"],erreurs:["confusion de voyelle (Lola/Lulu, Lino/Lili)","ordre mal compris (« pas avant Lola », « juste après Lili »)"],versions:{P1:{texte:`Mets les planches
dans cet ordre :
1. Léo
2. Lola
3. Lili
4. Lino
5. Lulu`},P3:{texte:"D’abord la planche de Léo. Puis celle de Lola. Ensuite Lili, puis Lino. Lulu va en dernier."},P5:{texte:"Commence par la planche de Léo, puis celle de Lola. Ensuite pose Lili, mais pas avant Lola ! Lino vient juste après Lili. Lulu se pose en dernier."}}},{id:"liste-des-fagots",tranche:T,but:"trouver les trois fagots de saule parmi six fagots identiques sauf l’étiquette",attendu:{type:"choisir",parmi:["saule-1","saule-2","saule-3","sureau-1","sureau-2","bouleau-1"],bons:["saule-1","saule-2","saule-3"],combien:3},consigne:"attachee",reponse:"etiquette-imprimerie",mots:["fagots","saule","sureau","bouleau"],constantes:["3","saule","sureau"],erreurs:["négation","confusion saule/sureau (même début)","pronoms « en » et « les » (version longue)"],versions:{P1:{texte:"Il me faut 3 fagots de saule. Pas le sureau !"},P3:{texte:"Apporte 3 fagots de saule. Pas le sureau : il casse ! Pas le bouleau : il est trop lourd."},P5:{texte:"Pour mon barrage, il me faut le bois le plus souple : le saule. Apporte-m’en 3 fagots. Le sureau casse et le bouleau est trop lourd : ne les apporte pas."}}},{id:"plan-dechire",tranche:T,but:"recoller les six morceaux du vieux plan : lire la fin d’un mot au bord de chaque morceau et la poser contre son début (mou-lin, ri-vière, pas-se, bar-rage, grot-tes, che-min)",attendu:{type:"par-objet",reponses:Vn},consigne:"attachee",reponse:"etiquette-imprimerie",mots:["mou","ri","pas","bar","grot","che"],erreurs:["syllabe lue sans former de mot","confusion entre deux débuts proches"],versions:{P1:{texte:"Recolle les morceaux du plan."},P3:{texte:"Le plan est déchiré. Recolle chaque morceau : les deux moitiés doivent faire un mot."},P5:{texte:"Le vieux plan du moulin est déchiré en six morceaux. Sur chaque bord, il reste une moitié de mot. Recolle chaque morceau à la bonne place : les deux moitiés doivent faire un vrai mot."}}},{id:"plan-du-barrage",tranche:T,but:"lire les consignes de position du plan de Firmin et dire où va chaque élément (en bas, dessus, entre, devant)",attendu:{type:"par-objet",reponses:Fi},consigne:"attachee",reponse:"geste",mots:["bas","dessus","entre","devant"],erreurs:["mots de position (dessus/devant, entre)"],versions:{P1:{texte:"La grosse poutre en bas. Les fagots dessus. La boue entre les fagots. Les pierres devant."},P3:{texte:"D’abord, la grosse poutre en bas. Mets les fagots dessus. Bouche les trous avec la boue, entre les fagots. Pour finir, les pierres devant."},P5:{texte:"Mon barrage : la grosse poutre va tout en bas, au fond de l’eau. Les fagots se posent dessus. La boue se glisse entre les fagots pour boucher les trous. Les pierres se mettent devant, pour que le courant ne les arrache pas."}}},{id:"vieux-plan",tranche:T,but:"comprendre la passe à eau, puis choisir parmi trois étiquettes ce que Plume propose à Firmin (une passe, un trou, un mur)",attendu:{type:"un",parmi:["une-passe","un-trou","un-mur"],bon:"une-passe"},consigne:"imprimerie",reponse:"etiquette-attachee",mots:["passe","trou","mur"],constantes:["passe"],versions:{P1:{texte:"Un barrage arrête l’eau. Avec une passe sur le côté, l’eau coule encore."},P3:{texte:bu},P5:{aEcrire:"texte de 8 à 10 lignes, avec le dictionnaire de Barnabé pour « passe »"}}},{id:"plan-du-radeau",tranche:B,but:"construire le radeau avec le bon nombre de troncs, dans le bon ordre",attendu:{type:"ordre",elements:["troncs","attacher","pousser"]},consigne:"imprimerie",reponse:"geste",mots:["Mets","troncs","Attache","corde","Pousse","radeau"],constantes:["quatre","troncs","attache","pousse"],erreurs:["ordre","quantité (quatre troncs, deux tours)","condition (version longue)"],versions:{P1:{texte:"1. Mets quatre troncs. 2. Attache-les. 3. Pousse le radeau."},P3:{texte:Lr},P5:{texte:`${Lr} Si tu n’as pas de corde, demande-nous des lianes. Ne pousse pas le radeau avant d’avoir serré les nœuds, sinon il se défait !`}}},{id:"inscription-de-la-cloche",tranche:B,but:"tirer la corde le bon nombre de fois",attendu:{type:"nombre",valeur:3},consigne:"gravee",reponse:"geste",mots:["Tire","FEU"],constantes:["tire"],versions:{P1:{texte:"Tire vite 3 fois."},P3:{texte:"Pour appeler de l’aide, tire vite 3 fois la corde."},P5:{texte:"Voyageur, pour appeler de l’aide, tire vite la corde autant de fois qu’il y a de lettres dans le mot FEU."}}},{id:"plaques-du-carrefour",tranche:B,but:"Mamie Bérénice dit où elle veut aller ; l’enfant lit les plaques et choisit",attendu:{type:"un",parmi:["sortie","salle"],bon:"sortie"},consigne:"gravee",reponse:"geste",mots:["sortie","salle","haut","cristaux","forêt","lac"],versions:{P1:{parObjet:{sortie:"sortie",salle:"salle"}},P3:{parObjet:{sortie:"Sortie du haut",salle:"Salle des cristaux"}},P5:{parObjet:{sortie:"Vers la forêt, par la sortie du haut",salle:"Vers le lac, par la salle des cristaux"}}}},{id:"panneau-des-marees",tranche:B,but:"lire l’heure de la marée haute (heures entières et demi-heures) et mettre les aiguilles",attendu:{type:"heure",valeur:"16:00"},consigne:"imprimerie",reponse:"aiguilles",mots:["marée","haute","basse","heures","matin","après","midi","demie"],constantes:["4 heures"],erreurs:["lecture de l’heure (petite et grande aiguille)","mauvaise ligne du tableau"],versions:{P1:{texte:"Marée haute : 4 heures de l’après-midi."},P3:{texte:"Aujourd’hui, la marée est haute à 4 heures de l’après-midi. Le bateau part à ce moment-là."},P5:{texte:"Marée basse : 10 heures et demie du matin. Marée haute : 4 heures de l’après-midi."}}}],xu="case",N=1,ju={mila:"Mila",lucien:"Lucien",hector:"Hector",milo:"Milo",lucie:"Lucie"},Yt={"lettre.l1":{cle:"V7",texte:"Une lettre pour moi ? Merci, petite chouette !",emotion:{nom:"joie",force:2,nuance:"polie"}},"lettre.l2":{cle:"V8",texte:"Hmm… du courrier ? Je dormais… Merci !",emotion:{nom:"joie",force:1,nuance:"bâille, ensommeillé"}},"lettre.l3":{cle:"V9",texte:"Enfin ! J’attendais cette lettre depuis trois jours. Merci bien.",emotion:{nom:"joie",force:1,nuance:"soulagé, digne, un rien impatient"}},"lettre.l4":{cle:"V10",texte:"Ma lettre ! Mila l’a cherchée partout ! Merci !",emotion:{nom:"enthousiasme",force:2}},"lettre.l5":{cle:"V11",texte:"Merci, Plume ! Tiens, une pomme pour la route.",emotion:{nom:"tendresse",force:2,nuance:"douce, ensommeillée"}}},en=(e,t,r)=>({id:`trier.l${e}`,tranche:N,lieu:"village.poste",fois:"une",si:r?{joue:r}:{evenement:"sacoche.recue"},pas:[...e===1?[{t:"temps",montre:"trois lettres sur le bureau ; le casier a six cases : Mila, Hector, Lucien, Rosalie, Augustin, Firmin"}]:[],{t:"dit",qui:"barnabe",texte:`Celle-ci est pour ${ju[an[t]]}.`,emotion:{nom:"calme",force:1,nuance:"bougon, lit l’enveloppe"}},...e===1?[{t:"dit",qui:"plume",texte:"Lis les prénoms sur le casier. Touche la bonne case !",emotion:{nom:"determination",force:1},consigne:!0,cle:"R11"}]:[],{t:"geste",geste:"glisser",sur:"casier-de-tri",objet:t,defi:"nom-sur-enveloppe",issues:[{id:"bonne-case",montre:"la lettre se range, petit bruit de papier",dit:{qui:"plume",texte:"Bravo ! Oui, c’est là !",emotion:{nom:"joie",force:2},cle:"R12"},effets:[{evenement:"lettre.triee",avec:{lettre:t}}]},{id:"mauvaise-case",aide:!0,dit:{qui:"barnabe",texte:"Hmpf. Regarde bien.",emotion:{nom:"colere",force:1,nuance:"bougon, sans méchanceté"}}}]}]}),$e=(e,t=[],r)=>({id:`livrer.${e.slice(-2)}`,tranche:N,lieu:"village.rue-de-mirabou",fois:"une",si:{possede:e},pas:[{t:"geste",geste:"glisser",sur:"boites-aux-lettres",objet:e,defi:"nom-sur-enveloppe",issues:[{id:"bonne-boite",montre:"le drapeau se lève ; l’habitant sort",effets:[{retirer:e},{evenement:"lettre.livree",avec:{lettre:e,habitant:an[e]}},...r?[{recompense:r}]:[]]},{id:"mauvaise-boite",aide:!0,montre:"l’habitant ouvre la fenêtre ; la lettre revient dans la sacoche ; aide de lecture (comparer les deux noms)",dit:{qui:xu,texte:"Ce n’est pas pour moi ! Regarde bien le nom.",emotion:{nom:"surprise",force:1,nuance:"amusé, pas fâché"},cle:"V12"}}]},{t:"dit",qui:an[e],texte:Yt[e].texte,cle:Yt[e].cle,emotion:Yt[e].emotion},...t]}),bt=(e,t,r,n,i,s,a={evenement:"sacoche.recue"})=>({id:e,tranche:N,lieu:t,fois:"une",si:a,pas:[{t:"geste",geste:"toucher",sur:r,issues:[{id:"trouvee",montre:i,...s?{dit:{qui:"plume",...s}}:{},effets:[{donner:n}]}]}]}),yr={un:["lettre.l1","lettre.l2","lettre.l3","lettre.l4","lettre.l5"].map(e=>({possede:e}))},Vu=[{donner:"lettre.gisele"},{donner:"lettre.anatole"}],En={tous:[{evenement:"lettre.livree",min:5},{joue:"lettre-sous-le-banc"},{joue:"lettre-des-caisses"}]},Pr={tous:["livrer.l1","livrer.l2","livrer.l3","livrer.l4","livrer.l5","remettre.l7","remettre.l8","remettre.recette"].map(e=>({joue:e}))},An={tous:[{joue:"fin-du-prologue"},{non:{evenement:"prologue.fini"}}]},tn="suzette",Eu=[{sait:"indices-de-margot.lus"},{non:{sait:"tournee.finie"}},{non:{joue:"fin-du-prologue"}}],Au={"village.poste":"village.place","village.rue-de-mirabou":"village.place","village.boulangerie":"village.place","port.quai":"village.place","port.bout-du-quai":"port.quai"},Ue=(e,t,r,n,i)=>n.flatMap(([s,a,o,u,l],m)=>s.map(d=>({lieu:d,si:{tous:[...Eu,t,...u?[u]:[]]},vers:o??Au[d],...i?{mot:i}:{},etape:l?`${e}.${m}`:e,dit:{qui:"plume",texte:a,emotion:r,consigne:!0,cle:`${e}.${m}.${d}`}}))),ze={nom:"determination",force:1},nn={nom:"curiosite",force:1},Lu={tous:[{evenement:"lettre.livree",min:5},{non:{evenement:"lettre.livree",min:6}}]};[...[["village.boulangerie","lettre-recette"],["port.bout-du-quai","lettre.l8"],["village.poste","lettre.l7"]].map(([e,t])=>({lieu:e,si:{possede:t},dit:{qui:"plume",texte:"J’ai une lettre pour quelqu’un, ici !",emotion:ze,consigne:!0,cle:`V5b.${e}`}})),...Ue("G1",yr,{nom:"enthousiasme",force:1},[[["village.poste"],"Nos lettres sont prêtes ! Touche la porte, on sort sur la place."],[["village.place"],"Oh, je vois des boîtes aux lettres, dans cette rue ! Touche la rue de Mirabou : on va distribuer nos lettres.","village.rue-de-mirabou",{non:{evenement:"lettre.livree"}},!0],[["village.place"],"J’ai encore du courrier pour la rue de Mirabou. Touche la rue pour y aller !","village.rue-de-mirabou"],[["village.boulangerie","port.quai","port.bout-du-quai"],"J’ai encore du courrier pour la rue de Mirabou. On retourne au village ?"]]),...Ue("G2",{non:{joue:"lettre-sous-le-banc"}},nn,[[["village.place"],"Regarde le mot de Margot : il me semble qu’on n’a pas encore tout trouvé.",""],[["village.rue-de-mirabou"],"Nos lettres sont dans leur boîte ! Mais relis le mot de Margot : on n’a pas encore tout trouvé. On retourne sur la place ?"],[["village.poste"],"On n’a pas encore tout trouvé. Relis le mot de Margot, puis touche la porte."],[["village.boulangerie","port.quai","port.bout-du-quai"],"Relis le mot de Margot : on n’a pas encore tout trouvé. On retourne au village ?"]],!0),...Ue("G3",{non:{joue:"lettre-des-caisses"}},ze,[[["village.place"],"Margot a dit qu’une lettre file vers le port. Touche le chemin du port, on y va !","port.quai"],[["village.rue-de-mirabou"],"Cinq lettres remises ! Et Margot en a vu une filer vers le port. On retourne sur la place ?",void 0,Lu],[["village.rue-de-mirabou","village.boulangerie"],"Margot a vu une lettre filer vers le port. On retourne sur la place ?"],[["village.poste"],"Margot a vu une lettre filer vers le port. Touche la porte, on y va !"],[["port.bout-du-quai"],"Margot a vu une lettre filer vers le port. On cherche sur le quai ?"]]),...Ue("G4",{possede:"lettre.l7"},ze,[[["village.place"],"J’ai une lettre pour quelqu’un de la poste. Touche la poste, on y retourne !","village.poste"],[["village.rue-de-mirabou","village.boulangerie","port.quai","port.bout-du-quai"],"J’ai une lettre pour quelqu’un de la poste. On retourne au village ?"]]),...Ue("G6",{un:[{possede:"lettre-recette"},{possede:"lettre.l8"}]},nn,[[["village.place","village.rue-de-mirabou","village.poste","village.boulangerie","port.quai","port.bout-du-quai"],"J’ai encore du courrier à donner. Lis l’enveloppe : c’est écrit où il faut aller.",""]]),...Ue("G5",En,ze,[[["village.place"],"On peut encore se promener. Quand tu as fini, va voir Barnabé à la poste !","village.poste"],[["village.rue-de-mirabou","village.boulangerie","port.quai","port.bout-du-quai"],"Quand tu as fini, on retourne voir Barnabé, à la poste."]])];({...Object.fromEntries(["lettre.l1","lettre.l2","lettre.l3","lettre.l4","lettre.l5"].map(e=>[e,"rue de Mirabou"]))});const yu=[{id:"arrivee",tranche:N,lieu:"port.quai",fois:"une",auto:!0,pas:[{t:"temps",montre:"en mer : le bateau d’Ondine la loutre file vers l’île ; Plume est à l’avant"},{t:"dit",qui:"ondine",texte:"Terre en vue ! Regarde, Plume : voilà mon île !",emotion:{nom:"enthousiasme",force:3,nuance:"crie par-dessus le vent"},cle:"M1"},{t:"dit",qui:"plume",texte:"Oh, qu’elle est jolie ! Je vois un phare… et des petites maisons !",emotion:{nom:"joie",force:3,nuance:"émerveillée"},cle:"M2"},{t:"dit",qui:"ondine",texte:"Dis-moi, pourquoi viens-tu chez nous ?",emotion:{nom:"curiosite",force:2},cle:"M3"},{t:"dit",qui:"plume",texte:"J’ai reçu une lettre. Une lettre toute violette !",emotion:{nom:"enthousiasme",force:2},cle:"M4"},{t:"dit",qui:"ondine",texte:"Une lettre violette ? Qui l’a écrite ?",emotion:{nom:"surprise",force:2},cle:"M5"},{t:"dit",qui:"plume",texte:"Je ne sais pas. C’est un mystère !",emotion:{nom:"curiosite",force:2,nuance:"mystérieuse"},cle:"M6"},{t:"dit",qui:"plume",texte:"Et toi, tu m’aides à le découvrir ?",emotion:{nom:"tendresse",force:1},cle:"M7"},{t:"dit",qui:"ondine",texte:"Bien sûr ! Je navigue partout, j’ouvrirai l’œil.",emotion:{nom:"enthousiasme",force:1},cle:"M7a"},{t:"dit",qui:"ondine",texte:"Moi, je rêve de naviguer loin, très loin… Mais d’abord, je te dépose au port. Accroche-toi !",emotion:{nom:"joie",force:2,nuance:"rêveuse, puis entraînante"},cle:"M8"},{t:"temps",montre:"le bateau des loutres accoste"},{t:"dit",qui:"ondine",texte:"Et voilà, tu es arrivée. Bonne chance, Plume !",emotion:{nom:"tendresse",force:2},cle:"M9"},{t:"dit",qui:"plume",texte:"Merci, Ondine ! À bientôt !",emotion:{nom:"joie",force:2},cle:"M10"},{t:"temps",montre:"Plume saute sur le quai, regarde autour d’elle"},{t:"dit",qui:"margot",texte:"Une nouvelle ! Une nouvelle !",emotion:{nom:"enthousiasme",force:3,nuance:"crie"}},{t:"dit",qui:"plume",texte:"Bonjour ! Je m’appelle Plume.",emotion:{nom:"joie",force:2,nuance:"polie, un peu intimidée"},cle:"R5"},{t:"dit",qui:"plume",texte:"Regarde, j’ai reçu cette lettre.",emotion:{nom:"curiosite",force:1},cle:"R6"},{t:"temps",montre:"Plume sort de sa poche la lettre violette"},{t:"dit",qui:"plume",texte:"Lis la lettre avec moi. Quand tu as fini, touche le bouton vert.",emotion:{nom:"calme",force:1},consigne:!0,cle:"R7"},{t:"defi",defi:"lettre-violette-1"},{t:"dit",qui:"margot",texte:"Mirabou ? Tu y es ! Va voir Barnabé à la poste, il a des ennuis.",emotion:{nom:"enthousiasme",force:2,nuance:"parle déjà en repartant"}},{t:"dit",qui:"plume",texte:"Merci ! En route pour la poste !",emotion:{nom:"determination",force:2},cle:"R8"},{t:"temps",montre:"un coup de vent : des lettres passent au-dessus du quai"},{t:"dit",qui:"margot",texte:"Oh ! Des lettres qui volent ! Je les suis !",emotion:{nom:"surprise",force:3},cle:"R8a"},{t:"temps",montre:"Margot s’envole derrière les lettres"},{t:"dit",qui:"plume",texte:"Margot, attends !",emotion:{nom:"inquietude",force:2},cle:"R8b"},{t:"effets",effets:[{evenement:"arrivee"},{apprendre:"indice.encre-violette"},{apprendre:"indice.grosses-lettres"}]}]},{id:"la-sacoche",tranche:N,lieu:"village.poste",fois:"une",si:{evenement:"arrivee"},pas:[{t:"dit",qui:"plume",texte:"Bonjour ! Il y a quelqu’un ?",emotion:{nom:"inquietude",force:1,nuance:"hésitante, dans la pénombre"},cle:"R9"},{t:"temps",montre:"Barnabé assis dans son fauteuil, la jambe plâtrée sur un tabouret, une béquille à côté ; il grogne"},{t:"dit",qui:"barnabe",texte:"Hmpf. Par ici. Attention à ma jambe.",emotion:{nom:"colere",force:1,nuance:"bougon"},cle:"B1"},{t:"dit",qui:"plume",texte:"Oh ! Qu’est-ce qui t’est arrivé ?",emotion:{nom:"inquietude",force:2},cle:"PB1"},{t:"dit",qui:"barnabe",texte:"Le grand coup de vent, hier. Une lettre s’est envolée. J’ai couru derrière… et j’ai raté une marche. Crac !",emotion:{nom:"tristesse",force:1,nuance:"raconte d’un ton bourru ; « Crac ! » plus fort"},cle:"B2"},{t:"dit",qui:"barnabe",texte:"Le docteur m’a mis ce plâtre. Six semaines sans marcher.",emotion:{nom:"tristesse",force:1,nuance:"résigné"},cle:"B3"},{t:"dit",qui:"plume",texte:"Oh non… Ça fait mal ?",emotion:{nom:"inquietude",force:2},cle:"PB2"},{t:"dit",qui:"barnabe",texte:"Un peu. Mais le pire, c’est ça.",emotion:{nom:"tristesse",force:2,nuance:"baisse la voix"},cle:"B4"},{t:"temps",montre:"il montre les lettres en vrac sur le bureau"},{t:"dit",qui:"barnabe",texte:"Quarante ans que je porte le courrier. Jamais un jour de retard. Et aujourd’hui, tout le monde attend ses lettres…",emotion:{nom:"tristesse",force:2,nuance:"fierté blessée"},cle:"B5"},{t:"dit",qui:"barnabe",texte:"Une lettre qui n’arrive pas, c’est quelqu’un qui attend pour rien. Moi aussi, j’attends une lettre. Ma sœur ne m’écrit plus.",emotion:{nom:"tristesse",force:3,nuance:"presque à voix basse, regarde ailleurs"},cle:"B6"},{t:"temps",montre:"il soupire et regarde par la fenêtre"},{t:"dit",qui:"plume",texte:"On peut l’aider, toi et moi ! Je porte les lettres, et tu m’aides à les lire.",emotion:{nom:"determination",force:2,nuance:"chaleureuse"},cle:"PB3"},{t:"dit",qui:"barnabe",texte:"Une chouette facteur ? … Bon. On n’a pas le choix.",emotion:{nom:"gene",force:1,nuance:"bougon, accepte à contrecœur"},cle:"B7"},{t:"temps",montre:"Plume lui montre la lettre violette"},{t:"dit",qui:"plume",texte:"Dis, Barnabé, c’est toi qui m’as écrit ?",emotion:{nom:"curiosite",force:2},cle:"PB4"},{t:"dit",qui:"barnabe",texte:"Moi ? Je n’écris pas en violet.",emotion:{nom:"surprise",force:1,nuance:"un peu vexé"},cle:"B8a"},{t:"temps",montre:"il regarde la lettre de près"},{t:"dit",qui:"barnabe",texte:"Mais celui qui t’a écrit savait que j’étais coincé ici.",emotion:{nom:"curiosite",force:1,nuance:"songeur"},cle:"B8b"},{t:"dit",qui:"barnabe",texte:"… Merci d’être venue. Hmpf.",emotion:{nom:"tendresse",force:1,nuance:"ému, se reprend avec « Hmpf »"},cle:"B9"},{t:"temps",montre:"il tend la sacoche"},{t:"dit",qui:"plume",texte:"Il me tend sa sacoche. Touche-la pour la prendre !",emotion:{nom:"calme",force:1},consigne:!0,cle:"R10"},{t:"geste",geste:"toucher",sur:"bureau",issues:[{id:"prise",montre:"Plume met la sacoche en bandoulière",effets:[{donner:"sacoche"},{donner:"carnet-de-la-fete"},{evenement:"sacoche.recue"}]}]},{t:"dit",qui:"barnabe",texte:"La Grande Lanterne est fendue. Pour la fête, il faudra une lumière, un gâteau, de la musique et des invités.",emotion:{nom:"inquietude",force:1}},{t:"temps",montre:"il ouvre le carnet de la fête : quatre cases vides"}]},en(1,"lettre.l1"),en(2,"lettre.l2","trier.l1"),en(3,"lettre.l3","trier.l2"),{id:"fin-du-tri",tranche:N,lieu:"village.poste",fois:"une",si:{joue:"trier.l3"},pas:[{t:"dit",qui:"barnabe",texte:"Pas mal. Le vent a emporté les autres.",emotion:{nom:"fierte",force:1,nuance:"compliment caché"}},{t:"dit",qui:"plume",texte:"Je les ai vues voler ! Margot les a suivies !",emotion:{nom:"enthousiasme",force:2},cle:"V0"},{t:"temps",montre:"Margot entre en volant par la porte ouverte, sans se poser"},{t:"dit",qui:"margot",texte:"Je ne peux pas m’arrêter, il y en a une qui file vers le port ! Tout est dans mon mot !",emotion:{nom:"enthousiasme",force:2,nuance:"essoufflée, en vol"},cle:"V1"},{t:"temps",montre:"le mot tombe de son bec ; Margot repart par la porte"},{t:"dit",qui:"plume",texte:"Un mot de Margot ! Lis-le : où sont les lettres envolées ?",emotion:{nom:"curiosite",force:2},consigne:!0,cle:"V2"},{t:"defi",defi:"indices-de-margot"},{t:"effets",effets:[{donner:"lettre.l1"},{donner:"lettre.l2"},{donner:"lettre.l3"},{apprendre:"indices-de-margot.lus"}]}]},{id:"colis-de-milo",tranche:N,lieu:"village.poste",fois:"une",ancre:"barnabe",si:{evenement:"sacoche.recue"},pas:[{t:"temps",montre:"Barnabé dicte le mot à écrire sur l’étiquette du colis"},{t:"defi",defi:"colis-de-milo"},{t:"a-ecrire",quoi:"ce que devient le colis de Milo une fois l’étiquette écrite"},{t:"effets",effets:[{evenement:"colis.etiquete"}]}]},{id:"lettre-sous-le-banc",tranche:N,lieu:"village.place",fois:"une",si:{sait:"indices-de-margot.lus"},pas:[{t:"geste",geste:"toucher",sur:"banc",defi:"indices-de-margot",issues:[{id:"dessous",montre:"Plume se penche, regarde dessous, attrape la lettre",dit:{qui:"plume",texte:"Une lettre ! Elle était bien cachée.",emotion:{nom:"joie",force:2},cle:"V4"},effets:[{donner:"lettre.l4"}]},{id:"ailleurs",aide:!0,montre:"Plume regarde derrière le banc ou la fontaine : rien",dit:{qui:"plume",texte:"Relis le mot de Margot.",emotion:{nom:"calme",force:1}}}]}]},{...bt("lettre-du-tilleul","village.rue-de-mirabou","tilleul","lettre.l5","Plume fait un petit vol et attrape la lettre coincée",{cle:"V6",texte:"Oh ! Une lettre tout en haut de l’arbre. Je m’envole !",emotion:{nom:"enthousiasme",force:2}}),si:{tous:[{evenement:"sacoche.recue"},{capacite:"petit-vol"}]}},bt("lettre-de-la-fenetre","village.boulangerie","fenetre","lettre-recette","Plume prend la lettre posée sur le rebord de la fenêtre",{cle:"V13",texte:"Une lettre sur le rebord de la fenêtre !",emotion:{nom:"surprise",force:1}}),bt("lettre-des-caisses","port.quai","caisses","lettre.l7","Plume trouve une lettre entre les caisses du quai",{cle:"V15",texte:"Une lettre, coincée entre les caisses !",emotion:{nom:"joie",force:2}}),bt("lettre-du-filet","port.bout-du-quai","filet-de-peche","lettre.l8","Plume dégage la lettre prise dans le filet",{cle:"V16",texte:"Une lettre prise dans le filet ! Doucement…",emotion:{nom:"determination",force:1,nuance:"concentrée, à mi-voix"}}),$e("lettre.l1",[],"merci.l1"),$e("lettre.l2",[],"merci.l2"),$e("lettre.l3",[],"merci.l3"),$e("lettre.l4"),{...$e("lettre.l5"),pas:$e("lettre.l5").pas.map(e=>e.t==="geste"?{...e,issues:e.issues.map(t=>t.id==="bonne-boite"?{...t,effets:[...t.effets??[],{donner:"pomme"}]}:t)}:e)},{id:"remettre.recette",tranche:N,lieu:["village.boulangerie","village.place"],fois:"une",si:{tous:[{possede:"lettre-recette"},{present:"rosalie"}]},pas:[{t:"geste",geste:"glisser",sur:"rosalie",objet:"lettre-recette",issues:[{id:"donnee",montre:"la recette de sa grand-mère",effets:[{retirer:"lettre-recette"},{mettre:"rosalie.a-retrouve-sa-recette",a:!0},{evenement:"recette.rendue"},{evenement:"lettre.livree",avec:{lettre:"lettre-recette",habitant:"rosalie"}}]}]},{t:"dit",qui:"rosalie",texte:"La recette de ma grand-mère ! Je la croyais perdue… Ce soir, je fais son gâteau au miel. Tu en auras une part !",emotion:{nom:"joie",force:3,nuance:"ému aux larmes"},cle:"V14"}]},{id:"remettre.l7",tranche:N,lieu:"village.poste",fois:"une",si:{possede:"lettre.l7"},pas:[{t:"geste",geste:"glisser",sur:"bureau",objet:"lettre.l7",issues:[{id:"donnee",montre:"une invitation de sa sœur : Barnabé sourit pour la première fois",effets:[{retirer:"lettre.l7"},{evenement:"lettre.livree",avec:{lettre:"lettre.l7",habitant:"barnabe"}}]}]},{t:"dit",qui:"barnabe",texte:"Ma sœur… Elle m’invite chez elle. Hmpf. Ça fait longtemps. … Merci, Plume.",emotion:{nom:"tendresse",force:2,nuance:"ému, voix qui tremble"},cle:"V18"}]},{id:"remettre.l8",tranche:N,lieu:"port.bout-du-quai",fois:"une",si:{possede:"lettre.l8"},pas:[{t:"geste",geste:"glisser",sur:"banc-du-capitaine",objet:"lettre.l8",issues:[{id:"donnee",montre:"des nouvelles de son vieil ami ; il donne une corde",effets:[{retirer:"lettre.l8"},{mettre:"capitaine.a-des-nouvelles",a:!0},{donner:"corde"},{evenement:"lettre.livree",avec:{lettre:"lettre.l8",habitant:"capitaine"}}]}]},{t:"dit",qui:"capitaine",texte:"Des nouvelles… de mon vieil ami. On a navigué ensemble… il y a si longtemps. Tiens, petite. Une bonne corde, ça sert toujours.",emotion:{nom:"tristesse",force:1,nuance:"nostalgique, lent, puis tendre"},cle:"V17"}]},{id:"tournee-finie",tranche:N,lieu:"village.poste",fois:"repetable",si:{tous:[En,{non:Pr},{non:{sait:"tournee.finie"}}]},pas:[{t:"dit",qui:"plume",texte:"Il en reste encore à trouver…",emotion:{nom:"determination",force:1},si:{un:["lettre-sous-le-banc","lettre-du-tilleul","lettre-de-la-fenetre","lettre-des-caisses","lettre-du-filet"].map(e=>({non:{joue:e}}))},cle:"V18d"},{t:"dit",qui:"barnabe",texte:"Alors, ta tournée est finie ?",emotion:{nom:"curiosite",force:1,nuance:"bourru"},consigne:!0,cle:"V18c"},{t:"choix",options:[{id:"fini",bouton:"Oui, c’est fini !",effets:[{apprendre:"tournee.finie"}]},{id:"pas-encore",bouton:"Pas encore"}]}]},{id:"tournee-complete",tranche:N,lieu:"village.poste",fois:"une",si:{tous:[En,Pr,{non:{sait:"tournee.finie"}}]},pas:[{t:"dit",qui:"barnabe",texte:"Toutes les lettres ? Toutes ? Hmpf. Même moi, j’en oubliais toujours une. Bravo, Plume.",emotion:{nom:"fierte",force:2,nuance:"bourru, étonné puis tendre"},cle:"V18e"},{t:"effets",effets:[{apprendre:"tournee.finie"}]}]},{id:"fin-du-prologue",tranche:N,lieu:"village.poste",fois:"une",si:{tous:[{evenement:"lettre.livree",min:5},{sait:"tournee.finie"}]},pas:[{t:"dit",qui:"barnabe",texte:"Plume… Ouvre le tiroir du casier, s’il te plaît.",consigne:!0,emotion:{nom:"gene",force:1,nuance:"bourru, demande un service"},cle:"C1"},{t:"geste",geste:"toucher",sur:"tiroir-du-casier",issues:[{id:"ouvert",montre:"Plume ouvre le tiroir, en sort une vieille casquette poussiéreuse et la donne à Barnabé"}]},{t:"temps",montre:"Barnabé tourne la casquette dans ses mains et souffle la poussière"},{t:"dit",qui:"barnabe",texte:"Je l’ai portée quarante ans. Sous le vent, sous la pluie… pour chaque lettre.",emotion:{nom:"tendresse",force:2,nuance:"nostalgique, à mi-voix"},cle:"C2"},{t:"dit",qui:"barnabe",texte:"Avec ma jambe, je ne peux plus faire la tournée. Toi, tu l’as faite comme une vraie factrice. Hmpf. Elle est à toi.",emotion:{nom:"fierte",force:2,nuance:"bourru, ému, cache son émotion"},cle:"C3"},{t:"temps",montre:"Plume se penche ; Barnabé lui pose la casquette sur la tête"},{t:"dit",qui:"barnabe",texte:"Elle est un peu grande. Tu grandiras dedans.",emotion:{nom:"tendresse",force:1,nuance:"bourru, cache son émotion"},cle:"C4"},{t:"dit",qui:"plume",texte:"Merci, Barnabé. J’en prendrai soin.",emotion:{nom:"tendresse",force:2,nuance:"émue"},cle:"C5"},{t:"dit",qui:"barnabe",texte:"Demain, il y a du courrier pour l’autre rive… mais le pont est tombé.",emotion:{nom:"inquietude",force:1}},{t:"dit",qui:"barnabe",texte:"Deux lettres pour l’autre rive. Garde-les bien au sec.",emotion:{nom:"calme",force:1,nuance:"bourru, tend les deux lettres"},cle:"C6"},{t:"dit",qui:"plume",texte:"Quelle journée ! Il est l’heure de dormir.",emotion:{nom:"joie",force:1,nuance:"un peu fatiguée"},cle:"V19"},{t:"effets",effets:[...Vu,{attendre:"soir"}]}]},{id:"a-l-auberge",tranche:N,lieu:"village.place",fois:"une",si:An,pas:[{t:"geste",geste:"toucher",sur:"auberge",issues:[{id:"trouvee",montre:"Plume va à la porte de l’auberge ; on l’attend sur le seuil"}]},{t:"dit",qui:tn,texte:"Bonsoir ! Entre vite, il fait bon ici. Ton lit est prêt.",emotion:{nom:"tendresse",force:2,nuance:"chaleureuse, voix du soir"},cle:"AU1"},{t:"dit",qui:tn,texte:"Notre chambre est à l’étage. Avec sa jambe, Barnabé ne peut pas monter : il dort à la poste.",emotion:{nom:"tendresse",force:1},cle:"AU1b"},{t:"dit",qui:tn,texte:"Sans ses ronflements, c’est trop calme ici !",emotion:{nom:"malice",force:2,nuance:"taquine, tendre"},cle:"AU1c"},{t:"dit",qui:"plume",texte:"Merci ! Je dors déjà debout…",emotion:{nom:"joie",force:1,nuance:"bâille"},cle:"AU2"},{t:"temps",montre:"Plume entre à l’auberge"},{t:"effets",effets:[{recompense:"fin-du-prologue"},{mettre:"prologue",a:"fini"},{evenement:"prologue.fini",public:!0},{dormir:!0}]}]},{id:"gazette-1",tranche:N,lieu:"village.place",fois:"une",ancre:"panneau-d-affichage",si:{fait:"prologue",vaut:"fini",depuisNuits:1},pas:[{t:"temps",montre:"la première gazette de Margot est affichée ; Plume s’approche, la regarde"},{t:"defi",defi:"gazette-1"},{t:"dit",qui:"plume",texte:"Qu’est-ce qui est tombé ?",emotion:{nom:"curiosite",force:2},consigne:!0,cle:"GZ1"},{t:"geste",geste:"toucher",sur:"panneau-d-affichage",defi:"gazette-1",issues:[{id:"pont",montre:"le dessin du pont tombé"},{id:"phare",aide:!0,montre:"Plume regarde encore la gazette"},{id:"poste",aide:!0,montre:"Plume regarde encore la gazette"}]},{t:"dit",qui:"plume",texte:"Le pont est tombé… Viens, on va voir !",emotion:{nom:"surprise",force:2,nuance:"inquiète"},consigne:!0,cle:"GZ2"},{t:"effets",effets:[{evenement:"gazette.lue",avec:{numero:"1"}},{apprendre:"piste.bateau"},{apprendre:"piste.radeau"}]}]}],Mr="Viens vite à Mirabou. On a besoin de quelqu’un qui sait lire et qui a bon cœur.",Or="Grande nouvelle : une chouette porte le courrier ! Elle a déjà rendu le sourire à Barnabé. Mauvaise nouvelle : le pont du moulin est tombé. Augustin est très triste.",Sr="La fête est pour bientôt : il faut une lumière, un gâteau, de la musique et des invités.",Pu=[{id:"lettre-violette-1",tranche:N,but:"lecture d’accroche, sans piège : Plume la lit avec l’enfant, mot à mot",attendu:{type:"accompagne"},consigne:"attachee",reponse:"aucune",mots:["Mirabou"],constantes:["Mirabou","besoin"],horsSocle:["Viens","besoin"],versions:{P1:{texte:"Viens à Mirabou. On a besoin de toi."},P3:{texte:Mr},P5:{texte:`${Mr} Ne cherche pas qui je suis. Pas encore.`}}},{id:"nom-sur-enveloppe",tranche:N,but:"mettre chaque lettre au bon endroit, sans jamais comparer deux écritures identiques",attendu:{type:"par-objet",reponses:{"lettre.l1":"mila","lettre.l2":"lucien","lettre.l3":"hector","lettre.l4":"milo","lettre.l5":"lucie","lettre.l7":"barnabe","lettre.l8":"capitaine","lettre-recette":"rosalie"}},consigne:"attachee",reponse:"etiquette-imprimerie",mots:["Mila","Milo","Hector","Lucie","Lucien","Rosalie","Augustin","Firmin"],erreurs:["confusion de voyelle (Mila/Milo, la piste occitane du « o »)"],versions:{P1:{parObjet:{"lettre.l1":"Mila","lettre.l2":"Lucien","lettre.l3":"Hector","lettre.l4":"Milo","lettre.l5":"Lucie","lettre.l7":"Barnabé","lettre.l8":"Capitaine Écaille","lettre-recette":"Rosalie"}},P3:{parObjet:{"lettre.l2":"Lucien Loir, 4 rue de Mirabou"},aEcrire:"nom et adresse des enveloppes de Mila, Hector, Milo et Lucie (seule celle de Lucien est écrite)"},P5:{parObjet:{"lettre.l2":"Pour le frère de Lucie","lettre.l1":"Pour la sœur jumelle de Milo"},aEcrire:"enveloppes à déduction pour Hector, Milo et Lucie (seules celles de Lucien et Mila sont écrites)"}}},{id:"indices-de-margot",tranche:N,but:"trouver les lettres envolées (à partir du palier 2, remettre d’abord les morceaux du mot dans l’ordre)",attendu:{type:"lieu",valeur:["village.place"]},consigne:"imprimerie",reponse:"geste",mots:["lettre","sous","banc","place","grand","arbre","rue","port","sacs"],constantes:["sous le banc"],erreurs:["négation (« pas sous celui du port »)","lieu mal lu"],versions:{P1:{texte:"Une lettre est sous le banc. Une autre est au port."},P3:{texte:"Une lettre est sous le banc de la place. Une autre est dans le grand arbre de la rue."},P5:{texte:"La lettre de Milo est sous le banc de la place, pas sous celui du port. Celle de Lucie s’est envolée dans le grand arbre de la rue. Et une lettre pour toi, Barnabé, est tombée entre les sacs du port."}}},{id:"colis-de-milo",tranche:N,but:"écrire sur l’étiquette le mot dicté par Barnabé (un mot d’une dictée réussie à deux étoiles, les moins sûrs d’abord)",attendu:{type:"ecrire-mot-dicte"},consigne:"dite",reponse:"ecrite",facultatif:!0,versions:{}},{id:"gazette-1",tranche:N,but:"lire le premier journal de Margot, qui parle de Plume et donne les pistes pour traverser",attendu:{type:"un",parmi:["pont","phare","poste"],bon:"pont"},consigne:"imprimerie",reponse:"image",constantes:["chouette","pont"],versions:{P1:{texte:"Une chouette est arrivée. Elle porte le courrier. Le pont est tombé ! La fête est pour bientôt."},P3:{texte:`${Or} ${Sr}`},P5:{texte:`${Or} Les castors disent qu’ils peuvent tout réparer. Les écureuils dessinent un radeau. Et Ondine répète que son bateau peut faire le tour par la mer, à marée haute. Mais qui écoutera Ondine ? ${Sr} Et toi, qu’est-ce que tu apportes ?`}}}],ee=2,Mu=3,Et={"lettre.gisele":"alpage","lettre.anatole":"observatoire"},Ou={beau:"beau",variable:"variable",pluie:"pluie",tempete:"tempête"},Tr=[["ondine","Ondine"],["margot","Margot"],["rosalie","Rosalie"]],Cr={debut:"Attention, tempête ! Ne reste pas",mot:"dehors"},Nr=(e,t,r,n)=>({id:e,tranche:t,lieu:r,fois:"une",auto:!0,si:{non:{evenement:"halte.atteinte"}},pas:[{t:"temps",montre:n},{t:"effets",effets:[{aller:"riviere.rive-est"}]}]}),Su=[Nr("vers-la-halte.lisiere",ee,"foret.lisiere","sous les grands arbres, un sentier descend vers une petite halte au bout des rails"),Nr("vers-la-halte.plage",Mu,"foret.plage-est","de la crique, un sentier monte vers la lisière, puis vers une petite halte au bout des rails"),{id:"a-la-halte",tranche:ee,lieu:"riviere.rive-est",fois:"une",auto:!0,pas:[{t:"temps",montre:"une petite halte en hauteur : un quai de bois, un abri, un banc ; derrière, la montagne du Grand Sapin"},{t:"temps",si:{vue:"train.roule",vaut:!0},montre:"le petit train attend au butoir, sa cheminée fume encore"},{t:"temps",montre:"au bout des rails, le butoir et son panneau ; après, la forêt sauvage"},{t:"dit",qui:"plume",texte:"On voit toute la montagne d’ici !",emotion:{nom:"joie",force:3,nuance:"émerveillée"},cle:"RE1"},{t:"temps",montre:"Plume sort de la sacoche les deux lettres de Barnabé"},{t:"effets",effets:[...Object.keys(Et).map(e=>({si:{non:{possede:e}},alors:[{donner:e}]})),{evenement:"halte.atteinte",public:!0}]},{t:"dit",qui:"plume",texte:"Voilà l’autre rive ! Où habitent les gens de mes deux lettres ?",emotion:{nom:"curiosite",force:2},consigne:!0,cle:"RE2"}]},{id:"regarder-au-loin",tranche:ee,lieu:"riviere.rive-est",fois:"une",ancre:"longue-vue",si:{joue:"a-la-halte"},pas:[{t:"geste",geste:"toucher",sur:"longue-vue",issues:[{id:"regarde",montre:"Plume met l’œil à la longue-vue ; tout se rapproche"}]},{t:"temps",montre:"tout là-haut, la Grande Lanterne ; son cristal est fendu, elle brille mal"},{t:"dit",qui:"plume",texte:"La Grande Lanterne ! Son cristal est fendu…",emotion:{nom:"surprise",force:2,nuance:"puis triste"},cle:"RE3"},{t:"temps",montre:"plus bas, l’alpage et ses prés ; sur une colline, le dôme de l’observatoire"},{t:"temps",si:{fait:"riviere.voie",vaut:"firmin"},montre:"sur le lac du barrage, une petite île ; une vieille tour de pierre, avec un fanal éteint"},{t:"effets",effets:[{apprendre:"lanterne.fendue"},{si:{fait:"riviere.voie",vaut:"firmin"},alors:[{apprendre:"piste.fanal-de-l-ile"}]},{evenement:"lanterne.vue"}]}]},{id:"poteau-de-l-est",tranche:ee,lieu:"riviere.rive-est",fois:"une",ancre:"poteau",si:{joue:"a-la-halte"},pas:[{t:"temps",montre:"un poteau à quatre bras ; Plume sort les deux lettres de la sacoche"},{t:"dit",qui:"plume",texte:"Je lis l’adresse, et je cherche le bon chemin.",emotion:{nom:"determination",force:1},consigne:!0,cle:"RE4"}]},...Object.entries(Et).map(([e,t])=>({id:`adresse.${e.slice(7)}`,tranche:ee,lieu:"riviere.rive-est",fois:"une",si:{tous:[{joue:"poteau-de-l-est"},{possede:e}]},pas:[{t:"geste",geste:"toucher",sur:"poteau",objet:e,defi:"poteau-de-l-est",issues:[{id:"bon-bras",montre:`Plume regarde le chemin du bras « ${t} » ; il monte loin`,effets:[{apprendre:`chemin.${t}`},{evenement:"adresse.lue",avec:{lettre:e}}]},{id:"autre-bras",aide:!0,montre:"Plume compare l’adresse et le bras ; ce n’est pas le même mot"}]}]})),{id:"chemins-trouves",tranche:ee,lieu:"riviere.rive-est",fois:"une",auto:!0,si:{tous:Object.keys(Et).map(e=>({joue:`adresse.${e.slice(7)}`}))},pas:[{t:"dit",qui:"plume",texte:"C’est loin, là-haut, et le soir va tomber. J’irai un autre jour.",emotion:{nom:"inquietude",force:1},cle:"RE5"},{t:"effets",effets:[{evenement:"adresses.trouvees"}]}]},{id:"le-barometre",tranche:ee,lieu:"riviere.rive-est",fois:"une",ancre:"station",quand:{moment:["soir"]},si:{tous:[{joue:"a-la-halte"},{non:{evenement:"tempete.annoncee"}}]},pas:[{t:"temps",montre:"le soir tombe ; le vent se lève ; l’aiguille du baromètre a tourné"},{t:"temps",montre:"sous le cadran, un mot du professeur est épinglé"},{t:"dit",qui:"plume",texte:"Le professeur a laissé un mot. Lis-le !",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"RE5a"},{t:"defi",defi:"barometre"},{t:"geste",geste:"toucher",sur:"station",defi:"barometre",issues:[{id:"tempete",montre:"Plume suit l’aiguille du bout de l’aile : elle montre le dernier mot"},...["beau","variable","pluie"].map(e=>({id:e,aide:!0,montre:"Plume regarde encore où pointe l’aiguille"}))]},{t:"dit",qui:"plume",texte:"Une tempête ! Il faut prévenir tout le village !",emotion:{nom:"peur",force:2},cle:"RE6"},{t:"dit",qui:"plume",texte:"L’hirondelle de l’abri vole vite. Et si elle portait un mot ?",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"RE6a"},{t:"geste",geste:"toucher",sur:"hirondelle",issues:[{id:"envoyee",montre:"l’hirondelle sort la tête du nid ; elle est prête"}]},{t:"defi",defi:"mot-de-l-hirondelle"},{t:"dit",qui:"plume",texte:"Elle ne peut aller que chez une personne. À qui j’envoie mon mot ?",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"RE6e"},{t:"choix",options:Tr.map(([e,t])=>({id:e,bouton:`À ${t}`,effets:[{mettre:"tempete.mot",a:e}]}))},{t:"dit",qui:"plume",texte:"Vole, petite hirondelle ! Porte vite mon mot !",emotion:{nom:"enthousiasme",force:2},cle:"RE6b"},{t:"temps",montre:"l’hirondelle prend le mot et file vers le village"},{t:"temps",si:{non:{fait:"tempete.mot",vaut:"margot"}},montre:"le temps passe ; le ciel reste vide"},{t:"temps",montre:"le vent souffle ; au loin, vers le village, deux ailes blanches grandissent"},{t:"dit",qui:"plume",texte:"Là-bas ! La voilà !",emotion:{nom:"joie",force:2},cle:"RE6c"},{t:"temps",montre:"Margot arrive à tire-d’aile ; l’hirondelle rentre au nid"},...Tr.map(([e,t])=>({t:"dit",qui:"margot",si:{fait:"tempete.mot",vaut:e},texte:e==="margot"?"Ton mot est arrivé tout droit chez moi, Plume !":`${t} ne pouvait pas prévenir tout le monde. Elle m’a passé ton mot, mais il est tard !`,emotion:e==="margot"?{nom:"surprise",force:2}:{nom:"inquietude",force:1,nuance:"essoufflée"},cle:`RE6d.${e}`})),{t:"dit",qui:"margot",texte:"Une tempête ? J’y vole ! Tout le monde doit savoir !",emotion:{nom:"determination",force:3},cle:"RE7"},{t:"temps",montre:"Margot file vers le village en criant la nouvelle"},{t:"effets",effets:[{mettre:"plume.a-prevenu-margot",a:!0},{evenement:"tempete.annoncee",public:!0}]}]},{id:"margot-annonce-la-tempete",tranche:ee,fois:"une",auto:!0,quand:{moment:["soir"]},si:{tous:[{evenement:"halte.atteinte"},{non:{evenement:"tempete.annoncee"}},{non:{lieu:"riviere.rive-est"}}]},pas:[{t:"temps",montre:"le vent se lève ; Margot passe au-dessus des toits en criant"},{t:"dit",qui:"margot",texte:"Le baromètre du professeur montre « tempête » ! Tout le monde à l’abri cette nuit !",emotion:{nom:"peur",force:2,nuance:"crie l’alarme"},cle:"RE8"},{t:"effets",effets:[{evenement:"tempete.annoncee",public:!0}]}]}],Tu=[{id:"mot-de-l-hirondelle",tranche:ee,but:`écrire la fin du mot que l’hirondelle emporte : « ${Cr.debut}… »`,attendu:{type:"ecrire-mot-dicte",parmi:[Cr.mot],impose:!0},consigne:"dite",reponse:"ecrite",versions:{}},{id:"poteau-de-l-est",tranche:ee,but:"lire l’adresse écrite sur une lettre et toucher le bras du poteau qui mène chez son destinataire (on ne monte pas encore)",attendu:{type:"par-objet",reponses:Et},consigne:"attachee",reponse:"etiquette-imprimerie",mots:["forêt","alpage","montagne","observatoire"],erreurs:["nom du destinataire lu à la place du lieu","version longue : un autre lieu cité dans l’adresse (« au-dessus de la forêt »)"],versions:{P1:{parObjet:{"lettre.gisele":"Gisèle, alpage","lettre.anatole":"Anatole, observatoire"}},P3:{parObjet:{"lettre.gisele":"Madame Gisèle, la ferme de l’alpage","lettre.anatole":"Professeur Anatole, à l’observatoire"}},P5:{parObjet:{"lettre.gisele":"Madame Gisèle, la ferme de l’alpage, au-dessus de la forêt","lettre.anatole":"Professeur Anatole, à l’observatoire, sur la colline en face de la montagne"}}}},{id:"barometre",tranche:ee,but:"lire le mot du professeur, puis le mot que montre l’aiguille du baromètre (beau, variable, pluie, tempête)",attendu:{type:"un",parmi:Object.keys(Ou),bon:"tempete"},consigne:"attachee",reponse:"geste",mots:["tempête","pluie","variable","beau","Margot"],constantes:["tempête","Margot"],erreurs:["aiguille lue sur le mot voisin","condition « si » (version longue)"],versions:{P1:{texte:"Si l’aiguille montre « tempête », préviens Margot !"},P3:{texte:"Regarde l’aiguille. Si elle montre « tempête », préviens vite Margot : elle dira à tout le monde de rentrer."},P5:{texte:"Chaque soir, regarde l’aiguille. Beau temps ou variable : tout va bien. Pluie : prends ton parapluie. Si l’aiguille montre « tempête », préviens vite Margot : elle dira à tout le village de rentrer."}}}],O=2,ot=["port","remise","boulangerie","riviere","alpage","observatoire"],Jn={port:{lieu:"port.ponton",sur:"bitte-d-amarrage",geste:"tourner"},boulangerie:{lieu:"village.boulangerie",sur:"volets",geste:"toucher"},riviere:{lieu:"riviere.hutte",sur:"grosse-branche",geste:"toucher"}},re=Object.keys(Jn),Mt={alpage:"Gisèle, à l’alpage",observatoire:"Le professeur, à l’observatoire"},be=e=>({fait:"riviere.voie",vaut:e}),Ot=e=>`tempete.place.${e}`,se={capitaine:{qui:"capitaine",nom:"Capitaine Écaille",sait:["noeuds"],lieu:"port",mot:"J’attache bien les cordes. Je marche à petits pas.",surPlace:"Doucement, petite… Une corde, ça se respecte.",emotion:{nom:"tendresse",force:1,nuance:"lent, sûr de lui"}},hector:{qui:"hector",nom:"Hector",sait:["en-haut"],lieu:"boulangerie",mot:"J’attrape tout, même en haut. Je n’aime pas la boue.",surPlace:"D’ici, j’attrape le volet. Et je reste très digne.",emotion:{nom:"fierte",force:2,nuance:"digne, trempé"}},berenice:{qui:"mamie-berenice",nom:"Bérénice",sait:["dans-le-noir"],lieu:"boulangerie",mot:"Je vais bien dans le noir. Je ne vois pas de loin.",surPlace:"Écoute… Ça grince, là-haut !",emotion:{nom:"tendresse",force:1,nuance:"écoute, la main en cornet"}},augustin:{qui:"augustin",nom:"Augustin",sait:["tirer"],lieu:"riviere",mot:"Je tire très fort. Je ne sais pas nager.",surPlace:"Un, deux, trois… Tirez !",emotion:{nom:"determination",force:3}},firmin:{qui:"firmin",nom:"Firmin",sait:["bois","nager"],lieu:"riviere",mot:"Je nage et je coupe le bois. J’ai peur en haut.",surPlace:"Cette branche ? En une minute, c’est réglé !",emotion:{nom:"fierte",force:2,nuance:"vantard"}}},Cu=["rosalie","ondine","perle","lola","castors","ecureuils"],wr={port:{de:"Ondine",texte:"Le bateau tire sur sa corde ! Il faut bien l’attacher."},boulangerie:{de:"Rosalie",texte:"Il fait tout noir ici ! Un volet claque, tout en haut."},riviere:{de:"Lola",texte:"Une grosse branche arrive sur l’eau ! Il faut tirer fort."}},Nu={port:["noeuds"],boulangerie:["en-haut"],riviere:["tirer","bois"]},Bi={port:2,boulangerie:3,riviere:3},wu=[{a:"augustin",b:"firmin",si:{non:{fait:"voisins.reconcilies"}}}],$t=e=>`tempete.plume-a-aide.${e}`,Dn=e=>`tempete.bilan.${e}`,ye=e=>`tempete.resultat.${e}`,U=(e,t)=>({fait:Ot(e),vaut:t}),Iu=e=>({un:Object.keys(se).map(t=>U(t,e))}),_i=e=>({un:wu.map(t=>({tous:[t.si,U(t.a,e),U(t.b,e)]}))}),ki=e=>({un:Object.entries(se).filter(([,t])=>t.sait.some(r=>Nu[e].includes(r))).map(([t])=>U(t,e))}),Ru=[{id:"tempete.commencee",valeurs:"oui-non",depart:!1,definitif:[!0]},{id:"tempete.passee",valeurs:"oui-non",depart:!1,definitif:[!0]},{id:"tempete.veilles",valeurs:"nombre",depart:0},{id:"tempete.plume",valeurs:["aucun",...re],depart:"aucun"},...re.map(e=>({id:$t(e),valeurs:"oui-non",depart:!1})),...[...Object.keys(se),...Cu].map(e=>({id:Ot(e),valeurs:["aucun",...ot],depart:"aucun"})),{id:"tempete.prevenu",valeurs:["aucun",...Object.keys(Mt),"les-deux"],depart:"aucun",definitif:[...Object.keys(Mt),"les-deux"]},{id:"tempete.mot",valeurs:["aucun","margot","ondine","rosalie"],depart:"aucun",definitif:["margot","ondine","rosalie"]},...ot.map(e=>({id:Dn(e),valeurs:["aucun","protege","abime"],depart:"aucun",definitif:["protege","abime"],pourLaFete:!0})),{id:"tempete.voisins-ensemble",valeurs:"oui-non",depart:!1,definitif:[!0],libelle:"Augustin et Firmin ont travaillé ensemble pendant la tempête"},{id:"tempete.loutres-ensemble",valeurs:"oui-non",depart:!1,definitif:[!0],libelle:"Ondine et Perle ont amarré le bateau ensemble pendant la tempête"},{id:"riviere.sans-chenal",valeurs:"oui-non",depart:!1,definitif:[!0],libelle:"Augustin et Firmin se sont réconciliés après la tempête"}];function Ji(e,t){const r=(n,i)=>n===0?[[]]:t.slice(i).flatMap((s,a)=>r(n-1,i+a+1).map(o=>[s,...o]));return{un:r(e,0).map(n=>({tous:n}))}}const Ze=e=>({fait:$t(e)}),$u=e=>({tous:[ki(e),Ji(Bi[e]-1,Object.keys(se).map(t=>U(t,e)))]}),Uu=e=>[...Object.keys(se).map(t=>U(t,e)),Ze(e)],Fu=e=>[{si:{tous:[_i(e),{non:Ze(e)}]},vaut:"abime"},{si:{tous:[ki(e),Ji(Bi[e],Uu(e))]},vaut:"protege"}],Ir={port:"port",remise:"port",boulangerie:"boulangerie",riviere:"riviere"},Gn={riviere:"On a besoin de toi à la rivière !",port:"On a besoin de toi au port !",boulangerie:"On a besoin de toi à la boulangerie !","tout-tient":"Tout tient bon ! Va où tu veux."},Qe=["riviere","port","boulangerie"],Bu=[...ot.map(e=>({id:ye(e),valeurs:["protege","abime"],regles:Ir[e]?Fu(Ir[e]):[{si:{un:[{fait:"tempete.prevenu",vaut:e},{fait:"tempete.prevenu",vaut:"les-deux"}]},vaut:"protege"}],defaut:"abime"})),{id:"tempete.pire",valeurs:["aucun",...re],regles:Qe.map(e=>({si:{vue:ye(e),vaut:"abime"},vaut:e})),defaut:"aucun"},{id:"tempete.manque",valeurs:["aucun",...re],regles:Qe.map(e=>({si:{tous:[Ze(e),{vue:ye(e),vaut:"abime"}]},vaut:e})),defaut:"aucun"},{id:"tempete.nouvelle",valeurs:Object.keys(Gn),regles:[...Qe.map(e=>({si:{tous:[{non:Ze(e)},{non:$u(e)}]},vaut:e})),...Qe.map(e=>({si:{tous:[{non:Ze(e)},{vue:ye(e),vaut:"abime"}]},vaut:e})),...Qe.map(e=>({si:{vue:ye(e),vaut:"abime"},vaut:e}))],defaut:"tout-tient"}],Ln={remise:["piste.lentille-du-capitaine","lentille.trouvee"],port:["bateau.au-ponton","piste.bateau-a-la-crique"],boulangerie:["gateau.habituel","recette.a-inventer"],riviere:["riviere.a-tenu","riviere.a-deborde"],alpage:["chevres.a-l-abri","piste.chevrette"],observatoire:["lumiere.rose","eclats.guirlande"]},_u=[...Object.values(Ln).flat(),"germe.hutte-perchee","germe.moulin-a-vent"],ne={tous:[{fait:"tempete.commencee"},{non:{fait:"tempete.passee"}}]},Ut={port:"port",remise:"remise",boulangerie:"boulangerie",riviere:"rivière",alpage:"alpage",observatoire:"observatoire"},ku={port:"Au port",boulangerie:"À la boulangerie",riviere:"À la rivière"},Me=(e,t)=>({fait:Dn(e),vaut:t}),Ju=[{id:"plan-de-l-ile",lieu:"village.poste",etats:[{id:"nuit",si:ne},{id:"range"}],emplacements:"un emplacement par lieu (le port, la boulangerie, la rivière), avec son nom et son mot d’appel ; les portraits des cinq aides en bas, chacun avec son mot",gestes:"toucher un portrait, puis un lieu (ou le reprendre)",ecriture:"imprimerie",cases:re.map(e=>({id:e,etiquette:Ut[e]}))},{id:"porte-de-la-poste",lieu:"village.poste",etats:[{id:"porte"}],gestes:"toucher pour partir à un poste"},{id:"fenetre-de-la-poste",lieu:"village.poste",etats:[{id:"margot",si:{tous:[ne,{fait:"tempete.veilles",min:1},{fait:"tempete.prevenu",vaut:"aucun"}]}},{id:"fenetre"}],gestes:"toucher Margot sur le rebord"},{id:"bitte-d-amarrage",lieu:"port.ponton",etats:[{id:"nuit",si:ne},{id:"calme"}],gestes:"tourner la corde autour (nœud d’amarrage)"},{id:"volets",lieu:"village.boulangerie",etats:[{id:"claquent",si:ne},{id:"accroches",si:Me("boulangerie","protege")},{id:"ouverts"}],gestes:"toucher le volet qui claque, à l’étage : Hector l’attrape (sans lui, c’est trop haut)"},{id:"corde-du-volet",lieu:"village.boulangerie",etats:[{id:"pend",si:ne},{id:"accrochee",si:Me("boulangerie","protege")},{id:"rangee"}],gestes:"toucher le crochet du mur : Plume y accroche la corde du volet"},{id:"grosse-branche",lieu:"riviere.hutte",etats:[{id:"dans-l-eau",si:ne},{id:"tiree",si:Me("riviere","protege")},{id:"absente"}],gestes:"toucher la lanterne : Plume la lève, on y voit, l’équipe tire la branche"},{id:"vieille-remise",lieu:"port.quai",etats:[{id:"toit-envole",si:Me("remise","abime")},{id:"fermee"}],gestes:"toucher pour regarder dedans (la lentille du vieux phare)"}],St={tous:[ne,{joue:"le-quartier-general"},{fait:"tempete.plume",vaut:"aucun"}]},Du=e=>["protege","abime"].map(t=>({si:{vue:ye(e),vaut:t},alors:[{mettre:Dn(e),a:t}]})),yn={port:{dans:"au ponton, les vagues secouent le bateau des loutres",tache:"Plume tourne la corde autour de la bitte, comme Ondine l’a dessiné",fait:"le nœud tient"},boulangerie:{dans:"à la boulangerie, il fait tout noir ; un volet claque à l’étage",tache:"Hector tient le volet, Plume accroche sa corde au crochet du mur",fait:"le volet ne claque plus"},riviere:{dans:"à la rivière, une grosse branche fonce vers la hutte",tache:"Plume lève la lanterne bien haut pendant que l’équipe tire la branche",fait:"la branche est sur la berge"}},Gu="Je ne sais pas trop faire ça… Mais je reste avec toi.",Hu=e=>{const t=Object.entries(se).filter(([,r])=>r.lieu!==e);return[...Object.entries(se).filter(([r,n])=>n.lieu===e&&!(e==="boulangerie"&&r==="hector")).map(([r,n])=>({t:"dit",qui:n.qui,si:U(r,e),texte:n.surPlace,emotion:n.emotion})),...t.map(([r,n],i)=>({t:"dit",qui:n.qui,si:{tous:[U(r,e),...t.slice(0,i).map(([s])=>({non:U(s,e)}))]},texte:Gu,emotion:{nom:"gene",force:1,nuance:"de bonne volonté"}})),{t:"dit",qui:"plume",si:{non:Iu(e)},texte:"Il n’y a personne… Alors je fais de mon mieux !",emotion:{nom:"determination",force:2,nuance:"un peu seule"}}]},zu=[{t:"dit",qui:"plume",texte:"Il fait trop noir ! On ne voit plus la branche.",emotion:{nom:"peur",force:1},cle:"LA1"},{t:"dit",qui:"plume",consigne:!0,texte:"Touche ma lanterne : je la lève bien haut !",emotion:{nom:"determination",force:2},cle:"LA2"}],Pn={annonce:{qui:"plume",texte:"Ondine a écrit comment faire le nœud. Lis bien, dans l’ordre !",emotion:{nom:"determination",force:1}},trop:{qui:"plume",texte:"Oh là là, quel sac de nœuds ! Relis le mot d’Ondine, puis on recommence depuis le début !",emotion:{nom:"malice",force:2}},tropPeu:{qui:"plume",texte:"Oups, le nœud a glissé ! On relit le mot d’Ondine, et on recommence depuis le début.",emotion:{nom:"surprise",force:1}}},Qu=[{id:"trop",aide:!0,montre:"trop de tours : le nœud glisse, la corde retombe",dit:Pn.trop},{id:"trop-peu",aide:!0,montre:"pas assez de tours : le nœud glisse, la corde retombe",dit:Pn.tropPeu}],ve=U("hector","boulangerie"),Wu=[{t:"dit",qui:"hector",si:ve,texte:"Moi, j’attrape tout ! Touche le volet qui claque.",emotion:{nom:"fierte",force:2,nuance:"digne, trempé"},consigne:!0,cle:"VB1"},{t:"dit",qui:"plume",si:{non:ve},texte:"Un volet claque ! Touche-le, je vais essayer de l’attraper.",emotion:{nom:"determination",force:2},consigne:!0,cle:"VB2"},{t:"geste",geste:"toucher",sur:"volets",issues:[{id:"attrape",si:ve,montre:"Hector déplie son long cou, prend le volet dans son bec et le ferme"},{id:"trop-haut",si:{non:ve},montre:"Plume saute, les bras en l’air ; le volet est bien trop haut"}]},{t:"dit",qui:"hector",si:ve,texte:se.hector.surPlace,emotion:se.hector.emotion},{t:"dit",qui:"hector",si:ve,texte:"Mais si je le lâche, il repart ! Touche le crochet pour attacher la corde.",emotion:{nom:"inquietude",force:2,nuance:"il tient bon, pressé"},consigne:!0,cle:"VB3"},{t:"geste",geste:"toucher",sur:"corde-du-volet",si:ve,issues:[{id:"fait",montre:`${yn.boulangerie.tache} ; ${yn.boulangerie.fait}`}]},{t:"dit",qui:"plume",si:{non:ve},texte:"C’est trop haut pour moi ! Il faut quelqu’un qui attrape tout, même en haut.",emotion:{nom:"inquietude",force:2,nuance:"essoufflée, cherche une idée"},cle:"VB4"}],Xu=e=>{const{lieu:t,sur:r,geste:n}=Jn[e],i=yn[e];return{id:`veille.${e}`,tranche:O,lieu:t,fois:"repetable",ancre:r,si:{tous:[ne,{fait:"tempete.plume",vaut:e}]},pas:[{t:"temps",montre:`dans la nuit et la pluie, ${i.dans}`},{t:"temps",si:_i(e),montre:"les deux fâchés se regardent de travers ; Plume se met entre eux, et ils tirent ensemble"},...Hu(e),...e==="port"?[{t:"defi",defi:"noeud-d-ondine"},{t:"dit",...Pn.annonce,consigne:!0,cle:"NO1"}]:[],...e==="riviere"?zu:[],...e==="boulangerie"?Wu:[{t:"geste",geste:n,sur:r,issues:[{id:"fait",montre:`${i.tache} ; ${i.fait}`},...e==="port"?Qu:[]]}],{t:"temps",montre:"Plume rentre à la poste, ruisselante"},{t:"effets",effets:[{mettre:$t(e),a:!0},{ajouter:"tempete.veilles",de:1},{mettre:"tempete.plume",a:"aucun"},{evenement:"tempete.veille",avec:{poste:e}},{aller:"village.poste"}]}]}},Ku=([e,t])=>({id:`placer.${e}`,tranche:O,lieu:"village.poste",fois:"repetable",ancre:"plan-de-l-ile",si:{tous:[St,{fait:"tempete.veilles",max:2}]},pas:[{t:"defi",defi:`mot.${e}`},{t:"geste",geste:"glisser",sur:"plan-de-l-ile",issues:[...re.map(r=>({id:r,si:{non:U(e,r)},montre:`le portrait de ${t.nom} sur « ${Ut[r]} »`,effets:[{mettre:Ot(e),a:r}]})),{id:"reprendre",si:{non:U(e,"aucun")},montre:`le portrait de ${t.nom} revient en bas du plan`,effets:[{mettre:Ot(e),a:"aucun"}]}]}]}),Zu=[{poste:"port",lieu:"port.ponton",qui:"ondine",protege:"Mon bateau est resté au ponton, parce que la corde était bien attachée !",abime:"Mon bateau est parti tout seul, parce que la corde a glissé. On le retrouvera !",ressenti:{protege:{nom:"joie",force:2,nuance:"soulagée"},abime:{nom:"tristesse",force:1,nuance:"vite courageuse"}}},{poste:"remise",lieu:"port.quai",qui:"capitaine",protege:"Ma vieille remise a tenu, parce que quelqu’un a accroché le toit. Un jour, je te montrerai ce que j’y garde…",abime:"Le toit s’est envolé, parce que personne n’a pu l’accrocher. Mais regarde ce qui brille là-dessous : la lentille du vieux phare !",ressenti:{protege:{nom:"tendresse",force:1,nuance:"mystérieux"},abime:{nom:"surprise",force:2,nuance:"tristesse puis émerveillement"}}},{poste:"boulangerie",lieu:"village.boulangerie",qui:"rosalie",protege:"Ma farine est au sec, parce que le volet a tenu. Le gâteau de la fête est sauvé !",abime:"Ma farine est mouillée, parce que le volet s’est ouvert. J’inventerai un autre gâteau !",ressenti:{protege:{nom:"joie",force:3},abime:{nom:"tristesse",force:1,nuance:"courageuse"}}},{poste:"alpage",qui:"margot",protege:"Là-haut, les brebis sont à l’abri, parce que Gisèle les a rentrées à temps !",abime:"Chevrette s’est échappée, parce que je n’ai pas pu prévenir Gisèle ! Elle saute sur les rochers !",ressenti:{protege:{nom:"joie",force:2},abime:{nom:"inquietude",force:2,nuance:"bavarde, exagère"}}},{poste:"observatoire",qui:"margot",protege:"Les miroirs du professeur sont entiers, parce qu’il les a couverts à temps !",abime:"Des miroirs se sont fêlés, parce que je n’ai pas pu prévenir le professeur. Mais les éclats brillent partout !",ressenti:{protege:{nom:"joie",force:2},abime:{nom:"tristesse",force:1,nuance:"puis émerveillée"}}}],Yu=[{id:"firmin",si:be("firmin"),protege:"Mon grand barrage a tenu, parce qu’on a tiré la branche à temps !",abime:"Mon grand barrage a cédé, parce que la branche l’a frappé. Le lac a baissé…",ressenti:{protege:{nom:"fierte",force:3,nuance:"vantard, soulagé"},abime:{nom:"tristesse",force:2}}},{id:"autres",si:{non:be("firmin")},protege:"Notre hutte est au sec, parce qu’on a tiré la branche à temps !",abime:"Notre hutte est inondée, parce que la branche a bouché la rivière. Tout est mouillé…",ressenti:{protege:{nom:"joie",force:2,nuance:"soulagé"},abime:{nom:"tristesse",force:2}}}],Tt={fait:"tempete.passee"},Rr=(e,t,r,n,i,s,a,o)=>({id:e,tranche:O,...t?{lieu:t}:{},fois:"une",auto:!0,scene:!0,si:{tous:[Tt,r]},pas:[{t:"dit",qui:n,texte:i,emotion:s,parceQue:!0},{t:"effets",effets:[{evenement:"tempete.trace",avec:{poste:a,etat:o}}]}]}),$r=(e,t,r)=>({id:`matin.loutres.${e}`,tranche:O,lieu:"port.ponton",fois:"une",auto:!0,scene:!0,si:{tous:[Tt,{fait:t}]},pas:[{t:"temps",montre:"les deux loutres se tournent vers Plume"},...r.map((n,i)=>({t:"dit",...n,...i?{}:{parceQue:!0}})),{t:"effets",effets:[{evenement:"loutres.reparlent",avec:{conductrice:e}}]}]}),At={fait:"tempete.passee"},Ur={tous:[At,{fait:"tempete.voisins-ensemble"},be("aucune")]},el=["grand-barrage","pas-de-barrage","barrage-bas-avec-passe"],tl=[{id:"brindille",nom:"Brindille",espece:"castor",ou:{matin:"riviere.hutte","apres-midi":"riviere.hutte",soir:"riviere.hutte"},veut:"que tout le monde s’entende",parle:"timide, gentille"}],nl=[{id:"voisins-apres-la-tempete",tranche:O,lieu:"riviere.rive-ouest",fois:"une",auto:!0,si:Ur,pas:[{t:"temps",montre:"Augustin et Firmin sont sur la berge, côte à côte, à regarder l’eau redescendre"},{t:"dit",qui:"augustin",texte:"Cette nuit, on a tiré la même branche, Firmin.",emotion:{nom:"tendresse",force:1,nuance:"las, après la nuit"},cle:"NR1"},{t:"dit",qui:"firmin",texte:"Oui… Mais toi, tu veux que l’eau coule, et moi, qu’elle reste.",emotion:{nom:"tristesse",force:1},cle:"NR2"},{t:"dit",qui:"plume",si:{sait:"passe-a-eau"},texte:"J’ai une idée : le vieux plan du grenier !",emotion:{nom:"enthousiasme",force:2},consigne:!0,cle:"NR3"},{t:"dit",qui:"plume",si:{non:{sait:"passe-a-eau"}},texte:"Écrivez-moi ce que vous voulez, chacun. Je vais trouver.",emotion:{nom:"determination",force:2},consigne:!0,cle:"NR4"},{t:"effets",effets:[{evenement:"voisins.apres-la-tempete"}]}]},{id:"les-deux-mots",tranche:O,lieu:"riviere.rive-ouest",fois:"une",ancre:"tas-de-poutres",si:{tous:[Ur,{joue:"voisins-apres-la-tempete"},{non:{sait:"passe-a-eau"}}]},pas:[{t:"temps",montre:"Augustin et Firmin écrivent chacun un mot ; Plume les lit, puis regarde trois dessins de barrage"},{t:"dit",qui:"plume",texte:"Ils ont écrit chacun un mot. Lis-les : quel barrage leur plaira à tous les deux ?",emotion:{nom:"curiosite",force:1},consigne:!0,cle:"NR4a"},{t:"defi",defi:"les-deux-mots"},{t:"geste",geste:"toucher",sur:"tas-de-poutres",defi:"les-deux-mots",issues:[{id:"barrage-bas-avec-passe",montre:"Plume montre le barrage bas, avec une passe pour l’eau"},{id:"grand-barrage",aide:!0,dit:{qui:"augustin",texte:"Un grand barrage ? L’eau ne coulerait plus jusqu’à ma roue !",emotion:{nom:"inquietude",force:2}}},{id:"pas-de-barrage",aide:!0,dit:{qui:"firmin",texte:"Pas de barrage ? L’eau ne resterait pas !",emotion:{nom:"inquietude",force:2}}}]},{t:"dit",qui:"firmin",texte:"L’eau reste, et elle coule… C’est ça !",emotion:{nom:"enthousiasme",force:2,nuance:"comprend tout à coup"},cle:"NR5"},{t:"dit",qui:"augustin",texte:"Alors on partage les poutres.",emotion:{nom:"joie",force:1,nuance:"apaisé"},cle:"NR6"},{t:"effets",effets:[{mettre:"riviere.voie",a:"partagee"},{mettre:"voisins.reconcilies",a:!0},{mettre:"riviere.sans-chenal",a:!0},{evenement:"reconciliation.tempete",public:!0}]}]},{id:"germe-de-la-hutte-perchee",tranche:O,lieu:"riviere.hutte",fois:"une",auto:!0,si:{tous:[At,be("augustin"),Me("riviere","abime")]},pas:[{t:"temps",montre:"la hutte des castors est sous l’eau ; Augustin arrive avec une planche sous le bras ; Brindille le tire doucement par la manche"},{t:"dit",qui:"brindille",texte:"Augustin… notre hutte est sous l’eau. Tu as des planches ?",emotion:{nom:"gene",force:2,nuance:"timide, demande quand même"},cle:"NR7"},{t:"dit",qui:"augustin",texte:"Hum. Prenez-les. Et cette fois, on la construit plus haut, votre hutte.",emotion:{nom:"tendresse",force:1,nuance:"bourru puis généreux"},cle:"NR8"},{t:"effets",effets:[{apprendre:"germe.hutte-perchee"},{evenement:"germe.reconciliation",avec:{voie:"augustin"}}]}]},{id:"germe-du-moulin-a-vent",tranche:O,lieu:"riviere.hutte",fois:"une",auto:!0,si:{tous:[At,be("firmin"),U("augustin","riviere")]},pas:[{t:"temps",montre:"Lola dort sur le barrage, roulée en boule ; Augustin et Firmin, trempés, regardent le lac"},{t:"dit",qui:"firmin",texte:"Tu es venu, cette nuit. Merci, Augustin.",emotion:{nom:"tendresse",force:2,nuance:"ému"},cle:"NR9"},{t:"dit",qui:"augustin",texte:"Et si on mettait un moulin à vent, là-haut sur la colline ? Pour nous deux.",emotion:{nom:"enthousiasme",force:1,nuance:"propose doucement"},cle:"NR10"},{t:"effets",effets:[{apprendre:"germe.moulin-a-vent"},{evenement:"germe.reconciliation",avec:{voie:"firmin"}}]}]},{id:"ils-chantent",tranche:O,lieu:"riviere.hutte",fois:"une",auto:!0,si:{tous:[At,be("partagee"),{non:{fait:"riviere.sans-chenal"}},U("augustin","riviere"),U("firmin","riviere")]},pas:[{t:"temps",montre:"Augustin et Firmin, côte à côte sur le barrage bas, chantent à tue-tête pendant que l’eau redescend"},{t:"effets",effets:[{evenement:"voisins.chantent"}]}]}],qt=e=>({P1:{texte:e},P3:{texte:e},P5:{texte:e}}),Fr="La tempête est partie ! Cette nuit, une chouette a guidé toute l’équipe. Merci à tous ! Mauvaise nouvelle : l’horloge de la gare est arrêtée.",rl=["horloge","moulin","bateau"],il=[...re.map(e=>({id:`appel.${e}`,tranche:O,but:`lire le petit mot d’appel de ${wr[e].de} : ce qu’il faut à ce lieu (${Ut[e]})`,attendu:{type:"accompagne"},consigne:"imprimerie",reponse:"aucune",versions:qt(wr[e].texte)})),...Object.entries(se).map(([e,t])=>({id:`mot.${e}`,tranche:O,but:`lire le mot de ${t.nom}, puis poser son portrait là où il sera utile`,attendu:{type:"lieu",valeur:[t.lieu]},consigne:"imprimerie",reponse:"geste",erreurs:["le portrait posé d’après le nom ou le dessin, sans lire le mot","la deuxième phrase (ce qu’il ne sait pas faire) prise pour ce qu’il sait faire"],versions:qt(t.mot)})),{id:"noeud-d-ondine",tranche:O,but:"lire le mot d’Ondine : prendre la corde, toucher le poteau autant de fois qu’il y a de tours, puis tirer la corde",attendu:{type:"nombre",valeur:2},consigne:"imprimerie",reponse:"geste",versions:qt("Fais deux tours autour du poteau. Passe la corde dessous. Tire fort !")},...Object.entries(Gn).map(([e,t])=>({id:`nouvelle.${e}`,tranche:O,but:"lire la nouvelle que Margot apporte, puis choisir où Plume va",attendu:e==="tout-tient"?{type:"accompagne"}:{type:"lieu",valeur:[e==="dispute"?"riviere":e.split(".")[0]]},consigne:"imprimerie",reponse:e==="tout-tient"?"aucune":"geste",versions:qt(t)})),{id:"gazette-2",tranche:O,but:"lire la gazette de Margot du matin d’après la tempête, puis toucher l’image de ce qui est arrêté",attendu:{type:"un",parmi:[...rl],bon:"horloge"},consigne:"imprimerie",reponse:"image",constantes:["tempête","horloge"],versions:{P1:{texte:"La tempête est partie. Tout le monde a aidé. Merci ! L’horloge de la gare est arrêtée."},P3:{texte:Fr},P5:{texte:`${Fr} Hector ne sait plus l’heure, et il n’aime pas ça du tout. Et la fête ? Elle aura lieu ! On cherche encore de la musique et des invités.`}}},{id:"les-deux-mots",tranche:O,but:"lire le mot d’Augustin et celui de Firmin, puis choisir le dessin de barrage qui convient aux deux",attendu:{type:"un",parmi:[...el],bon:"barrage-bas-avec-passe"},consigne:"attachee",reponse:"image",mots:["eau","coule","reste"],constantes:["coule","reste"],erreurs:["un seul des deux mots lu","version longue : la raison de chacun prise pour ce qu’il veut"],versions:{P1:{texte:"Augustin : il faut que l’eau coule. Firmin : il faut que l’eau reste."},P3:{texte:"Augustin : il faut que l’eau coule jusqu’à ma roue. Firmin : il faut que l’eau reste dans mon lac."},P5:{texte:"Augustin : il faut que l’eau coule jusqu’à ma roue, sinon le moulin s’arrête. Firmin : il faut que l’eau reste derrière le barrage, sinon ma hutte est à sec."}}}],Br={tous:[St,{fait:"tempete.veilles",min:1,max:2},{fait:"tempete.prevenu",vaut:"aucun"}]},_r={fait:"tempete.mot",vaut:"margot"},rn=e=>({fait:"tempete.veilles",min:e,max:e}),sl=[{id:"retour-a-la-poste",tranche:O,fois:"une",auto:!0,si:{tous:[{evenement:"tempete.annoncee"},{non:{fait:"tempete.commencee"}},{moment:["soir"]}]},pas:[{t:"temps",montre:"le ciel noircit, le vent se lève ; Plume rentre en hâte au village"},{t:"temps",si:{vue:"pont.franchissable",vaut:!0},montre:"elle traverse le pont au-dessus de l’eau qui gronde"},{t:"temps",si:{tous:[{vue:"pont.franchissable",vaut:!1},{fait:"radeau",vaut:"au-ponton"}]},montre:"les écureuils la ramènent sur le radeau, en s’agrippant aux cordes"},{t:"temps",si:{tous:[{vue:"pont.franchissable",vaut:!1},{fait:"radeau",vaut:"aucun"},{fait:"galerie.corde-guide",vaut:"posee"}]},montre:"elle repasse par les grottes en suivant la corde-guide"},{t:"temps",si:{tous:[{vue:"pont.franchissable",vaut:!1},{fait:"radeau",vaut:"aucun"},{fait:"galerie.corde-guide",vaut:"absente"},{fait:"bateau.navette"}]},montre:"le bateau des loutres la ramène au port en dansant sur les vagues"},{t:"temps",montre:"les premières gouttes tombent quand elle pousse la porte de la poste"},{t:"effets",effets:[{mettre:"tempete.commencee",a:!0},{evenement:"tempete.commencee",public:!0},{aller:"village.poste"}]}]},{id:"le-quartier-general",tranche:O,lieu:"village.poste",fois:"une",auto:!0,si:ne,pas:[{t:"temps",montre:"à la poste, la lampe est allumée ; la pluie frappe les vitres ; Barnabé, son plâtre sur un tabouret, a fixé le grand plan de l’île au mur"},{t:"dit",qui:"barnabe",texte:"Hmpf. Je ne peux pas bouger avec ce plâtre. C’est toi le chef, cette nuit.",emotion:{nom:"colere",force:1,nuance:"bougon, mais fait confiance"},cle:"N1"},{t:"temps",montre:"on frappe à la porte"},{t:"dit",qui:"barnabe",texte:"Hmpf. Qui frappe, par ce temps ?",emotion:{nom:"surprise",force:1,nuance:"bougon"},cle:"N18"},{t:"temps",montre:"la porte s’ouvre : une vieille taupe entre, toute mouillée"},{t:"dit",qui:"mamie-berenice",si:{non:{evenement:"mamie.venue"}},texte:"Bonsoir… Je m’appelle Bérénice. Il pleut jusque dans ma maison. Je peux m’abriter ici ?",emotion:{nom:"gene",force:1,nuance:"douce, trempée"},cle:"N19"},{t:"dit",qui:"mamie-berenice",si:{non:{non:{evenement:"mamie.venue"}}},texte:"C’est moi, petite chouette. Il pleut jusque dans ma maison… Je peux m’abriter ici ?",emotion:{nom:"tendresse",force:1,nuance:"douce, trempée"},cle:"N20"},{t:"dit",qui:"barnabe",texte:"Entre, Bérénice. Mets-toi près du poêle.",emotion:{nom:"tendresse",force:1,nuance:"bourru, accueillant"},cle:"N21"},{t:"dit",qui:"mamie-berenice",texte:"Je ne vois plus très bien. Alors j’écoute… Et cette nuit, je peux aider.",emotion:{nom:"determination",force:1,nuance:"douce"},cle:"N22"},{t:"temps",montre:"Mila et Milo trient les petits mots d’appel qui arrivent ; en bas du plan, les portraits de ceux qui peuvent aider, chacun avec son mot"},{t:"temps",montre:"sur la porte, un mot des loirs : ils dorment, ils ne viendront pas"},{t:"dit",qui:"firmin",si:be("augustin"),texte:"Je boude encore. Mais ma queue, elle, veut bien aider !",emotion:{nom:"colere",force:1,nuance:"boudeur, de bonne volonté"},cle:"N23"},{t:"dit",qui:"augustin",si:be("firmin"),texte:"Hum. Je suis encore fâché. Mais une tempête, c’est une tempête.",emotion:{nom:"colere",force:1,nuance:"bourru, de bonne volonté"},cle:"N24"},{t:"dit",qui:"barnabe",texte:"La tempête va faire des dégâts, cette nuit. Toute seule, tu ne peux pas tout protéger.",emotion:{nom:"inquietude",force:1,nuance:"grave, posé"},cle:"N1b"},{t:"dit",qui:"barnabe",texte:"Alors on forme une équipe ! Chacun part protéger un lieu.",emotion:{nom:"determination",force:2,nuance:"bourru, entraînant"},cle:"N1c"},{t:"dit",qui:"barnabe",texte:"Choisis bien, Plume. Lis ce qu’il faut à chaque lieu, et ce que chacun sait faire. Sinon, le lieu sera abîmé.",emotion:{nom:"inquietude",force:2,nuance:"sérieux, appuyé"},cle:"N1d"},...re.map(e=>({t:"defi",defi:`appel.${e}`})),{t:"dit",qui:"plume",texte:"Qui va où ? Je lis leurs mots, et je pose les portraits sur le plan.",emotion:{nom:"determination",force:2},consigne:!0,cle:"N2"},{t:"effets",effets:[{evenement:"tempete.qg"}]}]},...Object.entries(se).map(Ku),{id:"changer-l-equipe",tranche:O,lieu:"village.poste",fois:"repetable",ancre:"plan-de-l-ile",si:{tous:[St,{fait:"tempete.veilles",min:1,max:2},{non:{vue:"tempete.manque",vaut:"aucun"}}]},pas:[...re.map(e=>({t:"dit",qui:"barnabe",si:{vue:"tempete.manque",vaut:e},texte:`${ku[e]}, il faut encore de l’aide. Tu veux changer l’équipe ?`,emotion:{nom:"inquietude",force:1,nuance:"bourru, sans reproche"},consigne:!0,cle:`N63.${e}`})),{t:"choix",options:[{id:"changer",bouton:"Changer l’équipe"},{id:"garder",bouton:"Garder l’équipe"}]}]},{id:"partir-en-veille",tranche:O,lieu:"village.poste",fois:"repetable",ancre:"porte-de-la-poste",si:{tous:[St,{fait:"tempete.veilles",max:2}]},pas:[{t:"temps",si:{fait:"tempete.veilles",min:1},montre:"un peu plus tard, dans la nuit"},{t:"temps",montre:"Margot entre par la fenêtre, trempée, un petit papier dans le bec"},{t:"dit",qui:"margot",si:rn(0),texte:"Quelqu’un a besoin de ton aide ! Je te laisse mon message ! Moi, je repars vite surveiller l’île !",emotion:{nom:"inquietude",force:2,nuance:"essoufflée"},cle:"N25"},{t:"dit",qui:"margot",si:rn(1),texte:"Encore un message pour toi ! Il est tout mouillé. Moi aussi ! Je repars surveiller l’île !",emotion:{nom:"inquietude",force:2,nuance:"essoufflée, drôle"},cle:"N26"},{t:"dit",qui:"margot",si:rn(2),texte:"Dernier message pour toi ! … Atchoum ! Allez, je repars !",emotion:{nom:"inquietude",force:1,nuance:"enrhumée, drôle"},cle:"N27"},{t:"temps",montre:"Margot laisse son message et repart par la fenêtre"},...Object.keys(Gn).map(e=>({t:"defi",defi:`nouvelle.${e}`,si:{vue:"tempete.nouvelle",vaut:e}})),{t:"dit",qui:"plume",texte:"C’est à moi d’y aller ! Où est-ce qu’on a besoin de moi ?",emotion:{nom:"determination",force:1},consigne:!0,cle:"N3"},{t:"choix",options:re.map(e=>({id:e,bouton:Ut[e],effets:[{mettre:"tempete.plume",a:e},{aller:Jn[e].lieu}]}))}]},...re.map(Xu),{id:"prevenir-la-haut",tranche:O,lieu:"village.poste",fois:"une",ancre:"fenetre-de-la-poste",si:{tous:[Br,{non:_r}]},pas:[{t:"temps",montre:"Margot entre par la fenêtre et regarde vers la montagne"},{t:"dit",qui:"margot",texte:"Là-haut aussi, ça souffle ! Et je n’ai que deux ailes. Je préviens qui ?",emotion:{nom:"inquietude",force:2},consigne:!0,cle:"N28"},{t:"choix",options:Object.keys(Mt).map(e=>({id:e,bouton:Mt[e],effets:[{mettre:"tempete.prevenu",a:e},{evenement:"tempete.prevenu",avec:{qui:e}}]}))},{t:"dit",qui:"margot",texte:"J’y vole ! J’y vole !",emotion:{nom:"determination",force:3,nuance:"file déjà"},cle:"N30"}]},{id:"tous-prevenus-la-haut",tranche:O,lieu:"village.poste",fois:"une",ancre:"fenetre-de-la-poste",si:{tous:[Br,_r]},pas:[{t:"temps",montre:"Margot entre par la fenêtre et regarde vers la montagne"},{t:"dit",qui:"margot",texte:"Là-haut aussi, ça souffle ! Mais j’ai eu le temps : Gisèle et le professeur sont prévenus !",emotion:{nom:"fierte",force:2},cle:"N28b"},{t:"effets",effets:[{mettre:"tempete.prevenu",a:"les-deux"},{evenement:"tempete.prevenu",avec:{qui:"les-deux"}}]}]},{id:"fin-de-la-nuit",tranche:O,lieu:"village.poste",fois:"une",auto:!0,si:{tous:[ne,{fait:"tempete.veilles",min:3}]},pas:[{t:"temps",montre:"le vent faiblit ; Margot s’ébroue près du poêle"},{t:"dit",qui:"mamie-berenice",texte:"Écoute… Le vent s’en va. Moi aussi, je rentre.",emotion:{nom:"tendresse",force:1,nuance:"écoute, puis sourit"},cle:"N38"},{t:"temps",montre:"Bérénice sort dans la nuit qui se calme"},{t:"dit",qui:"barnabe",texte:"Tout le monde est parti ? Ferme la porte à clé, Plume. Et au lit.",emotion:{nom:"tendresse",force:1,nuance:"bougon, fatigué"},cle:"N39"},{t:"effets",effets:[{dormir:!0}]}]},{id:"le-matin-d-apres",tranche:O,fois:"une",auto:!0,si:{tous:[ne,{moment:["matin"]}]},pas:[{t:"temps",montre:"au matin, le ciel est lavé ; le village est mouillé, des branches et des tuiles partout"},{t:"effets",effets:[...ot.flatMap(Du),...ot.map(e=>({si:{vue:ye(e),vaut:"protege"},alors:[{apprendre:Ln[e][0]}],sinon:[{apprendre:Ln[e][1]}]})),{si:{tous:[{fait:$t("riviere")},U("augustin","riviere"),U("firmin","riviere"),{non:{fait:"voisins.reconcilies"}}]},alors:[{mettre:"tempete.voisins-ensemble",a:!0}]},{mettre:"tempete.passee",a:!0},{evenement:"tempete.passee",public:!0},{evenement:"horloge.arretee",public:!0}]}]},{id:"gazette-2",tranche:O,lieu:"village.place",fois:"une",ancre:"panneau-d-affichage",si:Tt,pas:[{t:"temps",montre:"sur la place, la gazette de Margot est affichée ; Plume s’approche"},{t:"dit",qui:"plume",texte:"Le journal de Margot ! Lis la nouvelle avec moi.",emotion:{nom:"curiosite",force:2},consigne:!0,cle:"N61a"},{t:"defi",defi:"gazette-2"},{t:"dit",qui:"plume",texte:"Qu’est-ce qui est arrêté ?",emotion:{nom:"surprise",force:1,nuance:"curieuse"},consigne:!0,cle:"N62"},{t:"geste",geste:"toucher",sur:"panneau-d-affichage",defi:"gazette-2",issues:[{id:"horloge",montre:"Plume montre l’image de l’horloge"},{id:"moulin",aide:!0},{id:"bateau",aide:!0}]},{t:"dit",qui:"hector",texte:"L’horloge de la gare s’est arrêtée ! Je ne sais plus l’heure. C’est affreux.",emotion:{nom:"inquietude",force:3,nuance:"catastrophé, très digne"},cle:"N48"},{t:"effets",effets:[{evenement:"gazette.lue",avec:{numero:"2"}}]}]},...Zu.flatMap(e=>["protege","abime"].map(t=>Rr(`matin.${e.poste}.${t}`,e.lieu,Me(e.poste,t),e.qui,e[t],e.ressenti[t],e.poste,t))),$r("ondine","perle.a-vu-ondine-naviguer",[{qui:"perle",texte:"Ondine, la prochaine fois, tu conduiras toute seule, parce que tu as filé tout droit jusqu’à la crique !",emotion:{nom:"fierte",force:2,nuance:"solennelle, puis un sourire"},cle:"BO4"},{qui:"ondine",texte:"Toute seule ? Oh, merci, Perle ! J’irai loin, très loin… et je reviendrai à l’heure !",emotion:{nom:"enthousiasme",force:3},cle:"BO5"}]),$r("perle","perle.a-conduit-plume",[{qui:"perle",texte:"Avec Plume, on a vu un dauphin, parce qu’on allait tout doucement. Je l’ai raconté à tout le village !",emotion:{nom:"fierte",force:3},cle:"BP4"},{qui:"ondine",texte:"Un dauphin ? Moi, je vais trop vite, je n’en vois jamais ! La prochaine fois, j’irai doucement.",emotion:{nom:"surprise",force:2,nuance:"rit d’elle-même"},cle:"BP5"}]),{id:"matin.mot-bien-envoye",tranche:O,fois:"une",auto:!0,scene:!0,si:{tous:[Tt,{fait:"tempete.prevenu",vaut:"les-deux"}]},pas:[{t:"dit",qui:"margot",texte:"J’ai pu prévenir tout le monde, parce que ton mot est arrivé vite !",emotion:{nom:"joie",force:2,nuance:"reconnaissante"},parceQue:!0,cle:"N47b"},{t:"effets",effets:[{evenement:"tempete.mot-utile"}]}]},...Yu.flatMap(e=>["protege","abime"].map(t=>Rr(`matin.riviere.${e.id}.${t}`,"riviere.hutte",{tous:[e.si,Me("riviere",t)]},"firmin",e[t],e.ressenti[t],"riviere",t))),...nl],kr=[...Ss,...mu,...Ru,...iu,...Xs],Jr=(e,t)=>e.map(r=>t[r.id]?{...r,sorties:[...r.sorties,...t[r.id]]}:r),al={id:"plume-et-la-grande-lanterne",depart:{lieu:"port.quai",jour:1,moment:"matin"},temps:Fs,portage:{max:1,avec:{capacite:"porter-lourd",max:2}},faits:[...kr,...Ws.filter(e=>!kr.some(t=>t.id===e.id))],vues:[...Us,...Bu,...su,...Zs],lieux:[...Jr(Bs,Yo),...Jr(Zo,ia),...ra],elements:[...$s,...Ju,...au,...ua],personnages:[...Rs,...tl,...eu],objets:[...Is,...nu,...sa],connaissances:[...ws,..._u,...ru,...oa],capacites:Ns,recompenses:[...Cs,...aa],melanges:Ts,moments:[...yu,...hu,...vu,...Su,...sl,...uu,...pi],defis:[...Pu,...qu,...gu,...Tu,...il,...lu,...ma],caracteres:Xo,garanties:[{type:"seul-auteur",evenement:"riviere.traversee",moment:"riviere-traversee",libelle:"seule l’arrivée sur la rive est résout la rivière"},{type:"ouvre",moment:"pont-repare",alors:{vue:"rive-est.accessible",vaut:!0},libelle:"le pont réparé ouvre la rive est"},{type:"ouvre",moment:"passerelle-des-castors",alors:{vue:"rive-est.accessible",vaut:!0},libelle:"la passerelle ouvre la rive est"},{type:"ouvre",moment:"pousser-le-radeau",alors:{vue:"rive-est.accessible",vaut:!0},libelle:"le radeau ouvre la rive est"},{type:"ouvre",moment:"la-galerie",alors:{vue:"rive-est.accessible",vaut:!0},libelle:"la corde-guide ouvre la rive est"},{type:"ouvre",moment:"larguer-l-amarre",alors:{vue:"rive-est.accessible",vaut:!0},libelle:"la navette ouvre la rive est"},{type:"ouvre",moment:"fin-du-prologue",alors:{possede:"lettre.gisele"},libelle:"Barnabé donne les lettres de la rive est"},{type:"ouvre",moment:"a-la-halte",alors:{possede:"lettre.anatole"},libelle:"à la halte, Plume a les lettres de la rive est"},{type:"seul-auteur",evenement:"halte.atteinte",moment:"a-la-halte",libelle:"seule l’arrivée à la halte la marque"},{type:"seul-auteur",evenement:"tempete.passee",moment:"le-matin-d-apres",libelle:"seul le matin d’après fait passer la tempête"},{type:"ouvre",moment:"proposer-la-passe",alors:{fait:"voisins.reconcilies"},libelle:"la passe réconcilie les voisins"},{type:"ouvre",moment:"pont-partage",alors:{vue:"rive-est.accessible",vaut:!0},libelle:"le pont partagé ouvre la rive est"},{type:"ouvre",moment:"le-matin-d-apres",alors:{vue:"montagne.ouverte",vaut:!0},libelle:"le matin d’après ouvre la forêt et la montagne"},{type:"ouvre",moment:"le-tableau-d-enquete",alors:{fait:"enquete.ouverte"},libelle:"Barnabé ouvre le tableau d’enquête"},{type:"seul-auteur",evenement:"la-haut.fini",moment:"retour-de-la-montagne",libelle:"seul le retour de la montagne finit la journée là-haut"},{type:"seul-auteur",evenement:"lanterne.rallumee",moment:"rallumer-la-lanterne",libelle:"seul l’appui long de l’enfant rallume la Grande Lanterne"},{type:"seul-auteur",evenement:"fete.faite",moment:"la-carte-postale",libelle:"seule la carte postale finit la fête"}]},P=al,ol={compagnon:"owl",portes:[],outils:[]},Di={A:"augustin",B:"firmin",passe:"partagee",aucune:"aucune"},ul={"riviere.voie":"aucune","tempete.bilan.observatoire":"aucun","fete.lumiere":"aucune","tempete.bilan.remise":"aucun","tempete.bilan.alpage":"aucun",chevrette:"aucune","gisele.promet-le-lait":!1,"rosalie.a-retrouve-sa-recette":!1,"mystere.devine":!1,"mystere.resolu":!1,"secret.barnabe":!1,"rosalie.tarte-offerte":!1,"pepin.rencontre":!1,"pepin.poeme":"aucun","horloge.etat":"arretee","fete.heure":!1};function ll(e,t){const r=vi(P,Io(JSON.parse(Wo)).parties.robot).etat,n=e({...r,faits:{...r.faits,...ul}});return Ca(P,{...n,faits:{...n.faits,"guet.fait":!0}},t)}const cl=e=>({voie:Object.keys(Di).find(t=>t===e.get("voie"))??"A",miroir:e.get("miroir")==="eclats"?"eclats":"rose",pepin:e.get("pepin")!=="0",mystere:e.has("mystere"),horloge:["juste","lente"].find(t=>t===e.get("horloge"))??"arretee",lentille:e.has("lentille")}),ml=e=>t=>({...t,faits:{...t.faits,"riviere.voie":Di[e.voie],"rosalie.a-retrouve-sa-recette":!0,"gisele.promet-le-lait":!0,"fete.lumiere":e.miroir==="rose"?"rose":"guirlande","tempete.bilan.observatoire":e.miroir==="rose"?"protege":"abime","pepin.rencontre":e.pepin,"mystere.resolu":e.mystere,"horloge.etat":e.horloge,"tempete.bilan.remise":e.lentille?"abime":"protege"}}),pl=(e,t)=>Do(P,e,t,r=>r.lieu==="village.place"),dl=e=>({...ol,dictables:e}),Ve="plume.aventure.souvenirs.essai"+(ie===Se?"":"."+ie),Gi=1,fl=["pont","passerelle","radeau","grottes","crique"],Dr=["aucune","augustin","firmin","partagee"],Mn=()=>({version:Gi,faits:{},indices:[],traversees:[]}),fe=(e,t)=>e.find(r=>r===t)??null,Gr=e=>!!e&&typeof e=="object"&&!Array.isArray(e),vl=e=>typeof e=="string"||typeof e=="boolean"||typeof e=="number"&&Number.isFinite(e),Hi=e=>typeof e=="string"&&e.startsWith("indice."),gl="enquete.pose.",hl="fete.invite.",Hr=e=>!!e.libelle||!!e.pourLaFete;function bl(e){const t=Mn();return!Gr(e)||e.version!==Gi||(Gr(e.faits)&&(t.faits=Object.fromEntries(Object.entries(e.faits).filter(r=>vl(r[1])))),Array.isArray(e.indices)&&(t.indices=[...new Set(e.indices.filter(Hi))]),Array.isArray(e.traversees)&&(t.traversees=[...new Set(e.traversees.flatMap(r=>fe(fl,r)??[]))])),t}class zr{constructor(t,r){this.stock=t,this.secours=r}stock;secours;lire(){try{const t=this.secours.getItem(Ve)??this.stock?.getItem(Ve);return t?bl(JSON.parse(t)):Mn()}catch{return Mn()}}ecrire(t){const r=JSON.stringify(t);try{if(!this.stock)throw new Error("pas de mémoire");this.stock.setItem(Ve,r),this.secours.removeItem(Ve)}catch{this.secours.setItem(Ve,r)}}effacer(){this.secours.removeItem(Ve);try{this.stock?.removeItem(Ve)}catch{}}retenir(t,r,n,i){const s=this.lire();for(const a of t.faits){const o=n.faits[a.id]??a.depart;Hr(a)&&o!==a.depart&&o!==r.faits[a.id]&&(s.faits[a.id]=o)}for(const a of n.sait)Hi(a)&&!r.sait.includes(a)&&!s.indices.includes(a)&&s.indices.push(a);i&&!s.traversees.includes(i)&&s.traversees.push(i),this.ecrire(s)}reposer(t,r){const n=this.lire(),i={...r.faits},s=(a,o)=>a.valeurs==="nombre"?typeof o=="number":a.valeurs==="oui-non"?typeof o=="boolean":a.valeurs.includes(String(o));for(const a of t.faits){const o=n.faits[a.id];o!==void 0&&Hr(a)&&s(a,o)&&(i[a.id]=o)}return{...r,faits:i,sait:[...new Set([...r.sait,...n.indices])]}}completer(t){const r=this.lire();if(Object.keys(r.faits).length||r.indices.length||r.traversees.length)return;const n=new URLSearchParams(t.laHaut),i=fe(Dr,t.voie),s=fe(["ondine","perle"],t.conduit);i&&i!=="aucune"&&(r.faits["riviere.voie"]=i),s&&(r.faits["bateau.conductrice"]=s,r.traversees.push("crique")),t.berenice==="1"&&(r.faits["mamie.a-guide-plume"]=!0,r.traversees.push("grottes"));for(const a of["alpage","observatoire"]){const o=fe(["protege","abime"],n.get(a));o&&(r.faits[`tempete.bilan.${a}`]=o)}Object.keys(r.faits).length&&this.ecrire(r)}fait(t){return this.lire().faits[t]??null}voie(){return fe(Dr,this.fait("riviere.voie"))??(this.traversees().length?"aucune":null)}traversees(){return this.lire().traversees}bilan(t){return fe(["protege","abime"],this.fait(`tempete.bilan.${t}`))}chevrette(){return fe(["clochette","au-sommet"],this.fait("chevrette"))}lumiere(){return fe(["rose","guirlande"],this.fait("fete.lumiere"))}conductrice(){return fe(["ondine","perle"],this.fait("bateau.conductrice"))}mamieAGuide(){return this.fait("mamie.a-guide-plume")===!0}indices(){return{sus:this.lire().indices,poses:this.apres(gl).map(t=>"indice."+t)}}invites(){return this.apres(hl)}apres(t){return Object.entries(this.lire().faits).flatMap(([r,n])=>n===!0&&r.startsWith(t)?[r.slice(t.length)]:[])}}function ql(){if(typeof window>"u")return null;let e=window;try{for(;e!==e.parent&&typeof e.parent.location.hash=="string";)e=e.parent}catch{}return e}function Qr(e=new Map){return{getItem:t=>e.get(t)??null,setItem:(t,r)=>{e.set(t,r)},removeItem:t=>{e.delete(t)}}}const xl=["tableau","depart","jeu","livrer"];function jl(){const e=ql();if(!e)return new zr(null,Qr());const t=new URLSearchParams(e.location.hash.slice(1));let r=null;try{r=xl.some(n=>t.has(n))?null:localStorage}catch{}return new zr(r,e.souvenirsDEssai??=Qr())}const zi=jl(),Vl={pistache:.93,boulon:.9,gribouille:.85,roussette:1.05,rubis:1.16,caramel:1.09,paillette:1.02},Qi=e=>e===Se?Vl[ie]??1:1;function El(e,t){let r=2166136261;const n=e+"|"+t;for(let i=0;i<n.length;i++)r^=n.charCodeAt(i),r=Math.imul(r,16777619)>>>0;return r.toString(16).padStart(8,"0")}const Wr=new Map;function Wi(e="voix/"){if(new URLSearchParams(location.search).has("synthese")||location.hash.includes("synthese"))return Promise.resolve({});let t=Wr.get(e);return t||Wr.set(e,t=fetch(e+"index.json").then(r=>r.ok?r.json():{}).catch(()=>({}))),t}async function Xr(e,t,r,n){const i=El(t,r),s=(await Wi(e))[i];if(!s)return;const a={url:e+s.fichier,duree:s.duree,vitesse:n};return ei(e).then(o=>{a.bouche=o[i]}),a}async function Al(e,t){const r=We(t);return(ie!==Se?await Xr(`voix/${ie}/`,e===Se?ie:e,r,1):void 0)??Xr("voix/",e,r,Qi(e))}let sn=null;function Ll(){if(!sn){const e=new Audio;sn=e;const t=()=>{removeEventListener("pointerdown",t,!0),!e.src&&(e.src="data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAABwAAA2AAVVVVVVVVVVVVVVVVVVVxcXFxcXFxcXFxcXFxcY6Ojo6Ojo6Ojo6Ojo6Oqqqqqqqqqqqqqqqqqqqqx8fHx8fHx8fHx8fHx8fj4+Pj4+Pj4+Pj4+Pj4///////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEIAAAAAAAAANgmVBi7QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NExAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExFMAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKYAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKwAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKwAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NExKwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NExKwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV",e.play().catch(()=>{}))};addEventListener("pointerdown",t,!0)}return sn}class yl{constructor(t){if(this.o=t,hs(this,()=>!!t.jeuEnCours?.()),bs(()=>this.ouverture()),!t.muet)for(const r of ie===Se?["voix/"]:["voix/",`voix/${ie}/`])Wi(r),ei(r)}o;parle=null;consigne=null;horloge=0;levres=null;attente=null;file=Promise.resolve();generation=0;son=null;ligne=null;rappelle=null;tue=-1/0;enLibre=null;actes=0;estimer(t,r,n=!1){r=We(r);const i=(this.o.rythme?.(t)??1)*(this.o.reglages[t]?.rate??1)*(n?.75:1);return Math.max(1.2,r.length/14/i+.3)}image(t){this.horloge+=t,this.aCouper&&this.aCouper===this.ligne&&performance.now()/1e3-this.ligne.debut>=Ft&&this.finirLigne();const r=this.attente;r&&this.horloge>=r.fin&&(this.attente=null,r.tenir())}get reste(){const t=this.parle;if(!t)return this.ligne?1/0:0;const r=this.son;return r&&Number.isFinite(r.duration)?(r.duration-r.currentTime)/r.playbackRate:Math.max(0,this.estimer(t.qui,t.texte)-(this.horloge-t.debut))}ouverture(){const t=this.levres;return t&&t.parle===this.parle?Math.max(.001,t.a()):0}bouche(t){return this.parle?.qui===t?this.ouverture():0}depuis(t){return this.parle?.qui===t?this.horloge-this.parle.debut:-1}dire(t,r,n={}){const i=n.bulle??["#qui","#dit"].map(a=>document.querySelector(a)?.textContent??"");if(n.consigne&&(this.consigne={qui:t,texte:r,bulle:i}),!n.lireEnsemble&&!n.redite&&this.saute(t,r,n.consigne,i))return Promise.resolve();const s=this.generation;return this.file=this.file.then(()=>s===this.generation?this.direLigne(t,r,!!n.lireEnsemble,!!n.consigne,i,!!n.redite):void 0),this.file}reentendre(){const t=this.consigne;return t?(this.couper(),this.dire(t.qui,t.texte,{consigne:!0,bulle:t.bulle})):Promise.resolve()}aCouper=null;elan=-1/0;enMain=!1;sautee=null;passer(t){const r=this.ligne;if(!r)return t||performance.now()/1e3-this.tue>.6?!1:(this.elan=this.horloge,this.enMain=!1,!0);if(r.lireEnsemble)return!1;const n=performance.now()/1e3-r.debut;return n<qs?!1:t&&r.consigne&&n<Ft?(this.aCouper=r,!1):(this.elan=this.horloge,this.enMain=t,!t&&n<Ft&&(this.sautee={qui:r.qui,texte:r.texte,bulle:r.bulle,quand:this.horloge}),this.finirLigne(),!0)}saute(t,r,n=!1,i=["#qui","#dit"].map(s=>document.querySelector(s)?.textContent??"")){return this.horloge-this.elan>xs?!1:n&&this.enMain?(this.elan=-1/0,!1):(this.elan=this.horloge,this.tue=performance.now()/1e3,this.sautee={qui:t,texte:r,bulle:i,quand:this.horloge},n&&(this.consigne=this.rappelle=this.sautee,setTimeout(()=>this.montrerRappel(),400)),!0)}main(t){const r=this.sautee;if(this.elan=-1/0,this.sautee=null,t||!r||this.horloge-r.quand>6)return;const n=this.actes;setTimeout(()=>{n!==this.actes||this.ligne||this.enLibre||(this.rappelle=r,this.montrerRappel(),this.libre(this.dire(r.qui,r.texte,{consigne:!0,bulle:r.bulle,redite:!0})))},450)}finirLigne(){const t=this.ligne;t&&(t.consigne&&(this.rappelle={qui:t.qui,texte:t.texte,bulle:t.bulle}),t.coupee=!0,this.taire(),t.tenir())}agi(){this.actes++,this.elan=-1/0,this.sautee=null,this.enLibre&&this.ligne&&!this.ligne.lireEnsemble&&this.finirLigne(),this.oublier()}oublier(){this.rappelle=null,tr(null)}montrerRappel(){const t=this.rappelle;t&&!this.ligne&&tr(t.bulle[0],t.bulle[1],()=>{this.ligne||this.dire(t.qui,t.texte,{consigne:!0,bulle:t.bulle,redite:!0})})}libre(t){const r=()=>{this.enLibre===n&&(this.enLibre=null)},n=t.then(r,r);this.enLibre=n}async place(){const t=this.actes;return await this.enLibre,t===this.actes}get occupee(){return!!this.enLibre}couper(){this.generation++,this.elan=-1/0,this.sautee=null,this.file=Promise.resolve(),this.oublier();const t=this.ligne;t&&(t.coupee=!0),this.taire(),t?.tenir()}taire(){"speechSynthesis"in window&&speechSynthesis.cancel(),this.son&&(this.son.pause(),this.son=null);const t=this.attente;this.attente=null,this.parle=null,this.ligne=null,t?.tenir()}async direLigne(t,r,n,i,s,a=!1){const o=performance.now()/1e3;this.rappelle&&!a&&(o-this.tue>1.5||i)&&this.oublier();const u={qui:t,texte:r,debut:o,consigne:i,lireEnsemble:n,coupee:!1,tenir:()=>{},bulle:s},l=new Promise(m=>u.tenir=m);this.ligne=u,a||(this.sautee=null),await Promise.race([this.direMaintenant(u),l]),this.ligne===u&&(this.ligne=null),this.tue=performance.now()/1e3,this.rappelle&&setTimeout(()=>this.montrerRappel(),400)}async direMaintenant(t){const{qui:r,texte:n,lireEnsemble:i}=t,s=!this.o.muet&&!i&&this.o.permis(n,i)?await Al(r,n):void 0;if(!t.coupee&&!(s&&await this.jouer(r,n,s))&&!t.coupee)return this.synthese(r,n,i)}jouer(t,r,n){const i={qui:t,texte:r,debut:this.horloge,fin:null},s=Ll();s.onended=s.onerror=null,s.src=n.url,s.volume=1;const a=n.vitesse;return s.preservesPitch=a===1,s.defaultPlaybackRate=s.playbackRate=a,new Promise(o=>{let u=!1,l=!1;const m=g=>{l||(l=!0,this.son===s&&(this.son=null),this.attente?.tenir===d&&(this.attente=null),this.parle===i&&(this.parle=null),i.fin=this.horloge,o(g))},d=()=>m(u);s.onended=()=>m(!0),s.onerror=()=>m(u),this.son=s,this.attente={fin:this.horloge+n.duree/a*1.5+2,tenir:d},"speechSynthesis"in window&&speechSynthesis.cancel(),s.play().then(()=>{if(l)return;u=!0,i.debut=this.horloge,this.parle=i;const g=Vs(s),h=new nr(We(r),n.duree);this.levres={parle:i,a:()=>n.bouche?js(n.bouche,g()):h.a(g())}}).catch(()=>m(!1))})}synthese(t,r,n){const i=this.estimer(t,r,n),s={qui:t,texte:r,debut:this.horloge,fin:null};return this.parle=s,new Promise(a=>{const o=()=>{this.parle===s&&(this.parle=null),s.fin=this.horloge,this.attente?.tenir===o&&(this.attente=null),a()},u=!this.o.muet&&"speechSynthesis"in window&&this.o.permis(r,n);this.attente={fin:this.horloge+(u?i*1.8+2:i),tenir:o};const l=new nr(We(r),i);let m=u?this.horloge+1:this.horloge;if(this.levres={parle:s,a:()=>this.horloge<m?0:l.a(this.horloge-m)},!u)return;const d=new SpeechSynthesisUtterance(We(r));d.onstart=()=>{m=this.horloge},d.onboundary=h=>{h.name==="word"&&l.mot(h.charIndex,this.horloge-m)},d.lang="fr-FR";const g=this.o.reglages[t]??{pitch:1,rate:1};d.pitch=g.pitch*Qi(t)**2,d.rate=g.rate*(n?.75:1),d.onend=d.onerror=()=>{(this.parle===s||this.attente?.tenir===o)&&o()},speechSynthesis.cancel(),speechSynthesis.speak(d)})}}const q=e=>document.querySelector(e),qe=new URLSearchParams(location.hash.slice(1)),lt=qe.has("vite"),Pl=qe.get("maison")??"index.html",Xi=new FontFace("Andika",Es(As));await Xi.load();document.fonts.add(Xi);const Ml=R(P),Ki=Ha(Wa,Xa),$=dl(yo()),On=ll(ke&&!qe.has("voie")?e=>zi.reposer(P,e):ml(cl(qe)),$);let v=!ke&&qe.get("etape")==="place"?pl(On,$):On;const Ct=[],X=e=>{Ct.push(e),q("#journal").textContent=Ct.slice(-14).join(`
`)},Zi=()=>Fn(P,v,$),me=e=>Zi().some(t=>t.type==="jouer"&&t.moment===e),Ye=e=>(v.joues[e]??0)>0,Yi=()=>String(v.faits["fete.etape"]);function Te(e){const t=Zi().find(r=>r.type==="jouer"&&r.moment===e);if(!t)throw new Error(`Le moteur ne propose pas « ${e} »`);v=Bn(P,v,$,t)}const Hn=()=>na({faits:v.faits}),zn={"village.poste":{page:"preparatifs-poste.html",titre:"À la poste"},"village.place":{page:"preparatifs-place.html",titre:"Sur la place"}},es=["vaisselle","musique","decorations"],ts=(e,t)=>`${pe[e].avant} ${t}${pe[e].apres==="!"?" !":pe[e].apres}`,Kr=e=>Ye(`carton.${e}`);function ns(){const{decor:e,lumieres:t}=Hn();if(v.lieu==="village.place")return{provisions:e.provisions,eclats:e.eclats,miroir:t.includes("miroir"),lucioles:t.includes("lucioles"),chargees:es.filter(n=>Ye(`charger.${n}`)),installe:!["preparatifs"].includes(Yi())};const r=Ye("le-grand-jour")||v.enCours?.moment==="le-grand-jour";return{envoles:Ye("les-cartons-s-envolent"),cartons:r?Object.fromEntries(Object.keys(pe).map(n=>[n,{fini:Kr(n),phrase:ts(n,Kr(n)?Va(P,v,`carton.${n}`)??"____":"____")}])):{}}}let rs=()=>{};const Ol=new Ls(q("#scene"),lt?"&vite":"",()=>rs());let I=null,Qn="";async function is(e){const t=zn[v.lieu];Wn(t.titre,Ki),I=await Ol.charger(t.page,t.titre),Qn=v.lieu,await I.regler(ns());const r=I.arriver?.(e);ss(!1),await r}function Wn(e,t=null){ss(!0),t?za(q("#carte"),t):Qa(q("#carte")),q(".titre").textContent=e??"",q(".titre").hidden=!e,q("#aller").hidden=!0,q("#recit-noir").textContent=""}function ss(e){q("#carte").hidden=!e}const as=e=>new Promise(t=>setTimeout(t,(lt?.15:1)*e*1e3)),Sl={plume:{pitch:1.1,rate:1},barnabe:{pitch:.6,rate:.9},margot:{pitch:1.35,rate:1.15},capitaine:{pitch:.65,rate:.8}},y=new yl({reglages:Sl,muet:qe.has("muet"),permis:(e,t)=>wa(P,e,t)}),Sn=e=>Ml.personnages.get(e)?.nom??(e==="plume"?"Plume":e);let Zr=0;async function Xn(e,t,r=!1){if(y.occupee&&!await y.place())return;const n=++Zr;if(q("#bulle").hidden=!1,q("#qui").textContent=Sn(e)+" : ",q("#dit").textContent=t,X(`${Sn(e)} : ${t}`),y.saute(e,t,r)){q("#bulle").hidden=!0;return}I?.parle?.(e),await y.dire(e,t,{consigne:r}),await as(.3),n===Zr&&(I?.parle?.(null),q("#bulle").hidden=!0)}const os=Object.assign(async(e,t)=>{X(`(${Sn(e)} dit)`),I?.parle?.(e),await y.dire(e,t),I?.parle?.(null)},{couper:()=>y.couper()}),Tl=e=>e.charAt(0).toUpperCase()+e.slice(1).replace(/\s*;\s*/g,". ").replace(/[.!…]?$/,t=>t||".");async function Cl(e){X(`(${e})`),q("#recit").textContent=Tl(e),q("#recit").hidden=!1,await(I?.temps?.(e)??as(1.4)),q("#recit").hidden=!0}ys(()=>!q("#choix").hidden);function us(e,t={}){const r=I,n=Object.keys(t);return new Promise(i=>{const s=o=>{Os(),q("#choix").hidden=!0,r?.designer?.([]),r?.surSurvol?.(null),rr(null),n.length&&r?.cesser?.(),i(t[o]??o)};n.length&&r.toucher(n).then(s);const a=q("#choix");a.innerHTML="",a.classList.toggle("en-bas",!0);for(const o of e){const u=document.createElement("button");u.textContent=o.bouton,u.dataset.id=o.id,u.onclick=()=>s(o.id),a.append(u),n.length&&Ps(u,n.filter(l=>t[l]===o.id),l=>r?.designer?.(l))}n.length&&r?.surSurvol?.(rr),a.hidden=!1,Ms()})}async function z(){for(;;){const e=_e(P,v,$);if(!e||e.pas.t==="choix"||e.pas.t==="geste"||e.pas.t==="defi")return;const t=e.pas,r=v.lieu;if(t.t==="dit"){const n=e.moment.id==="tout-est-charge"&&!t.consigne,i=Xn(t.qui,t.texte,!!t.consigne);n?await Promise.all([i,I.installer()]):Jo(P,v,$)?y.libre(i):await i}else t.t==="temps"&&(t.montre.startsWith("Barnabé tourne")&&await I.regler(ns()),await Cl(t.montre));if(v=xe(P,v,$),v.lieu!==r)return}}async function ls(e){const t=_e(P,v,$);if(t?.pas.t!=="geste")throw new Error(`« ${e} » : aucun geste n'était attendu`);X(`${t.moment.id} → ${e}`),v=xe(P,v,$,e)}const Nt=e=>{const t=e??y.consigne,r=t?Xn(t.qui,t.texte,t===y.consigne):Promise.resolve();return y.libre(r),r};function Kn(e,t){rs=Ds(e,[()=>Nt(null),()=>Nt(t)].map((r,n)=>({apres:lt?4:Gs[n],dire:r})),()=>!!y.parle||!q("#bulle").hidden)}let Q="depart",cs=[];async function ms(e,t){cs=e,Q="toucher",X(`ouvert : ${e.join(", ")}`);const r=I.toucher(e);Kn(r,t);const n=await r;return Q="occupe",X(`touché : ${n}`),n}async function wt(e=()=>({})){const t=_e(P,v,$);if(t?.pas.t!=="choix")return null;const r=t.pas.options.filter(s=>!s.si||D(P,v,$,s.si)).map(s=>({id:s.id,bouton:s.bouton??s.id}));Q="choix";const n=us(r,e(r.map(s=>s.id)));Kn(n,null);const i=await n;return Q="occupe",X(`choisi : ${i}`),v=xe(P,v,$,i),i}async function Nl(){const e=["preparer-la-fete","on-y-va-quand-meme","revoir-le-carnet"].find(me);if(e){if(Te(e),e==="revoir-le-carnet"){Q="carnet";const t=y.consigne;y.couper(),await so(v,os,()=>y.couper()),Q="occupe",v=xe(P,v,$),y.consigne=t,t&&Nt(null);return}await wt(),await z()}}async function wl(e){const t=v,r=Rt(P,v,$,`carton.${e}`);Te(`carton.${e}`);const{avant:n,apres:i}=pe[e];Q="mot",y.couper();const s=w("span","trou","      ");s.setAttribute("aria-label","le mot qui manque");const a=await To({mot:r,impose:"impose"in pe[e].attendu,qui:"barnabe",dire:os,titre:[`${n} `,s,i==="!"?" !":i]});if(Q="occupe",!a){v=t,Nt(null);return}v=xe(P,v,$),await I.carton(e,ts(e,r)),await ls("fini"),await z()}const Tn=e=>Object.fromEntries(e.filter(t=>["lentille","miroir","lucioles"].includes(t)).map(t=>[`lumiere.${t}`,t]));async function Il(){Te("choisir-la-lumiere"),await z();const e=await wt(Tn);if(I.choisie(e),await z(),!me("une-autre-lumiere"))return;Te("une-autre-lumiere"),await z();const t=await wt(Tn);t&&t!=="une-seule"&&I.choisie(t),await z()}async function Rl(e){const t=Hn().decor.provisions==="castors",r=y.consigne,n=Vt[t?"castors":"charrette"];Te(`charger.${e}`);const i=Xn(n.qui,n.texte);y.libre(i),await I.prendre(e),await ms(["chargement"],t?Vt.castors:Vt.charrette),await I.charger(),y.consigne=r,await ls("chargee"),await z()}async function Yr(){Te("partir-au-sommet"),await z();const e=_e(P,v,$);if(e?.pas.t!=="choix")return;Q="choix";const t=us(e.pas.options.map(n=>({id:n.id,bouton:n.bouton??n.id})),{chargement:"partir"});Kn(t,null);const r=await t;Q="occupe",X(`choisi : ${r}`),r==="partir"&&(y.couper(),await I.partirTous()),v=xe(P,v,$,r),zn[v.lieu]&&await z()}function $l(){if(v.lieu==="village.poste"){const r=Object.keys(pe).filter(s=>me(`carton.${s}`)).map(s=>`carton.${s}`),n=["preparer-la-fete","on-y-va-quand-meme","revoir-le-carnet"].some(me)?["carnet"]:[],i=Ye("les-cartons-s-envolent")?["village.place"]:[];return{ids:[...r,...n,...i],quoi:i.length?ge.porte:r.length?ge.cartons:ge.carnet}}if(me("partir-au-sommet"))return{ids:["chargement"],quoi:ge.depart};const e=es.filter(r=>me(`charger.${r}`)).map(r=>`caisse.${r}`),t=me("choisir-la-lumiere")||me("une-autre-lumiere")?["lumieres"]:[];return{ids:[...e,...t],quoi:t.length?e.length?ge.tout:ge.lumieres:ge.caisses}}async function Ul(){let e=!1;for(;;){if(_o(v),!zn[v.lieu])return Fl();if(!e&&me("partir-au-sommet")){e=!0,await Yr();continue}const{ids:t,quoi:r}=$l(),n=await ms(t,r);if(y.couper(),n==="carnet")await Nl();else if(n.startsWith("carton."))await wl(n.slice(7));else if(n.startsWith("caisse."))await Rl(n.slice(7));else if(n==="lumieres")if(me("choisir-la-lumiere"))await Il();else{Te("une-autre-lumiere"),await z();const i=await wt(Tn);i&&i!=="une-seule"&&I.choisie(i),await z()}else if(n==="chargement")await Yr();else{const i=v.lieu;v=Bn(P,v,$,{type:"aller",vers:n}),y.consigne=null,await is(i),await z()}}}function Fl(){if(Q="fin",X("Fin des préparatifs : "+JSON.stringify({lumieres:[v.faits["lanterne.lumiere.1"],v.faits["lanterne.lumiere.2"]],provisions:Hn().decor.provisions})),ke)return zi.retenir(P,On,v),Fo();Wn("À suivre : la montée vers la Grande Lanterne",Ki),q("#fin").hidden=!1}Wn("La fête de la Grande Lanterne");q("#recit-noir").textContent="Un beau matin, à la poste.";q("#aller").hidden=!1;q("#aller").textContent=qe.get("etape")==="place"?"▶ Aller sur la place":"▶ Entrer à la poste";async function ps(e=null){fs(),q("#aller").hidden=!0,Q="occupe";const t=ko(P,e);t&&(v=t,X(`partie reprise (${v.lieu})`)),await is(null),await z(),await Ul()}q("#aller").onclick=()=>{ps()};ke&&(q("#aller").hidden=!0,Bo().then(ps));q("#rejouer").onclick=()=>location.reload();q("#ile").onclick=q("#maison").onclick=()=>location.assign(Pl);const ds=!!document.documentElement.requestFullscreen;function fs(){!ds||document.fullscreenElement||document.documentElement.requestFullscreen({navigationUI:"hide"}).then(()=>screen.orientation.lock?.("landscape")).catch(()=>{})}q("#plein").hidden=!ds;q("#plein").onclick=()=>document.fullscreenElement?void document.exitFullscreen():fs();q("#rejoue-consigne").onclick=()=>{const e=y.consigne;e&&y.dire(e.qui,e.texte)};const Bl=new Ga({muet:qe.has("muet"),parle:()=>!!y.parle,lieu:()=>Qn});let et=performance.now();const vs=()=>{const e=performance.now(),t=Math.min(.2,(e-et)/1e3);Bl.image(t),y.image(t*(lt?8:1)),et=e,requestAnimationFrame(vs)};requestAnimationFrame(vs);setInterval(()=>{const e=performance.now();e-et>150&&(y.image((e-et)/1e3*(lt?8:1)),et=e)},100);addEventListener("error",e=>X("Erreur : "+e.message));addEventListener("unhandledrejection",e=>X("Erreur : "+String(e.reason?.message??e.reason)));window.preparatifs={etat:()=>({attente:Q,lieu:v.lieu,montre:Qn,etape:Yi(),carte:!q("#carte").hidden,ouverts:cs,faits:{...v.faits},joues:{...v.joues},textes:{...v.textes},choix:q("#choix").hidden?[]:Array.from(q("#choix").querySelectorAll("button"),e=>e.dataset.id),consigne:y.consigne?.texte??null,fin:!q("#fin").hidden,erreurs:Ct.filter(e=>e.startsWith("Erreur")),journal:Ct.slice(-60)}),scene:()=>I,mot:()=>{const e=v.enCours?.moment;return e?.startsWith("carton.")?Rt(P,v,$,e):null}};
