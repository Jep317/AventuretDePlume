import"./modulepreload-polyfill-B5Qt9EMX.js";import{a as ke}from"./andika-latin-400-normal-IK954c-2.js";import{M as Ie,i as $,j as Fe}from"./index-ChKzNbwk.js";import{w as M,s as S,c as B,l as Q,o as Me,e as se,f as _e}from"./explorer-Bc3Lubbr.js";import{r as Ne,i as Re,e as Ue}from"./etat-BkO5aO1s.js";import{m as Ve}from"./voix-CLk-iQ_M.js";import{S as De}from"./ambiance-lieux-DNY1bQ2D.js";import{r as He,t as Ge,C as Je,T as te,P as We,d as Be,a as Qe,b as ze,s as Ye}from"./fin-journee.dessins-BMhcr9TR.js";import{s as Ze,v as Ke}from"./poste-dehors-Bo1eVJG3.js";import{ab as E,ac as re,Y as Xe,$ as en,_ as nn}from"./panneau-DlMeOshi.js";import{f as tn,g as rn}from"./ecrire-D39sL5m8.js";import{a as an,E as D,d as on,r as ln,g as sn,s as un}from"./enchaine-CKPfFvc1.js";import{m as mn}from"./la-main-kd3d5aP1.js";import{o as cn,a as pn,e as ae}from"./rendu-lCGGWvHg.js";import{C as dn}from"./pilote-BBahHEZk.js";import{c as vn,H as c,V as ue}from"./nuit-partie-yp9_3-RQ.js";import{r as fn,D as gn}from"./relance-v1yrlYJt.js";import{s as me}from"./souvenirs-C6DWNCwN.js";import{V as hn}from"./voix-CjgKkjq1.js";/* empty css              *//* empty css             */import"./monde-rP_IFwM-.js";import"./gardiens-4DyWDZ5O.js";import"./hasard-DpHFNPAc.js";import"./ambiance-BSjpntHu.js";import"./dictables-C6vRPGMZ.js";import"./preload-helper-PPVm8Dsz.js";import"./bouche-CTxGBdZo.js";const q=(e,n,t)=>({qui:"plume",texte:e,emotion:{nom:n,force:t}}),N={charrette:q("Hop ! Je la porte jusqu’à la charrette !","joie",2),castors:q("Hop ! Je la porte jusqu’au brancard des castors !","joie",2)},x={carnet:q("Touche le carnet ouvert, sur la table.","curiosite",1),cartons:q("Touche un carton. Barnabé te dira le mot qui manque.","curiosite",1),porte:q("Les cartons sont partis. Pour aller sur la place, touche la porte !","joie",1),tout:q("Touche une caisse pour la charger. Ou touche les lumières, sur la table.","curiosite",1),caisses:q("Touche une caisse. Je la porterai !","curiosite",1),lumieres:q("Touche les lumières, sur la table du Capitaine.","curiosite",1),depart:q("Tout est prêt. Touche le chargement quand tu veux partir !","joie",1)},ce=q("Voilà tout ce qu’on a pour la fête. Touche un dessin, je te raconte !","joie",2),H=q("Pépin jouera de la flûte. On aura de la musique à la fête !","joie",2);[...Object.values(N),...Object.values(x)];function bn(e,n,t){const r=He(["tournee","nuit","la-haut"].flatMap(g=>Ge(g,e))),l=e.faits["pepin.rencontre"]===!0,i=E("div","fin-journee carnet-seul"),u=E("p","fj-parole"),s=E("div","fj-scene"),p=E("div","fj-pied"),f=E("div","fj-carnet");i.dataset.etape="carnet-rempli",i.setAttribute("role","dialog"),u.setAttribute("aria-live","polite");let k=0;const P=async g=>{const L=++k;t();for(const T of g){if(L!==k)return;u.textContent=T.texte,await n(T.qui,T.texte)}};return f.append(...Je.map(g=>{const L=r.filter(O=>te[O].case===g.id),T=[...L.map(O=>O==="poeme"&&l?H:We[O]),...g.id==="musique"&&l&&!L.length?[H]:[]],A=re("",()=>{P(T)},"fj-case");A.dataset.case=g.id,A.disabled=!T.length;const ne=E("div","fj-place"),Oe=g.id==="musique"&&l?["poeme"]:L;return ne.innerHTML=Be(g.id,Oe),A.append(ne,E("p","",g.nom)),A.classList.toggle("pleine",g.id==="musique"&&l||L.some(O=>!("piste"in te[O]))),A.classList.toggle("piste",!A.classList.contains("pleine")&&L.length>0),A})),s.append(f),i.append(u,s,p),document.body.append(i),document.body.classList.add("annexe-ouverte"),new Promise(g=>{p.append(re("Fermer le carnet",()=>{k++,t(),i.remove(),document.body.classList.remove("annexe-ouverte"),g()},"fj-continuer")),P([ce])})}function jn(e,n,t,r,l={}){let i=n;for(let u=0;u<600;u++){if(r(i))return i;const s=M(e,i,t);if(s){const p=s.pas.t==="geste"?s.pas.issues.filter(P=>P.aide).map(P=>P.id):[],f=l[s.moment.id],k=f&&s.reponses.includes(f)?f:s.reponses.find(P=>!p.includes(P));i=S(e,i,t,s.pas.t==="geste"||s.pas.t==="choix"?k:void 0)}else i=B(e,i,t,Pn(e,i,t))}throw new Error(`La fête n'avance plus : ${i.faits["fete.etape"]}, ${i.lieu}, ${i.moment}`)}const qn=Ie.filter(e=>!e.auto&&(e.fois==="une"||["preparer-la-fete","partir-au-sommet","tout-est-pret"].includes(e.id))).map(e=>e.id);function wn({faits:e}){return e["fete.etape"]==="preparatifs"?Number(e["fete.cartons"])<3?"village.poste":"village.place":e["fete.etape"]==="montee"?"village.place":e["fete.etape"]==="sommet"||e["fete.etape"]==="allumee"?"montagne.sommet":"village.poste"}function Pn(e,n,t){const r=Q(e,n,t);for(const u of qn){const s=r.find(p=>p.type==="jouer"&&p.moment===u);if(s)return s}const l=wn(n);if(n.lieu!==l){const u=En(e,n,t,l);if(u)return u}const i=r.find(u=>u.type==="attendre")??r.find(u=>u.type==="dormir");if(!i)throw new Error(`Plus rien à faire : ${n.lieu} (${n.moment})`);return i}function En(e,n,t,r){const l=s=>Q(e,{...n,lieu:s},t).flatMap(p=>p.type==="aller"?[p.vers]:[]),i=new Set([n.lieu]);let u=l(n.lieu).map(s=>({lieu:s,premier:s}));for(;u.length;){const s=u.find(p=>p.lieu===r);if(s)return{type:"aller",vers:s.premier};for(const p of u)i.add(p.lieu);u=u.flatMap(p=>l(p.lieu).filter(f=>!i.has(f)).map(f=>({lieu:f,premier:p.premier})))}return null}const xn=`{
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
}`,yn={"riviere.voie":"aucune","tempete.bilan.observatoire":"aucun","fete.lumiere":"aucune","tempete.bilan.remise":"aucun","tempete.bilan.alpage":"aucun",chevrette:"aucune","gisele.promet-le-lait":!1,"rosalie.a-retrouve-sa-recette":!1,"mystere.devine":!1,"mystere.resolu":!1,"secret.barnabe":!1,"rosalie.tarte-offerte":!1,"pepin.rencontre":!1,"pepin.poeme":"aucun","horloge.etat":"arretee","fete.heure":!1};function Ln(e,n){const t=Ne(c,an(JSON.parse(xn)).parties.robot).etat,r=e({...t,faits:{...t.faits,...yn}});return Me(c,{...r,faits:{...r.faits,"guet.fait":!0}},n)}const An=e=>({voie:Object.keys(ue).find(n=>n===e.get("voie"))??"A",miroir:e.get("miroir")==="eclats"?"eclats":"rose",pepin:e.get("pepin")!=="0",mystere:e.has("mystere"),horloge:["juste","lente"].find(n=>n===e.get("horloge"))??"arretee",lentille:e.has("lentille")}),$n=e=>n=>({...n,faits:{...n.faits,"riviere.voie":ue[e.voie],"rosalie.a-retrouve-sa-recette":!0,"gisele.promet-le-lait":!0,"fete.lumiere":e.miroir==="rose"?"rose":"guirlande","tempete.bilan.observatoire":e.miroir==="rose"?"protege":"abime","pepin.rencontre":e.pepin,"mystere.resolu":e.mystere,"horloge.etat":e.horloge,"tempete.bilan.remise":e.lentille?"abime":"protege"}}),Cn=(e,n)=>jn(c,e,n,t=>t.lieu==="village.place"),Sn=e=>({...vn,dictables:e}),o=e=>document.querySelector(e),y=new URLSearchParams(location.hash.slice(1)),_=y.has("vite"),Tn=y.get("maison")??"index.html",pe=new FontFace("Andika",cn(ke));await pe.load();document.fonts.add(pe);const On=Re(c),de=Ye(Ke,Ze),v=Sn(tn()),G=Ln(D&&!y.has("voie")?e=>me.reposer(c,e):$n(An(y)),v);let a=!D&&y.get("etape")==="place"?Cn(G,v):G;const R=[],j=e=>{R.push(e),o("#journal").textContent=R.slice(-14).join(`
`)},ve=()=>Q(c,a,v),w=e=>ve().some(n=>n.type==="jouer"&&n.moment===e),I=e=>(a.joues[e]??0)>0,fe=()=>String(a.faits["fete.etape"]);function C(e){const n=ve().find(t=>t.type==="jouer"&&t.moment===e);if(!n)throw new Error(`Le moteur ne propose pas « ${e} »`);a=B(c,a,v,n)}const z=()=>Fe({faits:a.faits}),Y={"village.poste":{page:"preparatifs-poste.html",titre:"À la poste"},"village.place":{page:"preparatifs-place.html",titre:"Sur la place"}},ge=["vaisselle","musique","decorations"],he=(e,n)=>`${$[e].avant} ${n}${$[e].apres==="!"?" !":$[e].apres}`,ie=e=>I(`carton.${e}`);function be(){const{decor:e,lumieres:n}=z();if(a.lieu==="village.place")return{provisions:e.provisions,eclats:e.eclats,miroir:n.includes("miroir"),lucioles:n.includes("lucioles"),chargees:ge.filter(r=>I(`charger.${r}`)),installe:!["preparatifs"].includes(fe())};const t=I("le-grand-jour")||a.enCours?.moment==="le-grand-jour";return{envoles:I("les-cartons-s-envolent"),cartons:t?Object.fromEntries(Object.keys($).map(r=>[r,{fini:ie(r),phrase:he(r,ie(r)?_e(c,a,`carton.${r}`)??"____":"____")}])):{}}}let je=()=>{};const kn=new dn(o("#scene"),_?"&vite":"",()=>je());let d=null,Z="";async function qe(e){const n=Y[a.lieu];K(n.titre,de),d=await kn.charger(n.page,n.titre),Z=a.lieu,await d.regler(be());const t=d.arriver?.(e);we(!1),await t}function K(e,n=null){we(!0),n?Qe(o("#carte"),n):ze(o("#carte")),o(".titre").textContent=e??"",o(".titre").hidden=!e,o("#aller").hidden=!0,o("#recit-noir").textContent=""}function we(e){o("#carte").hidden=!e}const Pe=e=>new Promise(n=>setTimeout(n,(_?.15:1)*e*1e3)),In={plume:{pitch:1.1,rate:1},barnabe:{pitch:.6,rate:.9},margot:{pitch:1.35,rate:1.15},capitaine:{pitch:.65,rate:.8}},m=new hn({reglages:In,muet:y.has("muet"),permis:(e,n)=>Ve(c,e,n)}),J=e=>On.personnages.get(e)?.nom??(e==="plume"?"Plume":e);let oe=0;async function X(e,n,t=!1){if(m.occupee&&!await m.place())return;const r=++oe;if(o("#bulle").hidden=!1,o("#qui").textContent=J(e)+" : ",o("#dit").textContent=n,j(`${J(e)} : ${n}`),m.saute(e,n,t)){o("#bulle").hidden=!0;return}d?.parle?.(e),await m.dire(e,n,{consigne:t}),await Pe(.3),r===oe&&(d?.parle?.(null),o("#bulle").hidden=!0)}const Ee=Object.assign(async(e,n)=>{j(`(${J(e)} dit)`),d?.parle?.(e),await m.dire(e,n),d?.parle?.(null)},{couper:()=>m.couper()}),Fn=e=>e.charAt(0).toUpperCase()+e.slice(1).replace(/\s*;\s*/g,". ").replace(/[.!…]?$/,n=>n||".");async function Mn(e){j(`(${e})`),o("#recit").textContent=Fn(e),o("#recit").hidden=!1,await(d?.temps?.(e)??Pe(1.4)),o("#recit").hidden=!0}Xe(()=>!o("#choix").hidden);function xe(e,n={}){const t=d,r=Object.keys(n);return new Promise(l=>{const i=s=>{nn(),o("#choix").hidden=!0,t?.designer?.([]),t?.surSurvol?.(null),ae(null),r.length&&t?.cesser?.(),l(n[s]??s)};r.length&&t.toucher(r).then(i);const u=o("#choix");u.innerHTML="",u.classList.toggle("en-bas",!0);for(const s of e){const p=document.createElement("button");p.textContent=s.bouton,p.dataset.id=s.id,p.onclick=()=>i(s.id),u.append(p),r.length&&pn(p,r.filter(f=>n[f]===s.id),f=>t?.designer?.(f))}r.length&&t?.surSurvol?.(ae),u.hidden=!1,en()})}async function h(){for(;;){const e=M(c,a,v);if(!e||e.pas.t==="choix"||e.pas.t==="geste"||e.pas.t==="defi")return;const n=e.pas,t=a.lieu;if(n.t==="dit"){const r=e.moment.id==="tout-est-charge"&&!n.consigne,l=X(n.qui,n.texte,!!n.consigne);r?await Promise.all([l,d.installer()]):mn(c,a,v)?m.libre(l):await l}else n.t==="temps"&&(n.montre.startsWith("Barnabé tourne")&&await d.regler(be()),await Mn(n.montre));if(a=S(c,a,v),a.lieu!==t)return}}async function ye(e){const n=M(c,a,v);if(n?.pas.t!=="geste")throw new Error(`« ${e} » : aucun geste n'était attendu`);j(`${n.moment.id} → ${e}`),a=S(c,a,v,e)}const U=e=>{const n=e??m.consigne,t=n?X(n.qui,n.texte,n===m.consigne):Promise.resolve();return m.libre(t),t};function ee(e,n){je=fn(e,[()=>U(null),()=>U(n)].map((t,r)=>({apres:_?4:gn[r],dire:t})),()=>!!m.parle||!o("#bulle").hidden)}let b="depart",Le=[];async function Ae(e,n){Le=e,b="toucher",j(`ouvert : ${e.join(", ")}`);const t=d.toucher(e);ee(t,n);const r=await t;return b="occupe",j(`touché : ${r}`),r}async function V(e=()=>({})){const n=M(c,a,v);if(n?.pas.t!=="choix")return null;const t=n.pas.options.filter(i=>!i.si||Ue(c,a,v,i.si)).map(i=>({id:i.id,bouton:i.bouton??i.id}));b="choix";const r=xe(t,e(t.map(i=>i.id)));ee(r,null);const l=await r;return b="occupe",j(`choisi : ${l}`),a=S(c,a,v,l),l}async function _n(){const e=["preparer-la-fete","on-y-va-quand-meme","revoir-le-carnet"].find(w);if(e){if(C(e),e==="revoir-le-carnet"){b="carnet";const n=m.consigne;m.couper(),await bn(a,Ee,()=>m.couper()),b="occupe",a=S(c,a,v),m.consigne=n,n&&U(null);return}await V(),await h()}}async function Nn(e){const n=a,t=se(c,a,v,`carton.${e}`);C(`carton.${e}`);const{avant:r,apres:l}=$[e];b="mot",m.couper();const i=E("span","trou","      ");i.setAttribute("aria-label","le mot qui manque");const u=await rn({mot:t,impose:"impose"in $[e].attendu,qui:"barnabe",dire:Ee,titre:[`${r} `,i,l==="!"?" !":l]});if(b="occupe",!u){a=n,U(null);return}a=S(c,a,v),await d.carton(e,he(e,t)),await ye("fini"),await h()}const W=e=>Object.fromEntries(e.filter(n=>["lentille","miroir","lucioles"].includes(n)).map(n=>[`lumiere.${n}`,n]));async function Rn(){C("choisir-la-lumiere"),await h();const e=await V(W);if(d.choisie(e),await h(),!w("une-autre-lumiere"))return;C("une-autre-lumiere"),await h();const n=await V(W);n&&n!=="une-seule"&&d.choisie(n),await h()}async function Un(e){const n=z().decor.provisions==="castors",t=m.consigne,r=N[n?"castors":"charrette"];C(`charger.${e}`);const l=X(r.qui,r.texte);m.libre(l),await d.prendre(e),await Ae(["chargement"],n?N.castors:N.charrette),await d.charger(),m.consigne=t,await ye("chargee"),await h()}async function le(){C("partir-au-sommet"),await h();const e=M(c,a,v);if(e?.pas.t!=="choix")return;b="choix";const n=xe(e.pas.options.map(r=>({id:r.id,bouton:r.bouton??r.id})),{chargement:"partir"});ee(n,null);const t=await n;b="occupe",j(`choisi : ${t}`),t==="partir"&&(m.couper(),await d.partirTous()),a=S(c,a,v,t),Y[a.lieu]&&await h()}function Vn(){if(a.lieu==="village.poste"){const t=Object.keys($).filter(i=>w(`carton.${i}`)).map(i=>`carton.${i}`),r=["preparer-la-fete","on-y-va-quand-meme","revoir-le-carnet"].some(w)?["carnet"]:[],l=I("les-cartons-s-envolent")?["village.place"]:[];return{ids:[...t,...r,...l],quoi:l.length?x.porte:t.length?x.cartons:x.carnet}}if(w("partir-au-sommet"))return{ids:["chargement"],quoi:x.depart};const e=ge.filter(t=>w(`charger.${t}`)).map(t=>`caisse.${t}`),n=w("choisir-la-lumiere")||w("une-autre-lumiere")?["lumieres"]:[];return{ids:[...e,...n],quoi:n.length?e.length?x.tout:x.lumieres:x.caisses}}async function Dn(){let e=!1;for(;;){if(sn(a),!Y[a.lieu])return Hn();if(!e&&w("partir-au-sommet")){e=!0,await le();continue}const{ids:n,quoi:t}=Vn(),r=await Ae(n,t);if(m.couper(),r==="carnet")await _n();else if(r.startsWith("carton."))await Nn(r.slice(7));else if(r.startsWith("caisse."))await Un(r.slice(7));else if(r==="lumieres")if(w("choisir-la-lumiere"))await Rn();else{C("une-autre-lumiere"),await h();const l=await V(W);l&&l!=="une-seule"&&d.choisie(l),await h()}else if(r==="chargement")await le();else{const l=a.lieu;a=B(c,a,v,{type:"aller",vers:r}),m.consigne=null,await qe(l),await h()}}}function Hn(){if(b="fin",j("Fin des préparatifs : "+JSON.stringify({lumieres:[a.faits["lanterne.lumiere.1"],a.faits["lanterne.lumiere.2"]],provisions:z().decor.provisions})),D)return me.retenir(c,G,a),un();K("À suivre : la montée vers la Grande Lanterne",de),o("#fin").hidden=!1}K("La fête de la Grande Lanterne");o("#recit-noir").textContent="Un beau matin, à la poste.";o("#aller").hidden=!1;o("#aller").textContent=y.get("etape")==="place"?"▶ Aller sur la place":"▶ Entrer à la poste";async function $e(e=null){Se(),o("#aller").hidden=!0,b="occupe";const n=ln(c,e);n&&(a=n,j(`partie reprise (${a.lieu})`)),await qe(null),await h(),await Dn()}o("#aller").onclick=()=>{$e()};D&&(o("#aller").hidden=!0,on().then($e));o("#rejouer").onclick=()=>location.reload();o("#ile").onclick=o("#maison").onclick=()=>location.assign(Tn);const Ce=!!document.documentElement.requestFullscreen;function Se(){!Ce||document.fullscreenElement||document.documentElement.requestFullscreen({navigationUI:"hide"}).then(()=>screen.orientation.lock?.("landscape")).catch(()=>{})}o("#plein").hidden=!Ce;o("#plein").onclick=()=>document.fullscreenElement?void document.exitFullscreen():Se();o("#rejoue-consigne").onclick=()=>{const e=m.consigne;e&&m.dire(e.qui,e.texte)};const Gn=new De({muet:y.has("muet"),parle:()=>!!m.parle,lieu:()=>Z});let F=performance.now();const Te=()=>{const e=performance.now(),n=Math.min(.2,(e-F)/1e3);Gn.image(n),m.image(n*(_?8:1)),F=e,requestAnimationFrame(Te)};requestAnimationFrame(Te);setInterval(()=>{const e=performance.now();e-F>150&&(m.image((e-F)/1e3*(_?8:1)),F=e)},100);addEventListener("error",e=>j("Erreur : "+e.message));addEventListener("unhandledrejection",e=>j("Erreur : "+String(e.reason?.message??e.reason)));window.preparatifs={etat:()=>({attente:b,lieu:a.lieu,montre:Z,etape:fe(),carte:!o("#carte").hidden,ouverts:Le,faits:{...a.faits},joues:{...a.joues},textes:{...a.textes},choix:o("#choix").hidden?[]:Array.from(o("#choix").querySelectorAll("button"),e=>e.dataset.id),consigne:m.consigne?.texte??null,fin:!o("#fin").hidden,erreurs:R.filter(e=>e.startsWith("Erreur")),journal:R.slice(-60)}),scene:()=>d,mot:()=>{const e=a.enCours?.moment;return e?.startsWith("carton.")?se(c,a,v,e):null}};
