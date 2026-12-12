'use strict';
// Gloamspire Covenant — original roguelike deckbuilder.
const $=s=>document.querySelector(s), app=$('#app');
let seed=(+new URLSearchParams(location.search).get('seed'))||((Math.random()*1e9)|0);
function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const ri=(a,b)=>a+((rnd()*(b-a+1))|0), pick=a=>a[(rnd()*a.length)|0];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=(rnd()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let AC=null;function beep(f,d=.12,type='triangle',g=.05){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),v=AC.createGain();o.type=type;o.frequency.value=f;
 v.gain.setValueAtTime(g,AC.currentTime);v.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);
 o.connect(v).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const sfx={hit:()=>beep(160,.14,'sawtooth',.06),block:()=>beep(420,.1,'square',.035),card:()=>beep(660,.07),
 gold:()=>{beep(990,.08);setTimeout(()=>beep(1320,.1),70)},hurt:()=>beep(110,.2,'sawtooth',.07),
 win:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.22),i*130))};

/* ---------- cards: cost, type, icon, text, effect ---------- */
const CARDS={
 strike:{n:'Covenant Strike',c:1,t:'atk',i:'⚔',x:'Deal 6 damage.',dmg:6},
 guard:{n:'Warding Guard',c:1,t:'skl',i:'🛡',x:'Gain 5 Block.',blk:5},
 heavy:{n:'Bellhammer Blow',c:2,t:'atk',i:'🔔',x:'Deal 14 damage.',dmg:14},
 twin:{n:'Twin Cinders',c:1,t:'atk',i:'✦',x:'Deal 4 damage twice.',dmg:4,hits:2},
 venom:{n:'Gloam Venom',c:1,t:'atk',i:'☠',x:'Deal 3 damage. Apply 3 Poison.',dmg:3,poi:3},
 siphon:{n:'Soul Siphon',c:1,t:'atk',i:'◐',x:'Deal 5 damage. Heal 3.',dmg:5,heal:3},
 bulwark:{n:'Spire Bulwark',c:2,t:'skl',i:'♜',x:'Gain 12 Block.',blk:12},
 insight:{n:'Starlit Insight',c:0,t:'skl',i:'☾',x:'Draw 2 cards.',draw:2},
 surge:{n:'Ember Surge',c:0,t:'skl',i:'♨',x:'Gain 1 Energy. Draw 1.',en:1,draw:1},
 hex:{n:'Withering Hex',c:1,t:'skl',i:'✧',x:'Apply 2 Weak and 2 Vulnerable.',weak:2,vuln:2},
 cleave:{n:'Crescent Cleave',c:1,t:'atk',i:'☽',x:'Deal 5 damage to ALL enemies.',dmg:5,all:1},
 barrage:{n:'Thorn Barrage',c:2,t:'atk',i:'❋',x:'Deal 3 damage 4 times.',dmg:3,hits:4},
 ritual:{n:'Rite of Thorns',c:1,t:'pwr',i:'♠',x:'Power: gain 2 Strength.',str:2},
 aegis:{n:'Aegis Litany',c:1,t:'pwr',i:'✚',x:'Power: gain 3 Block each turn.',aegis:3},
 venomcloud:{n:'Venom Cloud',c:2,t:'skl',i:'☁',x:'Apply 5 Poison to ALL enemies.',poi:5,all:1},
 execute:{n:'Final Toll',c:2,t:'atk',i:'†',x:'Deal 10 damage. +10 if foe below half HP.',dmg:10,exec:10},
 mend:{n:'Mend the Covenant',c:1,t:'skl',i:'♥',x:'Heal 7 HP. Exhaust.',heal:7,exhaust:1},
 nova:{n:'Gloam Nova',c:3,t:'atk',i:'✹',x:'Deal 12 damage to ALL enemies.',dmg:12,all:1},
};
const REWARD_POOL=['heavy','twin','venom','siphon','bulwark','insight','surge','hex','cleave','barrage','ritual','aegis','venomcloud','execute','mend','nova'];
const RELICS=[
 {i:'◉',n:'Moonpearl',x:'+1 Energy on turn 1 of each fight.'},
 {i:'♞',n:'Knight Reliquary',x:'Start each fight with 8 Block.'},
 {i:'☀',n:'Sunshard Idol',x:'Heal 4 HP after each victory.'},
 {i:'♟',n:'Pawn Sigil',x:'Draw 1 extra card each turn.'},
 {i:'⚖',n:'Gilded Scales',x:'+40% gold from battles.'},
 {i:'✿',n:'Thorn Rosary',x:'Attackers take 3 damage.'}];
