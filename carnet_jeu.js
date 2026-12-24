/* Branchement du carnet (carnet.js) dans PokeTabs. Chargé après le jeu par une balise <script src="carnet_jeu.js"> en fin de page. */
/* ---------- Carnet du dresseur (V01.07.00) : niveau de compte, cadeau de connexion 28 jours (module carnet.js) ---------- */
const CK_CASH=()=>Math.max(150,Math.round(80*Math.pow(Math.max(1,SAVE.best||1),1.15)*(1+(SAVE.cycle||0))));
if(window.Carnet)Carnet.init({id:'poketabs',lang:()=>OPT.lang==='en'?'en':'fr',data:()=>SAVE,persist:()=>{dirty=true;saveGame()},
 visible:()=>!HOME.on&&!B,canAuto:()=>$('modal').hidden&&(SAVE.mons||[]).length>=4&&(SAVE.st.wins||0)>0,pos:{left:'12px',bottom:'12px'},
 counters:()=>{const t=SAVE.st||{};return{wins:t.wins||0,lay:t.lay||0,evo:t.evo||0,train:t.train||0,buy:t.buy||0,arena:t.arenaWin||0,defi:t.defi||0,boss:t.boss||0,dmax:t.dmaxRun||0,exp:t.exp||0,sh:t.sh||0,auc:t.auc||0,dex:Object.keys(SAVE.dex||{}).length,best:SAVE.best||0,cyc:SAVE.cycle||0}},
 xp:{wins:25,lay:15,evo:120,train:10,buy:8,arena:150,defi:200,boss:250,dmax:200,exp:60,sh:300,auc:40,dex:180,best:400,cyc:5000},xpBase:500,xpStep:3200,
 give:(k,m)=>{if(k==='rare'){let n=0;for(let i=0;i<m;i++){const e=superEgg();if(addEgg(e))n++;else SAVE.coins+=CK_CASH()*4}if(n)toast(`🥚 ${OPT.lang==='en'?n+' super egg(s) added to your bag':n+' super œuf(s) ajouté(s) à ton sac'}`)}else SAVE.coins+=CK_CASH()*m;try{renderTop()}catch(e){}},
 cashTxt:m=>`+${fmt(CK_CASH()*m)} ${OPT.lang==='en'?'coins':'pièces'}`,rareTxt:m=>OPT.lang==='en'?`+${m} super egg(s)`:`+${m} super œuf(s)`,cashIcon:'🪙',rareIcon:'🥚',
 unitHelp:()=>OPT.lang==='en'?`🪙 = ${fmt(CK_CASH())} coins (grows with your best board), 🥚 = rare super egg.`:`🪙 = ${fmt(CK_CASH())} pièces (augmente avec ton meilleur tableau), 🥚 = super œuf rare.`,
 xpHelp:()=>OPT.lang==='en'?'Everything gives XP: battles won, eggs laid, evolutions, training, new Pokédex entries, best board, arena, challenges, bosses, Dynamax, expeditions, shinies, Master cycles. Your daily missions stay in the Adventures tab.':'Tout rapporte de l’XP : combats gagnés, œufs pondus, évolutions, entraînement, nouvelles entrées du Pokédex, meilleur tableau, arène, défis, boss, Dynamax, expéditions, chromatiques, cycles de Maître. Tes missions du jour restent dans l’onglet Aventures.'});

