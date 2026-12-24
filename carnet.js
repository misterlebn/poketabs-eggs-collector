/* Carnet du dresseur (Mister BN's Games) : niveau de compte, cadeau de connexion, missions du jour, série.
   Même module dans chaque jeu ; chaque jeu le branche avec Carnet.init({...}) (voir la fin de son index.html).
   Règles : rien ne se perd si on saute un jour, pas de minuteur qui oblige à revenir, pas d'argent réel. */
(function(){
'use strict';
const C={v:'1.0'};window.Carnet=C;
let cfg=null,busy=false,shown=null,timer=null;
const $=id=>document.getElementById(id);
const fr=()=>(cfg&&cfg.lang&&cfg.lang()==='en')?0:1;
const L=(a,b)=>fr()?a:b;
const fmt=n=>{n=Math.round(n||0);if(n>=1e9)return(n/1e9).toFixed(n>=1e10?0:1).replace('.',fr()?',':'.')+(fr()?' Md':' B');if(n>=1e6)return(n/1e6).toFixed(n>=1e7?0:1).replace('.',fr()?',':'.')+' M';return n.toLocaleString(fr()?'fr-FR':'en-US')};
const day=(o=0)=>{const d=new Date(Date.now()+o*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)/4294967296};
// ----- état (rangé dans la sauvegarde du jeu, donc suivi par le cloud si le jeu en a un) -----
function D(){const o=cfg.data();if(!o.carnet)o.carnet={};const c=o.carnet;c.l=c.l||1;c.x=c.x||0;c.cal=c.cal||{d:null,n:0,streak:0,best:0,last:null};c.mi=c.mi||null;c.tot=c.tot||0;return c}
const save=()=>{try{cfg.persist()}catch(e){}};
// ----- niveau -----
const MAXL=100;
const need=l=>Math.round((cfg.xpBase||400)+(cfg.xpStep||2500)*Math.pow(l-1,.65));
const TITLES_D=[['Apprenti','Apprentice'],['Dresseur','Trainer'],['Dresseur confirmé','Skilled trainer'],['Expert','Expert'],['As','Ace'],['Vétéran','Veteran'],['Élite','Elite'],['Champion','Champion'],['Maître','Master'],['Légende','Legend'],['Maître Pokémon','Pokémon Master']];
const title=l=>{const T=cfg.titles||TITLES_D,t=T[Math.min(T.length-1,Math.floor(l/10))];return fr()?t[0]:t[1]};
const gift=l=>({cash:l%5?1:3,rare:l%10===0?3:l%5===0?1:0});
function snap(){try{return cfg.counters()||{}}catch(e){return null}}
function xpAdd(g,quiet){const c=D();c.tot+=g;if(c.l>=MAXL){c.x=Math.min(c.x+g,need(MAXL));return}c.x+=g;const ups=[];while(c.l<MAXL&&c.x>=need(c.l)){c.x-=need(c.l);c.l++;ups.push(c.l)}
 if(!ups.length||quiet)return;for(const l of ups){const r=gift(l);give('cash',r.cash);if(r.rare)give('rare',r.rare);
  note(L(`Niveau ${l} ! `,`Level ${l}! `)+rw(r)+(l%10===0?L(` · Titre : ${title(l)}`,` · Title: ${title(l)}`):''),1)}}
C.xp=(g)=>{if(cfg)xpAdd(g)};
function tick(){if(!cfg)return;let c;try{c=D()}catch(e){return}const n=snap();if(!n)return;
 if(!c.s){c.s=n;let g=0;for(const k in cfg.xp||{})g+=(n[k]||0)*cfg.xp[k];if(g>0)xpAdd(Math.round(g*.5),1);save();return} // partie déjà commencée : la moitié de l'XP passée, sans récompenses
 let g=0;for(const k in cfg.xp||{}){const d=(n[k]||0)-(c.s[k]||0);if(d>0)g+=d*cfg.xp[k]}c.s=n;
 if(cfg.missions)misUp(n);
 if(g>0){xpAdd(g);save()}badge();
 if(cfg.autoOpen!==false&&shown!==day()&&calReady()&&visible()&&!open()&&canAuto()){shown=day();show()}}
// ----- récompenses -----
function give(kind,m){try{cfg.give(kind,m)}catch(e){console.error(e)}save()}
function rw(r){const a=[];if(r.cash)a.push(cfg.cashTxt?cfg.cashTxt(r.cash):'+'+r.cash);if(r.rare)a.push(cfg.rareTxt?cfg.rareTxt(r.rare):'+'+r.rare+' ★');return a.join(', ')}
// ----- cadeau de connexion : 28 cases, une par jour joué -----
const CAL=[{c:1},{c:1},{c:2},{r:1},{c:2},{c:2},{r:2},{c:2},{c:3},{r:1},{c:3},{c:3},{c:4},{r:3},{c:3},{c:4},{r:1},{c:4},{c:5},{c:5},{r:4},{c:5},{c:6},{r:2},{c:6},{c:7},{c:8},{r:6}];
const calReady=()=>D().cal.d!==day();
function calGet(){const c=D(),k=c.cal;if(!calReady())return;k.streak=k.last===day(-1)?k.streak+1:1;k.best=Math.max(k.best,k.streak);
 const cy=1+Math.floor(k.n/CAL.length),e=CAL[k.n%CAL.length];k.n++;k.d=k.last=day();
 const r={cash:e.c?e.c*cy:0,rare:e.r?e.r*cy:0};if(r.cash)give('cash',r.cash);if(r.rare)give('rare',r.rare);xpAdd(Math.round(need(c.l)*.15)+20*Math.min(k.streak,30));save();
 note(L('Cadeau du jour : ','Daily gift: ')+rw(r),1)}
// ----- missions du jour (si le jeu n'en a pas déjà) -----
function misToday(){const c=D(),n=snap()||{};if(c.mi&&c.mi.d===day())return c.mi;const T=cfg.missions,pick=[],used={};
 for(let i=0;pick.length<Math.min(3,T.length)&&i<40;i++){const j=Math.floor(hash(day()+':'+i+cfg.id)*T.length);if(used[j])continue;used[j]=1;pick.push(j)}
 c.mi={d:day(),m:pick.map(j=>({j,b:n[T[j].k]||0,got:0}))};save();return c.mi}
const misVal=(m,n)=>Math.max(0,(n[cfg.missions[m.j].k]||0)-m.b);
function misUp(n){const mi=misToday();let all=1;for(const m of mi.m){const T=cfg.missions[m.j];if(!m.got&&misVal(m,n)>=T.n){m.got=1;give('cash',2);xpAdd(Math.round(need(D().l)*.2));note('🎯 '+L('Mission réussie : ','Mission done: ')+(fr()?T.fr:T.en).replace('{n}',T.n)+' · '+rw({cash:2}),1)}if(!m.got)all=0}
 if(all&&!mi.all){mi.all=1;give('rare',1);note('🏅 '+L('Les 3 missions du jour sont faites : ','All 3 daily missions done: ')+rw({rare:1}),1)}}
// ----- affichage -----
const CSS=`#ckB{position:fixed;z-index:9998;width:46px;height:46px;border-radius:50%;border:3px solid #2a1d12;background:radial-gradient(circle at 35% 30%,#ffe9a0,#e9a51f 70%);box-shadow:0 3px 0 #2a1d12,0 0 0 2px #fff6 inset;font-size:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;color:#2a1d12;font-family:inherit}
#ckB:hover{filter:brightness(1.1)}#ckB b{position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);background:#2a1d12;color:#ffe27a;font-size:10px;line-height:1;padding:2px 5px;border-radius:8px;white-space:nowrap}#ckB i{position:absolute;top:-4px;right:-4px;min-width:16px;height:16px;border-radius:8px;background:#e8412c;color:#fff;font:700 11px/16px sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}
#ckB.rdy{animation:ckP 1.4s infinite}@keyframes ckP{50%{transform:scale(1.08)}}
#ckO{position:fixed;inset:0;z-index:9999;background:#0009;display:flex;align-items:center;justify-content:center;font-family:inherit}
#ckM{width:min(620px,94vw);max-height:90vh;overflow:auto;background:#fbf1d8;color:#2a1d12;border:4px solid #2a1d12;border-radius:12px;box-shadow:0 6px 0 #2a1d12;padding:14px 16px;font-size:15px;line-height:1.35;text-align:left}
#ckM h2{margin:0 0 6px;font-size:21px}#ckM h3{margin:14px 0 4px;font-size:16px}#ckM .mu{opacity:.75;font-size:13px;margin:2px 0}
#ckM .xb{position:relative;height:24px;border:3px solid #2a1d12;border-radius:6px;background:#4a3a2c;margin:6px 0;overflow:hidden}#ckM .xb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ffe27a,#e8a800)}#ckM .xb span{position:relative;display:block;text-align:center;line-height:18px;font-weight:700;color:#fff;text-shadow:0 1px 0 #000}
#ckM .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:6px 0}#ckM .cc{position:relative;border:2px solid #2a1d12;border-radius:6px;background:#fff8e6;padding:3px 1px;text-align:center;font-size:12px;min-height:42px;display:flex;flex-direction:column;align-items:center;justify-content:center}
#ckM .cc s{text-decoration:none;opacity:.65}#ckM .cc.r{background:#ffe7a1}#ckM .cc.ok{background:#cfe8b8;opacity:.7}#ckM .cc.ok:after{content:'✓';position:absolute;top:0;right:3px;color:#2f7a2a;font-weight:700}#ckM .cc.now{outline:3px solid #e8a800;animation:ckP 1.2s infinite}
#ckM .bt{display:inline-block;border:3px solid #2a1d12;border-radius:8px;background:#ffd24a;color:#2a1d12;font-weight:700;font-size:15px;font-family:inherit;padding:8px 14px;cursor:pointer;box-shadow:0 3px 0 #2a1d12;margin:4px 4px 0 0}#ckM .bt.g{background:#7fd36a}#ckM .bt:disabled{opacity:.5;cursor:default}
#ckM ul{margin:4px 0 4px 18px;padding:0}#ckM li{margin:2px 0}#ckM .mi{display:flex;align-items:center;gap:8px;margin:4px 0;padding:5px 8px;border:2px solid #2a1d12;border-radius:8px;background:#fff8e6}#ckM .mi.ok{background:#cfe8b8}#ckM .mi span{flex:1}#ckM .mi em{font-style:normal;font-weight:700}
#ckT{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:10000;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none}#ckT div{background:#2a1d12;color:#ffe9a0;border:2px solid #ffd24a;border-radius:10px;padding:8px 14px;font:700 14px sans-serif;box-shadow:0 4px 12px #0008;animation:ckIn .3s}@keyframes ckIn{from{transform:translateY(12px);opacity:0}}`;
function note(t,big){if(cfg.toast&&!big){try{cfg.toast(t);return}catch(e){}}let w=$('ckT');if(!w){w=document.createElement('div');w.id='ckT';document.body.appendChild(w)}const d=document.createElement('div');d.textContent=t;w.appendChild(d);setTimeout(()=>d.remove(),4200);
 if(cfg.sound)try{cfg.sound()}catch(e){}}
const open=()=>!!$('ckO');
const canAuto=()=>{try{return !cfg.canAuto||cfg.canAuto()}catch(e){return false}};
const visible=()=>{try{return !cfg.visible||cfg.visible()}catch(e){return true}};
function ready(){if(calReady())return 1;if(!cfg.missions)return 0;const mi=misToday(),n=snap()||{};return mi.m.filter(m=>!m.got&&misVal(m,n)>=cfg.missions[m.j].n).length}
function badge(){const b=$('ckB');if(!b)return;b.style.display=visible()?'flex':'none';const c=D(),r=calReady();b.classList.toggle('rdy',r);b.innerHTML=`🎒<b>${L('Nv','Lv')} ${c.l}</b>${r?'<i>!</i>':''}`;b.title=L('Carnet du dresseur','Trainer notebook')}
function html(){const c=D(),k=c.cal,r=calReady(),cy=1+Math.floor(k.n/CAL.length),st=k.n%CAL.length,nx=[];
 for(let l=c.l+1;l<=Math.min(MAXL,c.l+4);l++)nx.push(`<li><b>${L('Nv','Lv')} ${l}</b> : ${rw(gift(l))}${l%10===0?' · '+L('titre','title')+' « '+title(l)+' »':''}</li>`);
 const cells=CAL.map((e,i)=>`<div class="cc ${e.r?'r':''} ${i<st?'ok':''} ${i===st&&r?'now':''}"><s>${L('J','D')}${i+1}</s><b>${e.r?(cfg.rareIcon||'★')+' '+e.r*cy:(cfg.cashIcon||'💰')+' '+e.c*cy}</b></div>`).join('');
 let mis='';if(cfg.missions){const mi=misToday(),n=snap()||{};mis=`<h3>🎯 ${L('Missions du jour','Daily missions')}</h3><p class="mu">${L('Nouvelles missions chaque jour. Les 3 faites = bonus.','New missions every day. All 3 done = bonus.')}</p>`+mi.m.map(m=>{const T=cfg.missions[m.j],v=Math.min(T.n,misVal(m,n));return`<div class="mi ${m.got?'ok':''}"><span>${(fr()?T.fr:T.en).replace('{n}',T.n)}</span><em>${m.got?'✓':v+' / '+T.n}</em></div>`}).join('')}
 const ex=cfg.extra?cfg.extra():'';
 return`<h2>🎒 ${L('Carnet du dresseur','Trainer notebook')} · ${title(c.l)}</h2>
 <div class="xb"><i style="width:${c.l>=MAXL?100:(100*c.x/need(c.l)).toFixed(1)}%"></i><span>${L('Niveau','Level')} ${c.l}${c.l<MAXL?` · ${fmt(c.x)} / ${fmt(need(c.l))} XP`:' · MAX'}</span></div>
 <p class="mu">${cfg.xpHelp?cfg.xpHelp():L('Tout ce que tu fais dans le jeu rapporte de l’XP. Chaque niveau donne une récompense, et un titre tous les 10 niveaux.','Everything you do in the game gives XP. Each level gives a reward, and a title every 10 levels.')}</p>
 <h3>🎁 ${L('Cadeau de connexion','Login gift')} <span class="mu">${L(`cycle ${cy} · série ${k.streak} j · record ${k.best} j`,`cycle ${cy} · streak ${k.streak} d · best ${k.best} d`)}</span></h3>
 <p class="mu">${L('Un cadeau par jour où tu joues. Sauter un jour ne fait rien perdre. Chaque cycle de 28 jours rapporte plus.','One gift per day you play. Skipping a day costs nothing. Each 28-day cycle pays more.')} ${cfg.unitHelp?cfg.unitHelp():''}</p>
 <div class="cal">${cells}</div>${r?`<button class="bt g" data-ck="cal">${L('Récupérer le cadeau du jour','Collect today’s gift')}</button>`:`<p class="mu">${L('Cadeau du jour récupéré. Reviens demain !','Today’s gift collected. Come back tomorrow!')}</p>`}
 ${mis}${ex}
 ${c.l<MAXL?`<h3>${L('Prochains niveaux','Next levels')}</h3><ul>${nx.join('')}</ul>`:''}
 <div style="margin-top:10px"><button class="bt" data-ck="close">${L('Fermer','Close')}</button></div>`}
function show(){if(busy)return;let o=$('ckO');if(!o){o=document.createElement('div');o.id='ckO';o.innerHTML='<div id="ckM"></div>';document.body.appendChild(o);
 o.addEventListener('click',e=>{if(e.target===o){hide();return}const b=e.target.closest('[data-ck]');if(!b)return;e.stopPropagation();const a=b.dataset.ck;if(a==='close')return hide();if(a==='cal')calGet();else if(cfg.action)try{cfg.action(a)}catch(er){console.error(er)}refresh()})}
 refresh()}
function refresh(){const m=$('ckM');if(m)m.innerHTML=html();badge()}
function hide(){const o=$('ckO');if(o)o.remove();badge()}
C.show=show;C.hide=hide;C.refresh=refresh;C.data=()=>cfg&&D();C.give=give;C.note=note;
C.init=function(c){cfg=c;if(!document.getElementById('ckS')){const s=document.createElement('style');s.id='ckS';s.textContent=CSS;document.head.appendChild(s)}
 const b=document.createElement('button');b.id='ckB';b.type='button';Object.assign(b.style,c.pos||{left:'12px',bottom:'12px'});b.addEventListener('click',e=>{e.stopPropagation();show()});document.body.appendChild(b);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&open()){hide();e.stopPropagation()}},true);
 clearInterval(timer);timer=setInterval(tick,1500);setTimeout(tick,600);badge()};
})();