const FOES={
 husk:{n:'Ashen Husk',hp:26,art:'husk',moves:[['atk',7],['atk',9],['buff',2]]},
 wisp:{n:'Gloam Wisp',hp:20,art:'wisp',moves:[['atk',6],['debuff',1],['atk',8]]},
 acolyte:{n:'Thorn Acolyte',hp:32,art:'acolyte',moves:[['atk',8],['block',8],['atk',11]]},
 hound:{n:'Cinder Hound',hp:24,art:'hound',moves:[['atk',5],['atk',5],['atk',12]]},
 knight:{n:'Hollow Knight',hp:58,art:'knight',moves:[['atk',12],['block',12],['atk',15],['buff',2]]},
 oracle:{n:'Blind Oracle',hp:48,art:'oracle',moves:[['debuff',1],['atk',13],['buff',3],['atk',10]]},
 boss:{n:'Vesperine, Keeper of the Gloamspire',hp:118,art:'boss',moves:[['atk',14],['buff',3],['atk',18],['block',16],['atk',11]]}};
function foeSVG(kind,big){const h=big?172:160;const P={
 husk:['#8a7a5c','#4a3d28','M60 180 L78 84 Q100 40 122 84 L140 180 Z','◍'],
 wisp:['#9fd8ff','#2b5f9e','M100 26 Q146 84 128 132 Q114 168 100 196 Q86 168 72 132 Q54 84 100 26 Z','✦'],
 acolyte:['#7d55ad','#341a5c','M56 182 L74 76 Q100 34 126 76 L144 182 Z','♠'],
 hound:['#e08a4a','#7a3410','M34 168 L52 108 Q100 76 148 108 L166 168 L138 168 L128 136 L72 136 L62 168 Z','♨'],
 knight:['#b9c4d6','#4a5568','M58 184 L66 70 Q100 30 134 70 L142 184 Z','♞'],
 oracle:['#d9b8ff','#5c2b8a','M56 184 L78 64 Q100 30 122 64 L144 184 Z','☾'],
 boss:['#f0cf8a','#6d1f3c','M44 190 L66 52 Q100 12 134 52 L156 190 Z','♛']}[kind];
 return `<svg width="${h*.78}" height="${h}" viewBox="0 0 200 205">
 <defs><linearGradient id="g${kind}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P[0]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient></defs>
 <ellipse cx="100" cy="194" rx="62" ry="9" fill="#000" opacity=".45"/>
 <path d="${P[2]}" fill="url(#g${kind})" stroke="#0d0922" stroke-width="3"/>
 <circle cx="100" cy="66" r="27" fill="${P[0]}" stroke="#0d0922" stroke-width="3"/>
 <circle cx="90" cy="64" r="4.5" fill="#140f2a"/><circle cx="110" cy="64" r="4.5" fill="#140f2a"/>
 <text x="100" y="140" font-size="42" text-anchor="middle" fill="#ffe9a8" opacity=".9">${P[3]}</text></svg>`}
const HERO=`<svg width="150" height="196" viewBox="0 0 200 205">
 <defs><linearGradient id="gh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d4fc2"/><stop offset="1" stop-color="#241847"/></linearGradient></defs>
 <ellipse cx="100" cy="194" rx="60" ry="9" fill="#000" opacity=".45"/>
 <path d="M52 190 L72 78 Q100 38 128 78 L148 190 Z" fill="url(#gh)" stroke="#0d0922" stroke-width="3"/>
 <circle cx="100" cy="64" r="26" fill="#f2d5b8" stroke="#0d0922" stroke-width="3"/>
 <path d="M72 58 Q100 22 128 58 L120 44 Q100 34 80 44 Z" fill="#3a2a63"/>
 <circle cx="91" cy="63" r="3.6" fill="#241847"/><circle cx="109" cy="63" r="3.6" fill="#241847"/>
 <path d="M138 96 L172 40" stroke="#d8b46a" stroke-width="6" stroke-linecap="round"/>
 <circle cx="174" cy="36" r="11" fill="#ffd76a"/><circle cx="174" cy="36" r="20" fill="#ffd76a" opacity=".25"/>
 <text x="100" y="146" font-size="34" text-anchor="middle" fill="#f0cf8a">☾</text></svg>`;

/* ---------- run state ---------- */
let S=null;
function newRun(){const starter=['strike','strike','strike','strike','strike','guard','guard','guard','guard','twin'];
 S={hp:72,maxhp:72,gold:60,deck:starter.map(id=>({id,up:0})),relics:[],floor:0,node:null,log:[],
    map:genMap(),screen:'map',combat:null,kills:0};render()}
function genMap(){const rows=[];const kinds=['battle','battle','event','battle','shop','elite','rest'];
 for(let r=0;r<7;r++){const n=r===0?3:ri(2,3),row=[];
  for(let i=0;i<n;i++){let k=r===0?'battle':pick(kinds);
   if(r===3&&i===0)k='elite';if(r===5)k=i===0?'rest':'shop';if(r===6)k='rest';
   row.push({r,i,k,x:150+ (920/(n))*(i+.5)+ri(-26,26),y:452-r*60,done:false,next:[]})}
  rows.push(row)}
 for(let r=0;r<6;r++)for(const a of rows[r]){const sorted=[...rows[r+1]].sort((p,q)=>Math.abs(p.x-a.x)-Math.abs(q.x-a.x));
  a.next=[rows[r+1].indexOf(sorted[0])];if(rnd()<.55&&sorted[1])a.next.push(rows[r+1].indexOf(sorted[1]))}
 const boss={r:7,i:0,k:'boss',x:560,y:38,done:false,next:[]};
 rows[6].forEach(a=>a.next=[0]);rows.push([boss]);return rows}
function availNodes(){if(!S.node)return S.map[0];
 return S.node.next.map(i=>S.map[S.node.r+1][i])}
function hasRelic(n){return S.relics.some(r=>r.n===n)}
function topbar(){return `<div class="topbar"><span class="logo">☾ Gloamspire Covenant</span>
 <span class="stat hp">♥ <b>${S.hp}/${S.maxhp}</b></span><span class="stat gold">◉ <b>${S.gold}</b> gold</span>
 <span class="stat deckn">🂠 Deck <b>${S.deck.length}</b></span><span class="stat">Floor <b>${Math.min(S.floor+1,8)}/8</b></span>
 <span class="relics">${S.relics.map(r=>`<span class="relic" title="${r.n}: ${r.x}">${r.i}</span>`).join('')}</span></div>`}
function cardHTML(c,extra=''){const d=CARDS[c.id],up=c.up;
 const txt=d.x.replace(/\d+/g,m=>+m+(up? (d.dmg||d.blk?3:1):0));
 return `<div class="card ${d.t} ${extra}" data-id="${c.id}">
 <span class="cost">${d.c}</span><div class="cname">${d.n}${up?' +':''}</div>
 <div class="art">${d.i}</div><div class="ctype">${d.t==='atk'?'Attack':d.t==='skl'?'Skill':'Power'}</div>
 <div class="ctext">${txt}</div></div>`}

/* ---------- combat ---------- */
function startCombat(kind){const enc=kind==='boss'?['boss']:kind==='elite'?[pick(['knight','oracle'])]:
 shuffle([pick(['husk','wisp','hound']),pick(['acolyte','husk','wisp'])]).slice(0,S.floor<1?1:ri(1,2));
 const foes=enc.map(k=>{const f=FOES[k];return{kind:k,n:f.n,hp:f.hp+ri(0,6)+S.floor*2,maxhp:f.hp+6+S.floor*2,
  block:0,str:0,weak:0,vuln:0,poi:0,move:0,intent:null}});
 S.combat={foes,draw:shuffle([...S.deck]),hand:[],discard:[],exhaust:[],energy:3,turn:0,
  pblock:hasRelic('Knight Reliquary')?8:0,pstr:0,aegis:0,target:0,kind,over:false};
 S.screen='combat';S.log=[kind==='boss'?'<b>Vesperine</b> rises from the gloam…':'The covenant is tested.'];
 foes.forEach(planIntent);newTurn(true);render()}
function planIntent(f){const m=FOES[f.kind].moves[f.move%FOES[f.kind].moves.length];f.move++;
 f.intent={type:m[0],v:m[1]}}
function intentText(f){const i=f.intent;if(!i)return'';
 if(i.type==='atk')return`⚔ Intent: attack ${Math.max(0,i.v+f.str-(f.weak?2:0))}`;
 if(i.type==='block')return`🛡 Intent: gain ${i.v} Block`;
 if(i.type==='buff')return`▲ Intent: gain ${i.v} Strength`;
 return`✧ Intent: sap your next draw`}
function drawCards(n){const c=S.combat;for(let i=0;i<n;i++){if(!c.draw.length){c.draw=shuffle(c.discard);c.discard=[]}
 if(c.draw.length&&c.hand.length<9)c.hand.push(c.draw.pop())}}
function newTurn(first){const c=S.combat;c.turn++;c.energy=3+(first&&hasRelic('Moonpearl')?1:0);
 if(!first)c.pblock=0;if(c.aegis)c.pblock+=c.aegis;
 c.discard.push(...c.hand);c.hand=[];drawCards(5+(hasRelic('Pawn Sigil')?1:0))}
function hurtFoe(f,amt){if(f.vuln)amt+=Math.ceil(amt*.5);const blocked=Math.min(f.block,amt);
 f.block-=blocked;f.hp-=(amt-blocked);return amt-blocked}
function playCard(idx){const c=S.combat;if(!c||c.over)return;const card=c.hand[idx];if(!card)return;
 const d=CARDS[card.id];if(d.c>c.energy){beep(90,.15,'square',.05);return}
 c.energy-=d.c;c.hand.splice(idx,1);const up=card.up?3:0;const tgt=c.foes[c.target]&&c.foes[c.target].hp>0?
  c.foes[c.target]:c.foes.find(f=>f.hp>0);
 if(d.dmg){const targets=d.all?c.foes.filter(f=>f.hp>0):[tgt];
  for(const f of targets)for(let h=0;h<(d.hits||1);h++){let amt=d.dmg+up+c.pstr;
   if(d.exec&&f.hp<f.maxhp/2)amt+=d.exec;const dealt=hurtFoe(f,amt);
   S.log.unshift(`<b>${d.n}</b> hits ${f.n} for ${dealt}.`)}sfx.hit()}
 if(d.poi){(d.all?c.foes.filter(f=>f.hp>0):[tgt]).forEach(f=>f.poi+=d.poi);S.log.unshift(`<b>${d.n}</b>: poison spreads.`)}
 if(d.weak&&tgt){tgt.weak+=d.weak;tgt.vuln+=d.vuln;S.log.unshift(`<b>${d.n}</b> withers ${tgt.n}.`)}
 if(d.blk){c.pblock+=d.blk+up;sfx.block();S.log.unshift(`<b>${d.n}</b>: +${d.blk+up} Block.`)}
 if(d.heal){S.hp=Math.min(S.maxhp,S.hp+d.heal);S.log.unshift(`<b>${d.n}</b>: heal ${d.heal}.`)}
 if(d.str)c.pstr+=d.str;if(d.aegis)c.aegis+=d.aegis;if(d.en)c.energy+=d.en;if(d.draw)drawCards(d.draw);
 sfx.card();(d.exhaust||d.t==='pwr'?c.exhaust:c.discard).push(card);
 c.foes=c.foes;if(c.foes.every(f=>f.hp<=0))return winCombat();render()}
function endTurn(){const c=S.combat;if(!c||c.over)return;
 for(const f of c.foes){if(f.hp<=0)continue;f.block=0;
  if(f.poi){f.hp-=f.poi;S.log.unshift(`Poison bites ${f.n} for ${f.poi}.`);f.poi=Math.max(0,f.poi-1)}
  if(f.hp<=0)continue;const i=f.intent;
  if(i.type==='atk'){let amt=Math.max(0,i.v+f.str-(f.weak?2:0));const blocked=Math.min(c.pblock,amt);
   c.pblock-=blocked;S.hp-=(amt-blocked);if(amt-blocked)sfx.hurt();
   if(hasRelic('Thorn Rosary'))f.hp-=3;
   S.log.unshift(`${f.n} attacks for ${amt}${blocked?` (${blocked} blocked)`:''}.`)}
  else if(i.type==='block'){f.block+=i.v;S.log.unshift(`${f.n} raises ${i.v} Block.`)}
  else if(i.type==='buff'){f.str+=i.v;S.log.unshift(`${f.n} grows stronger (+${i.v} Strength).`)}
  else{c.discard.push({id:'guard',up:0});S.log.unshift(`${f.n}'s hex dulls your deck.`)}
  if(f.weak)f.weak--;if(f.vuln)f.vuln--;planIntent(f)}
 if(S.hp<=0){S.hp=0;S.screen='dead';return render()}
 if(c.foes.every(f=>f.hp<=0))return winCombat();
 newTurn(false);render()}
function winCombat(){const c=S.combat;c.over=true;S.kills++;
 let gold=c.kind==='boss'?0:c.kind==='elite'?ri(38,55):ri(16,30);
 if(hasRelic('Gilded Scales'))gold=Math.round(gold*1.4);S.gold+=gold;
 if(hasRelic('Sunshard Idol'))S.hp=Math.min(S.maxhp,S.hp+4);sfx.win();sfx.gold();
 if(c.kind==='boss'){S.screen='victory';return render()}
 S.reward={gold,cards:shuffle([...REWARD_POOL]).slice(0,3).map(id=>({id,up:0})),
  relic:c.kind==='elite'?pick(RELICS.filter(r=>!hasRelic(r.n))):null};
 S.screen='reward';render()}

/* ---------- screens ---------- */
const NODE_ICON={battle:'⚔',elite:'♞',rest:'☾',shop:'◉',event:'✧',boss:'♛'};
function render(){if(!S)return renderTitle();
 if(S.screen==='map')return renderMap();if(S.screen==='combat')return renderCombat();
 if(S.screen==='reward')return renderReward();if(S.screen==='rest')return renderRest();
 if(S.screen==='shop')return renderShop();if(S.screen==='event')return renderEvent();
 if(S.screen==='deck')return renderDeck();if(S.screen==='dead')return renderEnd(false);
 if(S.screen==='victory')return renderEnd(true)}
function renderTitle(){app.innerHTML=`<div class="screen">
 <h1 class="title">Gloamspire<br>Covenant</h1>
 <p class="sub">A roguelike deckbuilder — climb eight floors of the drowned spire,<br>draft a deck of covenant cards, and break Vesperine's keeping.</p>
 <p class="center" style="margin-top:30px"><button class="btn" onclick="newRun()">☾ &nbsp;Begin the Climb&nbsp; ☽</button></p>
 <div class="howto"><b style="color:#f0cf8a">How to play.</b> Pick a room on the spire map. In battle you draw
 <b>5 cards</b> a turn and spend <b>⚡ Energy</b> to play them — click a card (or press 1–9), click an enemy to aim,
 <b>E</b> ends your turn. Read each enemy's <b>intent</b> before it strikes. Win to draft 1 of 3 new cards;
 elites drop relics. Rest to heal or upgrade, spend gold at shops, brave strange events —
 and face the Keeper on the final floor. Death ends the run; the deck you built is the story.</div></div>`}
function renderMap(){const avail=availNodes();let paths='';
 for(const row of S.map)for(const a of row)for(const j of a.next){const b=S.map[a.r+1][j];
  paths+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${a.done?'#5fd69a':'#8f7bd8'}" stroke-width="3" stroke-dasharray="7 7" opacity=".75"/>`}
 app.innerHTML=topbar()+`<div class="screen">
 <h2 style="text-align:center;font-size:30px;color:#f4d894;font-variant:small-caps;letter-spacing:2px;margin-top:14px">
 The Gloamspire — choose your next room</h2>
 <div class="mapwrap"><svg width="1120" height="492" style="position:absolute;inset:0">${paths}</svg>
 ${S.map.flat().map(n=>`<div class="node ${n.k==='boss'?'boss':''} ${n.done?'done':''} ${avail.includes(n)?'avail':''}"
   style="left:${n.x}px;top:${n.y}px" ${avail.includes(n)?`onclick="enterNode(${n.r},${n.i})"`:''}>
   ${n.done?'✓':NODE_ICON[n.k]}<small>${n.k==='boss'?'THE KEEPER':n.k}</small></div>`).join('')}
 </div>
 <p class="center"><button class="btn" onclick="S.screen='deck';render()">🂠 View Deck (${S.deck.length})</button></p></div>`}
function enterNode(r,i){const n=S.map[r][i];S.node=n;S.floor=r;n.done=true;sfx.card();
 if(n.k==='battle'||n.k==='elite'||n.k==='boss')startCombat(n.k);
 else{S.screen=n.k;if(n.k==='shop')S.shop=shuffle([...REWARD_POOL]).slice(0,4).map(id=>({id,up:0,price:ri(38,72)}));
  if(n.k==='event')S.event=pick(EVENTS);render()}}
function badges(f){let b='';if(f.block)b+=`<span class="badge block">🛡 ${f.block} Block</span>`;
 if(f.str)b+=`<span class="badge">▲ ${f.str} Strength</span>`;if(f.poi)b+=`<span class="badge poison">☠ ${f.poi} Poison</span>`;
 if(f.weak)b+=`<span class="badge">▼ Weak ${f.weak}</span>`;if(f.vuln)b+=`<span class="badge">◎ Vulnerable ${f.vuln}</span>`;return b}
function renderCombat(){const c=S.combat;const n=c.hand.length;
 app.innerHTML=topbar()+`<div class="screen"><div class="arena">
 <svg class="spires" width="1280" height="438"><path d="M60 438 L110 150 L160 438 Z M1010 438 L1075 90 L1140 438 Z M430 438 L480 210 L530 438 Z" fill="#1b1436"/>
 <circle cx="640" cy="86" r="44" fill="#f4d894" opacity=".85"/><circle cx="622" cy="74" r="40" fill="#241847" opacity=".55"/></svg>
 <div class="floor"></div>
 <div class="turntag">Floor ${S.floor+1} · Turn ${c.turn} · ${c.kind==='boss'?'THE KEEPER':c.kind==='elite'?'ELITE BATTLE':'BATTLE'}</div>
 <div class="log">${S.log.slice(0,5).join('<br>')}</div>
 <div class="hero"><div class="portrait">${HERO}</div><div class="nameplate">Wren, Covenant-Bearer</div>
  <div class="hpbar"><i style="width:${S.hp/S.maxhp*100}%"></i><span>♥ ${S.hp}/${S.maxhp}</span></div>
  <div class="badges">${c.pblock?`<span class="badge block">🛡 ${c.pblock} Block</span>`:''}
  ${c.pstr?`<span class="badge">▲ ${c.pstr} Strength</span>`:''}${c.aegis?`<span class="badge">✚ Aegis ${c.aegis}</span>`:''}</div></div>
 <div class="foes">${c.foes.map((f,i)=>f.hp<=0?'':`<div class="foe ${c.target===i?'target':''}" onclick="S.combat.target=${i};render()">
  <div class="intent ${f.intent.type==='atk'?'':'buff'}">${intentText(f)}</div>
  <div class="portrait">${foeSVG(f.kind,f.kind==='boss')}</div>
  <div class="nameplate">${f.n}</div>
  <div class="hpbar"><i style="width:${Math.max(0,f.hp/f.maxhp*100)}%"></i><span>♥ ${Math.max(0,f.hp)}/${f.maxhp}</span></div>
  <div class="badges">${badges(f)}</div></div>`).join('')}</div></div>
 <div class="handzone">
  <div class="energy"><b>${c.energy}</b><small>⚡ ENERGY</small></div>
  <div class="pile" id="drawpile"><div class="stack">🂠</div>Draw pile<br><b>${c.draw.length}</b></div>
  <div class="hand">${c.hand.map((card,i)=>{const rot=(i-(n-1)/2)*4.5,dy=Math.abs(i-(n-1)/2)*7;
   return cardHTML(card,CARDS[card.id].c>c.energy?'unplayable':'')
    .replace('class="card',`onclick="playCard(${i})" style="transform:rotate(${rot}deg) translateY(${dy}px)" class="card`)
    .replace('</div>',`<span class="key">${i+1}</span></div>`)}).join('')}</div>
  <div class="pile" id="discardpile"><div class="stack">♺</div>Discard<br><b>${c.discard.length}</b></div>
  <button class="btn endturn" onclick="endTurn()">End Turn ▸<br><small style="font-size:12px">press E</small></button>
 </div></div>`}
function renderReward(){const r=S.reward;
 app.innerHTML=topbar()+`<div class="screen"><div class="panel"><h2>✦ Victory ✦</h2>
 <p>You claim <b style="color:#ffd76a">◉ ${r.gold} gold</b>${r.relic?` and the relic <b style="color:#f0cf8a">${r.relic.i} ${r.relic.n}</b> — ${r.relic.x}`:''}.
 <br>Draft one card into your deck (${S.deck.length} cards), or skip.</p>
 <div class="choices">${r.cards.map((c,i)=>cardHTML(c).replace('class="card',`onclick="takeReward(${i})" class="card`)).join('')}</div>
 <p style="margin-top:24px"><button class="btn" onclick="takeReward(-1)">Skip — keep the deck lean</button></p>
 </div></div>`}
function takeReward(i){if(i>=0)S.deck.push(S.reward.cards[i]);
 if(S.reward.relic&&!hasRelic(S.reward.relic.n))S.relics.push(S.reward.relic);
 sfx.gold();S.screen='map';render()}
function renderRest(){app.innerHTML=topbar()+`<div class="screen"><div class="panel"><h2>☾ A Quiet Landing</h2>
 <p>Moonlight pools on the stone. Rest, or hone one card of your covenant.</p>
 <div class="choices"><button class="btn" onclick="S.hp=Math.min(S.maxhp,S.hp+22);S.screen='map';sfx.win();render()">♥ Rest — heal 22 HP</button>
 <button class="btn" onclick="upgradeRandom()">✦ Upgrade a random card</button></div>
 <p id="restmsg"></p></div></div>`}
function upgradeRandom(){const c=pick(S.deck.filter(c=>!c.up));if(c){c.up=1;
 $('#restmsg').innerHTML=`<b style="color:#f0cf8a">${CARDS[c.id].n} +</b> — the covenant deepens.`;sfx.win()}
 setTimeout(()=>{S.screen='map';render()},1100)}
const EVENTS=[
 {t:'The Weeping Fountain',x:'A fountain weeps silver water. Drink deep, or bottle it for the road?',
  a:['♥ Drink — heal 16 HP',()=>S.hp=Math.min(S.maxhp,S.hp+16)],b:['◉ Bottle it — gain 45 gold',()=>S.gold+=45]},
 {t:'A Gambler of Bones',x:'“One roll, bearer. Win a relic’s blessing, or pay the toll.”',
  a:['⚄ Roll — 50%: +8 max HP, else lose 9 HP',()=>rnd()<.5?(S.maxhp+=8,S.hp+=8):S.hp-=9],
  b:['Walk away',()=>{}]},
 {t:'The Forgotten Armory',x:'Racks of covenant blades hum in the dark. Take one, or strip the gold fittings.',
  a:['⚔ Take a random card',()=>S.deck.push({id:pick(REWARD_POOL),up:0})],b:['◉ Strip fittings — +55 gold',()=>S.gold+=55]}];
function renderEvent(){const e=S.event;
 app.innerHTML=topbar()+`<div class="screen"><div class="panel"><h2>✧ ${e.t}</h2><p>${e.x}</p>
 <div class="choices"><button class="btn" onclick="doEvent(0)">${e.a[0]}</button>
 <button class="btn" onclick="doEvent(1)">${e.b[0]}</button></div></div></div>`}
function doEvent(i){(i?S.event.b:S.event.a)[1]();if(S.hp<=0){S.hp=0;S.screen='dead'}else S.screen='map';sfx.gold();render()}
function renderShop(){app.innerHTML=topbar()+`<div class="screen"><div class="panel"><h2>◉ The Gloam Merchant</h2>
 <p>“Cards for the climb, bearer. Gold talks; the spire listens.” You carry <b style="color:#ffd76a">◉ ${S.gold}</b>.</p>
 <div class="shoprow">${S.shop.map((c,i)=>`<div>${cardHTML(c).replace('class="card',`onclick="buyCard(${i})" class="card ${S.gold<c.price||c.sold?'unplayable':''}`)}
 <div class="price">${c.sold?'— sold —':'◉ '+c.price+' gold'}</div></div>`).join('')}</div>
 <p style="margin-top:20px"><button class="btn" onclick="removeCard()" ${S.gold<50?'disabled':''}>✂ Remove a card — ◉ 50</button>
 <button class="btn" onclick="S.screen='map';render()">Leave the shop ▸</button></p></div></div>`}
function buyCard(i){const c=S.shop[i];if(c.sold||S.gold<c.price)return;S.gold-=c.price;c.sold=true;
 S.deck.push({id:c.id,up:0});sfx.gold();render()}
function removeCard(){if(S.gold<50||S.deck.length<6)return;S.gold-=50;
 const i=S.deck.findIndex(c=>c.id==='strike');S.deck.splice(i<0?0:i,1);sfx.card();render()}
function renderDeck(){app.innerHTML=topbar()+`<div class="screen"><div class="panel"><h2>🂠 Your Covenant Deck — ${S.deck.length} cards</h2>
 <div class="deckgrid">${[...S.deck].sort((a,b)=>CARDS[a.id].n.localeCompare(CARDS[b.id].n)).map(c=>cardHTML(c)).join('')}</div>
 <p style="margin-top:16px"><button class="btn" onclick="S.screen='map';render()">▸ Back to the map</button></p></div></div>`}
function renderEnd(won){app.innerHTML=topbar()+`<div class="screen">
 <h1 class="title" style="font-size:60px">${won?'✦ The Spire Is Broken ✦':'The Gloam Claims You'}</h1>
 <p class="sub">${won?'Vesperine’s keeping ends. Dawn spills down the Gloamspire, and the covenant is kept.':
  'Your cards scatter like moths. The spire keeps its keeper — this time.'}<br>
 Floors climbed: ${S.floor+1}/8 · Battles won: ${S.kills} · Deck: ${S.deck.length} cards · Relics: ${S.relics.length} · Gold: ◉ ${S.gold}</p>
 <p class="center" style="margin-top:34px"><button class="btn" onclick="newRun()">☾ &nbsp;Climb Again — a new run&nbsp; ☽</button></p></div>`}
document.addEventListener('keydown',e=>{if(!S)return;
 if(S.screen==='combat'){if(e.key>='1'&&e.key<='9')playCard(+e.key-1);
  if(e.key==='e'||e.key==='E'||e.key===' ')endTurn()}
 else if(S.screen==='map'&&e.key==='d'){S.screen='deck';render()}});
/* screenshot states: real game states, seeded, for the dossier */
(function(){const q=new URLSearchParams(location.search),shot=q.get('shot');
 if(!shot)return renderTitle();newRun();
 if(shot==='map'){S.node=S.map[2][0];S.map[0].forEach(n=>n.done=true);S.map[1][0].done=true;S.map[2][0].done=true;
  S.floor=2;S.gold=143;S.hp=58;S.relics=[RELICS[0],RELICS[2]];
  S.deck.push({id:'heavy',up:1},{id:'venom',up:0},{id:'ritual',up:0});S.screen='map';render()}
 else if(shot==='reward'){S.floor=3;S.gold=167;S.hp=51;S.relics=[RELICS[1]];
  S.deck.push({id:'cleave',up:0},{id:'hex',up:1});S.reward={gold:47,relic:RELICS[5],
  cards:[{id:'nova',up:0},{id:'barrage',up:0},{id:'aegis',up:0}]};S.screen='reward';render()}
 else{/* battle / boss: a rich mid-fight state */
  S.floor=shot==='boss'?7:4;S.gold=188;S.hp=shot==='boss'?63:57;S.relics=[RELICS[0],RELICS[3],RELICS[5]];
  S.deck.push({id:'heavy',up:1},{id:'venom',up:0},{id:'ritual',up:0},{id:'cleave',up:0},{id:'surge',up:0});
  startCombat(shot==='boss'?'boss':'elite');
  const c=S.combat;c.turn=3;c.energy=2;c.pblock=9;c.pstr=2;
  c.hand=[{id:'heavy',up:1},{id:'venom',up:0},{id:'guard',up:0},{id:'cleave',up:0},{id:'surge',up:0}];
  c.discard=[{id:'strike',up:0},{id:'strike',up:0},{id:'guard',up:0},{id:'twin',up:0}];
  if(c.foes[0]){c.foes[0].hp=Math.round(c.foes[0].maxhp*.55);c.foes[0].poi=4;c.foes[0].vuln=2}
  S.log=['<b>Rite of Thorns</b>: +2 Strength.','<b>Twin Cinders</b> hits for 6 and 6.','Poison bites for 5.'];
  render()}})();
