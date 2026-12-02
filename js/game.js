/* game.js: Design Quest engine (canvas), runs inside the monitor */
/* ================= DESIGN QUEST (runs inside the monitor) ================= */
const W=960,H=540,FX0=40,FX1=920,FY0=100,FY1=510;
let DK=true;const T={bg:'#0c0e18',ink:'#FAF9F6',dim:'#8b8fa8',pan:'#141824e6',star:'#262a40',line:'#3a3f5c',lock:'#23263a',lockL:'#3a3f55',node:'#A64DFF',done:'#2fbf71',vig:'#000a',lit:'lighter'};function TH(){}const ec=c=>c;

/* ---------- save ---------- */
let S={done:[],xp:0,boss:0,bon:0};
{const v=store.get('dq2',null);if(v&&Array.isArray(v.done))S=Object.assign(S,v);const hot=window.claude&&window.claude.hot;if(hot&&hot.data&&Array.isArray(hot.data.done))S=Object.assign(S,hot.data);if(hot&&hot.snapshot)hot.snapshot(()=>S)}
const save=()=>store.set('dq2',S);
const coreOf=p=>STEPS.map((s,i)=>s.ph===p&&!s.opt?i:-1).filter(i=>i>=0);
const optOf=p=>STEPS.map((s,i)=>s.ph===p&&s.opt?i:-1).filter(i=>i>=0);
const pDone=p=>coreOf(p).every(i=>S.done.includes(i));
const pOpen=p=>p===0||(p<4?pDone(p-1):[0,1,2,3].every(pDone));
const nPh=()=>[0,1,2,3].filter(pDone).length;

/* ---------- sprites ---------- */
const FW=104,FH=92;const spr=new Image();const wsp=document.createElement('canvas');let ready=false;
spr.onload=()=>{wsp.width=spr.width;wsp.height=spr.height;const c=wsp.getContext('2d');c.drawImage(spr,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#fff';c.fillRect(0,0,wsp.width,wsp.height);ready=true};spr.src=ASSET.sm;
let muted=store.get('dq-mute',false);
function sfx(f,d=.08,type='square',v=.05,slide=0){if(muted)return;try{const ac=actx();if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),ac.currentTime+d);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function drawHero(c,x,y,o){const t=o.t||0,f=o.face||1,st=o.state||'idle',z=o.z||0;c.save();c.globalAlpha=o.alpha==null?1:o.alpha;const k1=1-Math.min(.5,z/120);c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(x,y,24*k1,7*k1,0,0,6.3);c.fill();if(!ready){c.restore();return}
 c.translate(Math.round(x),Math.round(y-z));if(o.rot)c.rotate(o.rot);if(f<0)c.scale(-1,1);const s=o.scale||1,img=o.flash?wsp:spr;let fr=4,bob=0,lean=0;
 if(st==='walk'||st==='run'){fr=Math.floor((o.walk||t)*(st==='run'?13:8))%4;lean=st==='run'?3:0}else if(st==='jump')fr=3;else if(st==='attack')fr=5;else if(st==='special')fr=6;else if(st==='hurt')fr=7;else if(st==='win'){fr=6;bob=-Math.round(Math.abs(Math.sin(t*6))*4)}
 const sx=fr*FW,dx=-FW/2*s+lean*s,dy=-FH*s+2*s+bob*s;
 if(st==='idle'){const b=Math.sin(t*2.4)>.2?1:0,cut=Math.round(FH*.56);c.drawImage(img,sx,cut,FW,FH-cut,dx,dy+cut*s,FW*s,(FH-cut)*s);c.drawImage(img,sx,0,FW,cut+1,dx,dy-b*s,FW*s,(cut+1)*s)}else c.drawImage(img,sx,0,FW,FH,dx,dy,FW*s,FH*s);c.restore()}

/* ---------- canvas + input ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');let SC=1,DPR=1;
function fit(){const g=$('#gmain');if(!g||!g.clientWidth)return;const ob=$('#obj'),tc=$('#touch');const stObj=getComputedStyle(ob).position==='static';const tH=(tc.offsetParent&&$('#mgame').contains(tc))?tc.offsetHeight:0;SC=Math.max(.15,Math.min(g.clientWidth/W,(g.clientHeight-(stObj?ob.offsetHeight+12:0)-tH)/H));DPR=Math.min(2,devicePixelRatio||1);cv.style.width=W*SC+'px';cv.style.height=H*SC+'px';cv.width=Math.round(W*SC*DPR);cv.height=Math.round(H*SC*DPR)}
const gro=new ResizeObserver(()=>{if(G.open)fit()});gro.observe($('#gmain'));
const keys=new Set(),hit=new Set();const KM={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',escape:'esc',p:'esc',enter:'e'};
addEventListener('keydown',e=>{if(!G.open)return;if(e.target.matches&&e.target.matches('input,select,textarea'))return;let k=e.key.toLowerCase();k=KM[k]||k;const ov=$('#ovl').classList.contains('on');
 if(['w','a','s','d',' ','j','k','e','shift','esc','1','2','3','4'].includes(k)){if(ov&&(k===' '||k==='e')&&document.activeElement&&document.activeElement.tagName==='BUTTON')return;e.preventDefault();if(!keys.has(k))hit.add(k);keys.add(k)}});
addEventListener('keyup',e=>{let k=e.key.toLowerCase();k=KM[k]||k;keys.delete(k)});addEventListener('blur',()=>keys.clear());
const joy={x:0,y:0,id:null};
{const j=$('#joy'),kn=$('#knob');const mv=e=>{const r=j.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const m=Math.hypot(dx,dy),R=r.width/2-10;if(m>R){dx=dx/m*R;dy=dy/m*R}joy.x=dx/R;joy.y=dy/R;kn.style.transform=`translate(${dx}px,${dy}px)`};
 j.addEventListener('pointerdown',e=>{joy.id=e.pointerId;j.setPointerCapture(e.pointerId);mv(e)});j.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)mv(e)});const up=()=>{joy.id=null;joy.x=joy.y=0;kn.style.transform=''};j.addEventListener('pointerup',up);j.addEventListener('pointercancel',up);
 $$('.tb').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();if(k==='shift'){G.runT=!G.runT;b.classList.toggle('on',G.runT);return}hit.add(k);keys.add(k);b.classList.add('on')});const u=()=>{if(k!=='shift'){keys.delete(k);b.classList.remove('on')}};b.addEventListener('pointerup',u);b.addEventListener('pointerleave',u);b.addEventListener('pointercancel',u)})}
if(matchMedia('(pointer:coarse)').matches)document.documentElement.classList.add('coarse');
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();const x=(e.clientX-r.left)/SC,y=(e.clientY-r.top)/SC;if(G.scene==='map')mapClick(x,y)});

/* ---------- state ---------- */
const G={open:false,scene:'map',t:0,dlg:false,paused:false,runT:false,sel:0,shake:0,L:null,P:null,parts:[],nums:[],bolts:[],toast:'',toastT:0};
const stat=()=>{const d=pDone;return{maxHp:100+(d(0)?10:0),maxEn:100,spd:1+(d(1)?.15:0),dmg:1+(d(2)?1:0),spread:d(2)?5:3,pcd:d(3)?4:5,regen:d(3)?2:0,pcost:35,dodge:12,compass:d(0)}};
function newPlayer(){const st=stat();return{x:110,y:440,face:1,ax:1,ay:0,hp:st.maxHp,en:st.maxEn,z:0,vz:0,inv:0,atk:0,acd:0,combo:0,comboT:0,pcd:0,hurt:0,walk:0,state:'idle',dash:0,carry:null,tri:0,shield:0,dead:0,sp:0}}
function toast(s,t=2.6){G.toast=s;G.toastT=t}
function burst(x,y,col,n=16,sp=180){if(RM)n=Math.ceil(n/2);for(let i=0;i<n;i++){const a=Math.random()*6.28,v=sp*(.3+Math.random());G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,l:.5+Math.random()*.5,c:col,s:2+Math.random()*4|0})}}
function num(x,y,s,c){G.nums.push({x,y,s,c:c||T.ink,l:1})}
function shake(v){if(!RM)G.shake=Math.max(G.shake,v)}
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- open / close inside the monitor ---------- */
let opener=null;
function mountGame(){const root=$('#gameRoot');root.hidden=false;document.body.style.overflow='hidden'}
function launch(){opener=document.activeElement;const go=()=>{mountGame();G.open=true;if(innerWidth>=620){$('#stage').classList.add('playing');$('#mon').classList.add('playing','glitch');sparks(18);setTimeout(()=>$('#mon').classList.remove('glitch'),400)}fit();setTimeout(fit,750);G.scene='map';G.sel=Math.min(4,[0,1,2,3,4].filter(pOpen).pop());setHUD();last=performance.now();if(!G.loop){G.loop=1;requestAnimationFrame(loop)}intro()};
 if(innerWidth<620){go();return}finishIntro();ROOM.sitThen(()=>{ROOM.react('game');setTimeout(go,RM?0:650)})}
function exitGame(){titleSave();G.open=false;G.paused=false;keys.clear();$('#ovl').classList.remove('on');$('#gameRoot').hidden=true;document.body.style.overflow='';$('#stage').classList.remove('playing');$('#mon').classList.remove('playing');$('#mon').classList.add('glitch');setTimeout(()=>$('#mon').classList.remove('glitch'),400);selTab('quest');setTimeout(()=>ROOM.turn(900),300);say('Thanks for playing! The cabinet has the real work.',2800);(innerWidth<620?$('#mPlay'):$('#enter')).focus({preventScroll:true})}
$('#enter').addEventListener('click',launch);$('#mPlay').addEventListener('click',launch);
$('#bExit').addEventListener('click',exitGame);
$('#bPause').addEventListener('click',()=>{if(G.scene==='level'&&!G.paused)pause()});
$('#bMute').addEventListener('click',e=>{muted=!muted;store.set('dq-mute',muted);e.currentTarget.textContent=muted?'MUTE':'SFX'});$('#bMute').textContent=muted?'MUTE':'SFX';
$('#bBoard').addEventListener('click',()=>board());

/* ---------- cards ---------- */
function card(html,acc){$('#ovlc').innerHTML=html;$('#ovlc').style.setProperty('--pc',acc||C.azure);$('#ovl').classList.add('on');G.paused=true;const b=$('#ovlc').querySelector('.btn.pri,button,a');if(b)setTimeout(()=>b.focus({preventScroll:true}),30)}
function closeCard(){$('#ovl').classList.remove('on');G.paused=false;G.dlg=false;G.pauseOpen=0;cv.focus({preventScroll:true})}
$('#ovl').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='go'||a==='resume')closeCard();else if(a==='map'||a==='start')toMap();else if(a==='retry')enterStep(G.L.boss?13:G.L.i);else if(a==='next')enterStep(+b.dataset.i);else if(a==='exit')exitGame();
 else if(a==='work'){exitGame();setTimeout(()=>{if(innerWidth<620){mTab('work');window.scrollTo(0,0)}else $('#trophy').click()},400)}
 else if(a==='reset'){S={done:[],xp:0,boss:0,bon:0};save();setHUD();toMap()}else if(a==='opt')answer(+b.dataset.i);else if(a==='done'){const cb=G.dlgCb;G.dlgCb=null;closeCard();cb&&cb()}else if(a==='board'){board(true)}else if(a==='back'){G.back?G.back():closeCard()}});
function intro(){card(`<span class="tag">Player 1</span><h3>Hi, I'm Sumanth.</h3><p>Help me take a vague pain point all the way to a shipped product: four phases, then the boss. Mistakes cost nothing here; you get an explanation and try again.</p><p class="small">${esc(SCEN)}</p><div class="ctl"><kbd>WASD / arrows</kbd><span>Move (Shift to run)</span><kbd>E / Enter</kbd><span>Talk, read, pick up, drop</span><kbd>J</kbd><span>Insight bolt, 3 fast for a combo</span><kbd>K</kbd><span>Clarity pulse clears everything nearby</span><kbd>Space</kbd><span>Dodge</span><kbd>P / Esc</kbd><span>Pause</span></div><div class="row"><button class="btn pri" data-a="start">To the quest map ▶</button>${S.done.length?'<button class="btn" data-a="reset">Start over</button>':''}<button class="btn" data-a="exit">Return to workspace</button></div>`)}
function toMap(){G.toastT=0;G.scene='map';G.L=null;closeCard();setHUD()}
function enterStep(i){G.toastT=0;G.L=i===13?mkBoss():mk(i);G.P=newPlayer();G.parts=[];G.nums=[];G.bolts=[];G.scene='level';setHUD();
 if(i===13){card(`<span class="tag">Final boss</span><h3>Target User Requirements</h3><p>Validate all 7 mandatory items at the pylons (press E): 4 user needs and 3 product constraints (business, technical, quality). Each pylon shows the need, acceptance criteria, evidence and validation method.</p><p>Dodge scope-change orbs with Space; J destroys orbs and edge cases. Gold orbs are bonus features: nice to have, but they never replace an essential.</p><div class="row"><button class="btn pri" data-a="go">Start ▶</button><button class="btn" data-a="board">Requirements board</button><button class="btn" data-a="map">Back to map</button></div>`,C.tang);return}
 const s=STEPS[i];card(`<span class="tag">${PHASES[s.ph].k}${s.opt?' · optional':''}</span><span class="tag">${esc(s.env)}</span><h3>${esc(s.n)}</h3><p>${esc(s.obj)}</p><p class="small">Simulated exercise: shuttle-booking brief. ${i===2||i===4||i===11?'People and quotes are fictional.':''}</p><div class="row"><button class="btn pri" data-a="go">Start ▶</button><button class="btn" data-a="map">Back to map</button></div>`,PHASES[s.ph].col)}
function pause(){G.pauseOpen=1;card(`<span class="tag">Paused</span><h3>Take five.</h3><div class="ctl"><kbd>WASD</kbd><span>Move · Shift to run</span><kbd>E</kbd><span>Use / pick up / drop</span><kbd>J</kbd><span>Bolt (×3 combo)</span><kbd>K</kbd><span>Pulse</span><kbd>Space</kbd><span>Dodge</span></div><div class="row"><button class="btn pri" data-a="resume">Resume</button><button class="btn" data-a="retry">Restart step</button><button class="btn" data-a="map">Quest map</button><button class="btn" data-a="exit">Return to workspace</button></div>`)}
function board(fromCard){const L=G.L&&G.L.boss?G.L:null;const done=k=>L?L.st[k].done:!!S.boss;const bg=b=>L?L.bonGot.includes(b):false;const prev=$('#ovl').classList.contains('on')?$('#ovlc').innerHTML:null;
 G.back=prev?()=>{$('#ovlc').innerHTML=prev;G.back=null}:null;
 card(`<span class="tag">Target User Requirements</span><h3>Requirements board</h3><p class="small">Mandatory items must all be validated. Bonus items give rewards only. Simulated brief.</p><div class="scroll"><table class="rtab"><thead><tr><th>Item</th><th>Need</th><th>Acceptance criteria</th><th>Evidence</th><th>Validation</th><th>Status</th></tr></thead><tbody>${REQS.map((r,k)=>`<tr><td><strong>${r.id} ${esc(r.n)}</strong><br><span class="small">${esc(r.t)} · essential</span></td><td>${esc(r.need)}</td><td>${esc(r.ac)}</td><td>${esc(r.ev)}</td><td>${esc(r.val)}</td><td><span class="st ${done(k)?'ok':''}">${done(k)?'Validated':'Pending'}</span></td></tr>`).join('')}${BONUS.map(b=>`<tr><td><strong>${esc(b[0])}</strong><br><span class="small">bonus</span></td><td colspan="4" class="small">Nice to have. Reward: ${esc(b[1])}. Cannot replace an essential.</td><td><span class="st bn">${bg(b[0])?'Collected':'Optional'}</span></td></tr>`).join('')}</tbody></table></div><div class="row"><button class="btn pri" data-a="${prev?'back':'resume'}">${prev?'Back':'Close'}</button></div>`)}
function openStation(s){if(s.lock&&s.lock()){toast(s.lockMsg);sfx(140,.12,'sawtooth');return}
 if(s.kind==='read'){G.dlg=true;card(`<span class="tag">${esc(s.label)}</span><h3>${esc(s.label)}</h3><p>${esc(s.text)}</p><div class="row"><button class="btn pri" data-a="done">Logged ✓</button></div>`);G.dlgCb=()=>{if(!s.done){s.done=true;G.L.c.station++;gain(15,s.x,s.y);sfx(660,.1);sfx(880,.12)}};return}
 G.dlg=true;G.cur=s;const r=s.req!=null?REQS[s.req]:null;
 card(`<span class="tag">${r?esc(r.t)+' · essential':s.fic?'Fictional, for learning':esc(s.label)}</span><h3>${esc(r?r.id+' '+r.n:s.label)}</h3>${r?`<dl class="ctl"><kbd>Need</kbd><span>${esc(r.need)}</span><kbd>Accept when</kbd><span>${esc(r.ac)}</span><kbd>Evidence</kbd><span>${esc(r.ev)}</span><kbd>Validate by</kbd><span>${esc(r.val)}</span></dl>`:''}${s.intro?`<p>${esc(s.intro)}</p>`:''}<p><strong>${esc(s.q)}</strong></p><div class="opts">${s.o.map((o,k)=>`<button class="opt" data-a="opt" data-i="${k}"><kbd>${k+1}</kbd>${esc(o)}</button>`).join('')}</div><div class="fb" id="fb"></div>`)}
function answer(k){const s=G.cur;if(!s||s.done)return;const bs=$$('.opt');if(!bs[k]||bs[k].disabled)return;
 if(k===s.a){bs[k].classList.add('right');s.done=true;bs.forEach(b=>b.disabled=true);$('#fb').innerHTML=`<strong style="color:var(--ok)">Right.</strong> ${esc(s.why)}${s.quote?`<br><em>${esc(s.quote)}</em>`:''}`;$('#fb').insertAdjacentHTML('afterend','<div class="row"><button class="btn pri" data-a="done">Continue ▶</button></div>');setTimeout(()=>$('[data-a=done]')&&$('[data-a=done]').focus(),20);sfx(523,.08);sfx(784,.15);G.dlgCb=()=>{G.L.c.station++;gain(G.L.boss?40:25,s.x,s.y);if(G.L.boss)breakShield(s.req)}}
 else{bs[k].classList.add('wrong');bs[k].disabled=true;$('#fb').innerHTML=`<strong style="color:var(--bad)">Not quite.</strong> ${esc(s.why)} Try another option; nothing is lost.`;sfx(200,.12,'triangle')}}
function gain(x,px,py){S.xp+=x;save();num(px,py-60,'+'+x+' XP',DK?'#5ef0a0':'#1f8a55');setHUD()}
function breakShield(k){const B=G.L.B;B.hp--;B.hurt=.5;shake(14);burst(B.x,B.y-60,'#ff8a3d',40,320);sfx(110,.4,'sawtooth',.08,-60);B.atk=Math.max(1.1,2.6-(7-B.hp)*.2);toast(`${REQS[k].n} validated. ${B.hp} mandatory item${B.hp===1?'':'s'} left.`);ROOM.celebrate();if(B.hp<=0)setTimeout(win,900)}
function stepClear(){const L=G.L;if(L.clear)return;L.clear=true;const s=STEPS[L.i];const first=!S.done.includes(L.i);const wasPh=pDone(s.ph);if(first){S.done.push(L.i);S.xp+=s.xp}save();setHUD();ROOM.celebrate();[523,659,784].forEach((f,k)=>setTimeout(()=>sfx(f,.12),k*100));G.P.state='win';
 const phNow=pDone(s.ph)&&!wasPh;const nxt=coreOf(s.ph).find(i=>!S.done.includes(i));const P=PHASES[s.ph];
 setTimeout(()=>card(phNow?`<span class="tag">Phase complete</span><h3>${P.k} ✓</h3><p>${esc(P.d)}</p><div class="stats"><div><b>+${first?s.xp:0}</b><span>XP this step</span></div><div><b>${BADGE[s.ph]}</b><span>badge</span></div><div><b style="font-size:14px">${esc(UPG[s.ph])}</b><span>upgrade</span></div></div><div class="ev"><b>Where I've done this (résumé)</b>${P.ev.map(esc).join('<br>')}</div><div class="row"><button class="btn pri" data-a="map">Back to map ▶</button></div>`
  :`<span class="tag">${P.k}${s.opt?' · optional':''}</span><h3>${esc(s.n)} ✓</h3><p>${esc(s.why)}</p><div class="stats"><div><b>+${first?s.xp:0}</b><span>XP</span></div><div><b>${coreOf(s.ph).filter(i=>S.done.includes(i)).length}/${coreOf(s.ph).length}</b><span>core steps</span></div><div><b>${S.xp}</b><span>total XP</span></div></div><div class="row">${nxt!=null?`<button class="btn pri" data-a="next" data-i="${nxt}">Next: ${esc(STEPS[nxt].n)} ▶</button>`:''}<button class="btn ${nxt==null?'pri':''}" data-a="map">Quest map</button></div>`,P.col),650)}
function die(){G.P.dead=1;G.P.state='hurt';sfx(200,.5,'triangle',.08,-150);setTimeout(()=>card(`<span class="tag">Out of focus</span><h3>Take a breath.</h3><p>${G.L.gate&&G.L.gate.hp<=0?'Bugs reached production. ':''}Every designer iterates. Try the step again.</p><div class="row"><button class="btn pri" data-a="retry">Retry step</button><button class="btn" data-a="map">Quest map</button></div>`),800)}
function win(){if(!S.boss){S.boss=1;S.xp+=300}S.bon=Math.max(S.bon,G.L.bonGot.length);save();setHUD();G.P.state='win';ROOM.celebrate();[523,659,784,1046].forEach((f,k)=>setTimeout(()=>sfx(f,.18),k*130));
 card(`<img src="${trophyURL()}" alt="" width="96" height="90" style="image-rendering:pixelated;float:right;margin:0 0 8px 12px"><span class="tag">Victory</span><h3>Quest completed.</h3><p style="font:18px 'Pixelify Sans';color:var(--acc)">From understanding people to building products.</p><div class="stats"><div><b>${S.xp}</b><span>total XP</span></div><div><b>${nPh()}/4</b><span>phases</span></div><div><b>${G.L.bonGot.length}/5</b><span>bonuses</span></div></div><p class="small">${esc(SCEN)}</p><div class="realach"><b>Real achievements so far</b><span><em>${CREDITS.total}</em> case studies</span><span><em>${CREDITS.live}</em> shipped / live</span><span><em>${CREDITS.screens}</em> screens</span>${CREDITS.reported.slice(0,3).map(r=>`<span><em>${esc(r[0])}</em> ${esc(r[1])}</span>`).join('')}<small>Outcomes as reported in his case studies.</small></div><div class="row"><button class="btn pri" data-a="work">See all ${CREDITS.total} achievements</button><a class="btn" href="${CV}">Résumé (PDF)</a><a class="btn" href="${LI}">LinkedIn</a><a class="btn" href="mailto:${EMAIL}">Email</a><button class="btn" data-a="exit">Return to workspace</button></div>`,C.lime)}
function trophyURL(){if(trophyURL.u)return trophyURL.u;const c=document.createElement('canvas');c.width=96;c.height=90;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(STN.trophy,0,0,96,90);return trophyURL.u=c.toDataURL()}

/* ---------- HUD ---------- */
const HC={};const put=(id,h)=>{if(HC[id]!==h){HC[id]=h;$(id).innerHTML=h;if(id==='#obj'&&G.open&&getComputedStyle($('#obj')).position==='static')fit()}};
function setHUD(){const st=stat(),P=G.P;$('#xp').textContent=S.xp;
 put('#inv',[0,1,2,3].map(p=>`<span class="${pDone(p)?'got':''}" title="${PHASES[p].k}">${BADGE[p]}</span>`).join('')+`<span class="${S.done.includes(4)?'got':''}" title="Optional: empathy map">EMP</span><span class="${S.done.includes(9)?'got':''}" title="Optional: wireframes">WIR</span><span class="${S.boss?'got':''}" title="Boss">REQ</span>`);
 $('#bBoard').hidden=!(G.scene==='map'&&G.sel===4||G.L&&G.L.boss);
 if(G.scene==='level'&&G.L){const L=G.L;put('#hLvl',L.boss?'Final boss <small>Target User Requirements</small>':`${PHASES[L.ph].k} <small>${esc(STEPS[L.i].n)}</small>`);
  put('#obj',`<b>Objective</b><ul>${L.goals.map(g=>{const v=Math.min(g[1],L.c[g[0]]);return `<li class="${v>=g[1]?'ok':''}">${v>=g[1]?'✓':'·'} ${esc(g[2])} ${v}/${g[1]}</li>`}).join('')}${L.gate?`<li>Ship gate ${Math.max(0,L.gate.hp)}%</li>`:''}${L.boss?`<li>Bonuses ${L.bonGot.length}/5 (optional)</li>`:''}</ul>`)}
 else{put('#hLvl',`Quest map <small>${S.boss?'Quest complete':nPh()+' of 4 phases'}</small>`);const p=G.sel;
  if(p===4)put('#obj',`<b>Boss · Target User Requirements</b><ul><li>${pOpen(4)?'Validate 7 mandatory items. Press E to fight.':'Finish the core steps of all 4 phases to unlock.'}</li></ul><button class="sb" data-step="13" ${pOpen(4)?'':'disabled'}>${S.boss?'✓':'▶'} Fight the boss</button>`);
  else{const P=PHASES[p];put('#obj',`<b>${P.k}</b><ul><li>${esc(P.d)}</li></ul>${STEPS.map((s,i)=>s.ph===p?`<button class="sb ${S.done.includes(i)?'done':''}" data-step="${i}" ${pOpen(p)?'':'disabled'}>${S.done.includes(i)?'✓':s.opt?'◇':'▶'} ${esc(s.n)}${s.opt?' (optional)':''}</button>`:'').join('')}${pOpen(p)?'':'<ul><li>Locked: finish the previous phase.</li></ul>'}`)}}
 if(P){$('#hp').style.width=Math.max(0,P.hp/st.maxHp*100)+'%';$('#en').style.width=Math.max(0,P.en/st.maxEn*100)+'%'}else{$('#hp').style.width='100%';$('#en').style.width='100%'}}
$('#obj').addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(b&&!b.disabled)enterStep(+b.dataset.step)});

/* ---------- map ---------- */
const MN=[[150,370],[370,230],[600,370],[790,220],[880,450]];
function playSel(){const p=G.sel;if(!pOpen(p))return toast('Locked. Finish the earlier phase first.');sfx(660,.08);if(p===4)return enterStep(13);const nx=coreOf(p).find(i=>!S.done.includes(i));enterStep(nx!=null?nx:(optOf(p).find(i=>!S.done.includes(i))??coreOf(p)[0]))}
function mapClick(x,y){for(let k=0;k<MN.length;k++)if(Math.hypot(x-MN[k][0],y-MN[k][1])<44){if(k===G.sel)return playSel();G.sel=k;sfx(440,.05);setHUD();return}}
function updMap(dt){if(hit.has('d')||hit.has('s')){G.sel=Math.min(4,G.sel+1);sfx(440,.05);setHUD()}if(hit.has('a')||hit.has('w')){G.sel=Math.max(0,G.sel-1);sfx(440,.05);setHUD()}
 if(Math.abs(joy.x)>.6&&!G.jl){G.jl=1;G.sel=Math.max(0,Math.min(4,G.sel+(joy.x>0?1:-1)));setHUD()}else if(Math.abs(joy.x)<.3)G.jl=0;if(hit.has('e')||hit.has('j')||hit.has(' '))playSel();
 const tg=MN[G.sel];G.mx=G.mx==null?tg[0]:G.mx;G.my=G.my==null?tg[1]:G.my;const dx=tg[0]-G.mx,dy=tg[1]-G.my,d=Math.hypot(dx,dy);G.mMove=d>2;if(d>2){const v=Math.min(d,300*dt);G.mx+=dx/d*v;G.my+=dy/d*v;G.mface=dx<-1?-1:dx>1?1:G.mface||1}}
/* ---------- level logic ---------- */
function solid(x,y,r){if(x-r<FX0||x+r>FX1||y<FY0+6||y>FY1)return true;for(const p of G.L.props){if(x+r>p[0]&&x-r<p[0]+p[2]&&y>p[1]&&y-8<p[1]+p[3])return true}return false}
function move(o,dx,dy,r=12){if(!solid(o.x+dx,o.y,r))o.x+=dx;if(!solid(o.x,o.y+dy,r))o.y+=dy}
function near(){const P=G.P,L=G.L;let best=null,bd=56;const chk=(o,type)=>{const d=Math.hypot(o.x-P.x,o.y-P.y);if(d<bd){bd=d;best={o,type}}};L.st.forEach(s=>{if(!s.done)chk(s,'st')});if(!P.carry)L.carry.forEach(c=>{if(!c.placed&&!(c.lock&&L.c.collect<8))chk(c,'carry')});L.walkers.forEach(w=>{if(!w.obs)chk(w,'walk')});return best}
const inZone=(x,y)=>G.L.zones.find(z=>x>z.x&&x<z.x+z.w&&y>z.y&&y<z.y+z.h+30);
function updLevel(dt){const L=G.L,P=G.P,st=stat();L.t+=dt;if(P.dead){P.dead+=dt;return}
 let ix=(keys.has('d')?1:0)-(keys.has('a')?1:0)+joy.x,iy=(keys.has('s')?1:0)-(keys.has('w')?1:0)+joy.y;const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m}
 const run=(keys.has('shift')||G.runT)&&P.en>2&&m>.1;const sp=170*st.spd*(run?1.55:1)*(P.dash>0?1.8:1);
 if(m>.1){P.ax=ix;P.ay=iy;if(Math.abs(ix)>.2)P.face=ix>0?1:-1;P.walk+=dt;if(run)P.en-=10*dt}
 if(P.hurt>0){P.hurt-=dt;move(P,P.kx*dt,P.ky*dt)}else move(P,ix*sp*dt,iy*sp*dt);
 if(hit.has(' ')&&P.z===0&&P.en>=st.dodge){P.vz=300;P.dash=.3;P.inv=Math.max(P.inv,.45);P.en-=st.dodge;sfx(330,.08,'square',.04,300)}
 if(P.z>0||P.vz>0){P.vz-=1100*dt;P.z=Math.max(0,P.z+P.vz*dt);if(P.z===0){P.vz=0;burst(P.x,P.y,'#ffffff66',6,60)}}
 P.dash-=dt;P.sp-=dt;P.inv-=dt;P.acd-=dt;P.pcd-=dt;P.comboT-=dt;P.atk-=dt;P.tri-=dt;P.shield-=dt;P.en=Math.min(st.maxEn,P.en+12*dt);if(st.regen)P.hp=Math.min(st.maxHp,P.hp+st.regen*dt);
 if(hit.has('j')&&P.acd<=0){P.acd=.24;P.atk=.14;P.combo=P.comboT>0?P.combo+1:1;P.comboT=.6;const ax=P.ax||P.face,ay=P.ay||0,a0=Math.atan2(ay,ax);const big=P.combo>=3;const n=big?st.spread:P.tri>0?3:1;if(big){P.combo=0;shake(5);sfx(300,.12,'sawtooth',.05,400)}else sfx(700,.05,'square',.03,300);
  for(let k=0;k<n;k++){const a=a0+(k-(n-1)/2)*.22;G.bolts.push({x:P.x+Math.cos(a)*20,y:P.y-42+Math.sin(a)*10,vx:Math.cos(a)*560,vy:Math.sin(a)*560,l:.8})}
  L.en.forEach(e=>{if(Math.hypot(e.x-(P.x+ax*26),e.y-(P.y+ay*20))<38)hurtE(e,st.dmg,ax,ay)})}
 if(hit.has('k')){if(P.pcd<=0&&P.en>=st.pcost){P.pcd=st.pcd;P.sp=.4;P.en-=st.pcost;shake(12);sfx(90,.35,'sawtooth',.08,-40);for(let k=0;k<36;k++){const a=k/36*6.28;G.parts.push({x:P.x,y:P.y-30,vx:Math.cos(a)*380,vy:Math.sin(a)*380,l:.45,c:DK?'#5cc4ff':'#1f78b8',s:5})}
   L.en.forEach(e=>{const d=Math.hypot(e.x-P.x,e.y-P.y);if(d<170)hurtE(e,3,(e.x-P.x)/(d||1),(e.y-P.y)/(d||1),1)});if(L.orbs)L.orbs=L.orbs.filter(o=>Math.hypot(o.x-P.x,o.y-P.y)>170);if(L.fog)L.fog=Math.max(0,L.fog-.15)}else toast(P.pcd>0?'Pulse recharging…':'Not enough energy',1.2)}
 const nb=near();
 if(P.carry){const z=inZone(P.x,P.y-30);$('#prompt').textContent=z?`E · drop in "${z.label}"`:'E · put down';
  if(hit.has('e')){const c=P.carry;if(z&&z.cnt<z.cap&&c.tag===z.tag){c.placed=true;if(z.slot){c.x=z.x+z.w/2;c.y=z.y+z.h/2+18}else{c.x=z.x+40+(z.cnt%3)*((z.w-60)/2);c.y=z.y+60+Math.floor(z.cnt/3)*44}z.cnt++;L.c.sort++;gain(15,P.x,P.y);sfx(660,.08);burst(P.x,P.y-40,'#5ef0a0',12);if(c.why)toast(c.why,3)}
   else if(z){toast(z.cnt>=z.cap?'That slot is full.':`Not there. ${c.why||''}`,3.4);sfx(200,.12,'triangle');c.x=P.x;c.y=P.y+4}else{c.x=P.x;c.y=P.y+4}P.carry=null}}
 else if(nb){const o=nb.o;$('#prompt').textContent=nb.type==='st'?`E · ${o.kind==='read'?'read':o.icon==='pylon'?'validate':'talk'}: ${o.label}`:nb.type==='carry'?`E · pick up "${o.label}"`:`E · observe ${o.name}`;
  if(hit.has('e')){if(nb.type==='st')openStation(o);else if(nb.type==='carry'){P.carry=o;sfx(520,.05)}else{o.obs=true;L.c.observe++;toast(`${o.name} (fictional): ${o.issue}`,4.2);gain(20,o.x,o.y);sfx(600,.08)}}}
 else $('#prompt').textContent=(L.c.collect<8&&L.carry.some(c=>c.lock))?'Collect all 8 sparks to unlock sorting':'';
 if(P.carry){P.carry.x=P.x;P.carry.y=P.y-96}
 L.items.forEach(it=>{if(!it.got&&Math.hypot(it.x-P.x,it.y-(P.y-20))<34){it.got=true;L.c.collect++;burst(it.x,it.y,it.kind==='clue'?'#ff8a3d':it.kind==='token'?'#3db8ff':'#ffd24a',14);sfx(880,.06);sfx(1320,.08);if(it.kind==='clue')toast(it.text+' (illustrative)',4.2);else if(it.kind==='token')toast('Token collected: '+it.text);gain(it.kind==='spark'?5:10,it.x,it.y);if(it.bon)applyBonus(it)}});
 L.nodes.forEach(n=>{const on=Math.hypot(n.x-P.x,n.y-P.y)<30;if(on&&!n.hit&&!n.on){if(n.ord===L.seq){n.hit=true;L.seq++;L.c.seq=L.seq;gain(10,n.x,n.y);sfx(523+L.seq*60,.08)}else{const want=L.nodes.find(q=>q.ord===L.seq);toast(`Not yet: a commuter needs "${want.label}" before "${n.label}". Your progress is kept.`,3.2);sfx(200,.15,'triangle')}}n.on=on});
 L.walkers.forEach(w=>{w.t-=dt;if(w.t<=0){w.tx=rnd(100,860);w.ty=rnd(240,490);w.t=rnd(2,4)}const dx=w.tx-w.x,dy=w.ty-w.y,d=Math.hypot(dx,dy);if(d>4)move(w,dx/d*45*dt,dy/d*45*dt,10)});
 const o=L.obst;if(o&&!L.boss){const need=(L.goals.find(g=>g[0]==='defeat')||[0,0])[1];L.spawnT-=dt;const want=need&&L.c.defeat<need?o.cap:Math.min(1,o.cap);if(L.en.length<want&&L.spawnT<=0){spawnEnemy(L);L.spawnT=L.i===12?1.7:4.5}}
 updEnemies(dt);
 G.bolts.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;if(b.x<FX0||b.x>FX1||b.y<FY0-40||b.y>FY1)b.l=0;for(const e of L.en){if(b.l>0&&Math.hypot(e.x-b.x,e.y-30-b.y)<24){hurtE(e,st.dmg,b.vx/560,b.vy/560);b.l=0}}
  if(L.orbs)for(const q of L.orbs){if(b.l>0&&Math.hypot(q.x-b.x,q.y-b.y)<16){q.dead=1;b.l=0;burst(q.x,q.y,'#ff4d6d',6)}}
  if(L.B&&b.l>0&&Math.hypot(L.B.x-b.x,L.B.y-70-b.y)<70){b.l=0;burst(b.x,b.y,'#7c8cff',5);if(L.t-L.B.warned>3){L.B.warned=L.t;toast('Force won\'t work. Validate the requirements at the pylons (E).',3)}}});
 G.bolts=G.bolts.filter(b=>b.l>0);if(L.boss)updBoss(dt);if(L.gate&&L.gate.hp<=0&&!P.dead)P.hp=0;
 P.state=P.hurt>0?'hurt':P.sp>0?'special':P.z>0?'jump':P.atk>0?'attack':m>.1?(run?'run':'walk'):'idle';
 if(P.hp<=0&&!P.dead){P.hp=0;die()}
 if(!L.boss&&!L.clear&&L.goals.every(g=>L.c[g[0]]>=g[1]))stepClear()}
function hurtE(e,d,kx,ky,big){if(e.hurt>.08)return;e.hp-=d;e.hurt=.25;e.kb={x:kx*(big?420:240),y:ky*(big?420:240)};num(e.x,e.y-46,'-'+d,DK?'#ffe066':'#b8561a');const col=G.L.obst?G.L.obst.col:'#fff';burst(e.x,e.y-20,ec(col),6,120);sfx(240,.05,'square',.04,-100);
 if(e.hp<=0){e.dead=1;G.L.c.defeat++;burst(e.x,e.y-20,ec(col),26,260);shake(3);gain(5,e.x,e.y);sfx(180,.18,'square',.06,-140)}}
function updEnemies(dt){const L=G.L,P=G.P;
 L.en.forEach(e=>{e.t+=dt;e.hurt-=dt;if(e.kb.x||e.kb.y){move(e,e.kb.x*dt,e.kb.y*dt);e.kb.x*=.86;e.kb.y*=.86;if(Math.abs(e.kb.x)+Math.abs(e.kb.y)<10)e.kb={x:0,y:0}}
  let tx=P.x,ty=P.y;if(L.gate){tx=L.gate.x;ty=e.y+Math.sin(e.t)*20}const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy)||1;let vx,vy;
  if(L.gate||d<300){vx=dx/d;vy=dy/d}else{vx=Math.cos(e.t*.7+e.x);vy=Math.sin(e.t*.9+e.y)}
  e.dj-=dt;if(e.dj<=0){e.dj=rnd(1,2.2);e.sx=rnd(-1,1);e.sy=rnd(-1,1)}if(e.dj>.7&&!L.gate){vx+=e.sx*.9;vy+=e.sy*.9}
  if(e.hurt<=0){move(e,vx*e.spd*dt,vy*e.spd*dt);e.vxl=vx}
  if(L.gate&&e.x>L.gate.x-30){e.dead=1;L.gate.hp-=20;shake(8);burst(e.x,e.y,'#ff4d6d',20);toast(`${e.label} reached production! Gate ${Math.max(0,L.gate.hp)}%`);sfx(120,.3,'sawtooth')}
  if(!L.gate&&Math.hypot(e.x-P.x,e.y-P.y)<26&&P.inv<=0&&P.z<10&&P.shield<=0){P.hp-=e.dmg;P.inv=.9;P.hurt=.22;const dd=Math.hypot(P.x-e.x,P.y-e.y)||1;P.kx=(P.x-e.x)/dd*300;P.ky=(P.y-e.y)/dd*300;shake(6);num(P.x,P.y-90,'-'+e.dmg,DK?'#ff6b81':'#c2334d');sfx(130,.15,'sawtooth');if(P.carry){P.carry.x=P.x+20;P.carry.y=P.y;P.carry=null;toast('Bumped! You dropped what you were carrying.')}}});
 L.en=L.en.filter(e=>!e.dead);setHUD()}
function updBoss(dt){const L=G.L,B=L.B,P=G.P;B.ang+=dt*(.6+(7-B.hp)*.12);B.hurt-=dt;if(B.hp<=0)return;
 B.atk-=dt;if(B.atk<=0){B.atk=1.2+B.hp*.25;const n=8+(7-B.hp),o0=Math.random()*6.28,v=140+(7-B.hp)*10;for(let k=0;k<n;k++){const a=o0+k/n*6.28;L.orbs.push({x:B.x,y:B.y-60,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:5})}sfx(220,.1,'triangle',.04,-80)}
 B.sum-=dt;if(B.sum<=0){B.sum=9;for(let k=0;k<2;k++)L.en.push({x:B.x+(k?60:-60),y:B.y+40,hp:2,max:2,label:'EDGE CASE',t:0,dj:0,hurt:0,kb:{x:0,y:0},spd:75,dmg:10});L.obst={col:'#ff7ad9',label:['EDGE CASE'],pat:'glitch'}}
 L.orbs.forEach(o=>{o.x+=o.vx*dt;o.y+=o.vy*dt;o.l-=dt;if(o.x<FX0||o.x>FX1||o.y<FY0-30||o.y>FY1)o.dead=1;if(!o.dead&&Math.hypot(o.x-P.x,o.y-(P.y-30))<20&&P.inv<=0&&P.z<14&&P.shield<=0){o.dead=1;P.hp-=10;P.inv=.7;P.hurt=.18;P.kx=o.vx;P.ky=o.vy;shake(6);num(P.x,P.y-90,'-10',DK?'#ff6b81':'#c2334d');sfx(130,.15,'sawtooth')}});L.orbs=L.orbs.filter(o=>!o.dead&&o.l>0);
 if(Math.hypot(P.x-B.x,P.y-(B.y+10))<70&&P.inv<=0&&P.shield<=0){P.hp-=15;P.inv=1;P.hurt=.3;const d=Math.hypot(P.x-B.x,P.y-B.y)||1;P.kx=(P.x-B.x)/d*420;P.ky=(P.y-B.y)/d*420;shake(10);num(P.x,P.y-90,'-15',DK?'#ff6b81':'#c2334d')}
 L.bonT-=dt;if(L.bonT<=0){L.bonT=8;const left=BONUS.filter(b=>!L.bonGot.includes(b[0])&&!L.items.some(i=>!i.got&&i.text===b[0]));if(left.length&&L.items.filter(i=>!i.got).length<2)L.items.push({x:rnd(180,780),y:rnd(330,470),kind:'bonus',bon:1,text:left[0][0]})}}
function applyBonus(it){const L=G.L,P=G.P,st=stat(),n=it.text;L.bonGot.push(n);if(n==='Animated mascot')P.hp=Math.min(st.maxHp,P.hp+30);if(n==='Custom themes')P.en=st.maxEn;if(n==='Micro-interactions')P.tri=10;if(n==='Dark mode')P.shield=4;if(n==='Haptic feedback')P.pcd=0;
 toast(L.bonGot.length===5&&L.B.hp>0?'All 5 bonuses collected, but bonuses can\'t make up for missing essentials. The boss still stands.':`Bonus: ${n}. Nice to have, not essential.`,3.6)}

/* ---------- level drawing ---------- */
function target(){const L=G.L,P=G.P,cand=[];L.items.forEach(i=>{if(!i.got)cand.push(i)});L.st.forEach(s=>{if(!s.done&&!(s.lock&&s.lock()))cand.push(s)});if(P.carry){const z=L.zones.find(z=>z.tag===P.carry.tag&&z.cnt<z.cap);if(z)cand.push({x:z.x+z.w/2,y:z.y+z.h/2})}else L.carry.forEach(c=>{if(!c.placed&&!(c.lock&&L.c.collect<8))cand.push(c)});L.walkers.forEach(w=>{if(!w.obs)cand.push(w)});const n=L.nodes.find(n=>n.ord===L.seq);if(n)cand.push(n);let b=null,bd=1e9;cand.forEach(o=>{const d=Math.hypot(o.x-P.x,o.y-P.y);if(d<bd){bd=d;b=o}});return b}
function drawNPC(c,x,y,col,hair,t,moving){c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x,y,15,5,0,0,6.3);c.fill();const f=moving?Math.floor(t*6)%2:0;const bob=moving?0:(Math.sin(t*2)>.6?-1:0);dS(c,npc(col,hair,'#e8a070',f),x,y+bob,3)}
function box(c,x,y,w,h,col,top){c.fillStyle=col;c.fillRect(x,y,w,h);c.fillStyle=top;c.fillRect(x,y,w,6);c.fillStyle='#0004';c.fillRect(x,y+h-6,w,6);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(x+1.5,y+1.5,w-3,h-3)}
function prop(c,p,acc,t){const [x,y,w,h,k]=p;c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x+6,y+h-2,w,8);
 if(k==='shelf'){box(c,x,y-30,w,h+30,'#5a3a28','#7a5236');for(let i=0;i<w/12-1;i++){c.fillStyle=['#FF5E3A','#00A3FF','#A64DFF','#CCFF00','#e9c46a'][i%5];c.fillRect(x+8+i*12,y-22,9,h+6);c.fillStyle='#fff3';c.fillRect(x+8+i*12,y-22,2,h+6)}}
 else if(k==='table'||k==='counter'||k==='desk'){box(c,x,y,w,h-10,'#8a5a3a','#b07a4e');c.fillStyle='#5a3a24';c.fillRect(x+6,y+h-10,8,10);c.fillRect(x+w-14,y+h-10,8,10);if(k==='desk'){box(c,x+w/2-22,y-30,44,28,'#1d1b2e','#2e2852');c.fillStyle=acc;c.fillRect(x+w/2-16,y-24,32,16)}if(k==='table'){c.fillStyle='#FAF9F6';c.fillRect(x+w/2-7,y+6,14,9);c.fillStyle='#7a4724';c.fillRect(x+w/2-5,y+7,10,3)}}
 else if(k==='bench'){for(let i=0;i<3;i++)box(c,x,y+i*8,w,8,'#6a5a9a','#8a7ac0');c.fillStyle=INK;c.fillRect(x+4,y+24,4,6);c.fillRect(x+w-8,y+24,4,6)}
 else if(k==='kiosk'){box(c,x-10,y-40,w+20,10,acc,'#fff6');c.fillStyle='#00A3FF33';c.fillRect(x-6,y-30,w+12,h+26);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(x-6,y-30,w+12,h+26);c.fillStyle=INK;c.font='10px Silkscreen, monospace';c.textAlign='center';c.fillText('STOP',x+w/2,y-32)}
 else if(k==='lamp'){c.fillStyle='#3c3f55';c.fillRect(x+w/2-3,y-56,6,h+56);c.fillStyle=INK;c.fillRect(x+w/2-13,y-64,26,10);c.fillStyle='#ffd27a';c.fillRect(x+w/2-10,y-56,20,4);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x+w/2,y-40,4,x+w/2,y+10,90);g.addColorStop(0,'#ffd27a40');g.addColorStop(1,'#ffd27a00');c.fillStyle=g;c.fillRect(x-90,y-60,w+180,170);c.globalCompositeOperation='source-over'}
 else if(k==='board'){box(c,x,y,w,h,'#FAF9F6','#fff');c.fillStyle=INK;c.fillRect(x+w/2-1,y+6,3,h-12);c.fillRect(x+6,y+h/2-1,w-12,3);c.font='11px Silkscreen, monospace';c.textAlign='center';c.fillText('PERSONA',x+w/2,y+h/2-8);c.fillStyle=acc;c.fillRect(x+w/2-10,y+h/2+10,20,20)}
 else if(k==='terminal'){dS(c,STN.terminal,x+w/2,y+h,3)}
 else if(k==='forge'){box(c,x,y,w,h,'#3a1c18','#FF5E3A');c.globalCompositeOperation='lighter';c.fillStyle=`rgba(255,180,60,${.5+.3*Math.sin(t*6)})`;c.fillRect(x+w/2-14,y+12,28,h-24);c.globalCompositeOperation='source-over'}
 else if(k==='wall'){box(c,x,y,w,h,'#1d4a80','#4f86c6');c.strokeStyle='#bfe9ff55';c.lineWidth=1;for(let i=y+16;i<y+h-8;i+=16)c.strokeRect(x+5,i,w-10,8)}}
function label(c,txt,x,y,col,f='12px Silkscreen, monospace'){c.font=f;c.textAlign='center';const tw=c.measureText(txt).width+12;c.fillStyle=T.pan;c.fillRect(x-tw/2,y-12,tw,18);c.strokeStyle=col||T.ink;c.lineWidth=1;c.strokeRect(x-tw/2+.5,y-11.5,tw-1,17);c.fillStyle=col||T.ink;c.fillText(txt,x,y+2)}
function drawStation(c,s,t,acc){const lk=s.lock&&s.lock();const glow=s.done?C.lime:lk?T.dim:acc;
 if(s.npc)drawNPC(c,s.x,s.y,s.npc[0],s.npc[1],t);
 else if(s.icon==='pylon'){const r=REQS[s.req];c.globalCompositeOperation='lighter';c.fillStyle=(s.done?'#CCFF00':r.t==='User need'?'#00A3FF':'#A64DFF')+'30';c.beginPath();c.ellipse(s.x,s.y,30,10,0,0,6.3);c.fill();c.globalCompositeOperation='source-over';dS(c,s.done?STN.pylonOK:r.t==='User need'?STN.pylonU:STN.pylonC,s.x,s.y+Math.sin(t*3+s.x)*2,3)}
 else if(s.icon==='check'){c.fillStyle='#3c3f55';c.fillRect(s.x-26,s.y-54,9,54);c.fillRect(s.x+17,s.y-54,9,54);c.strokeStyle=INK;c.lineWidth=2;c.strokeRect(s.x-26,s.y-54,9,54);c.strokeRect(s.x+17,s.y-54,9,54);c.fillStyle=s.done?C.lime:C.tang;c.fillRect(s.x-26,s.y-60,52,8);c.strokeRect(s.x-26,s.y-60,52,8)}
 else if(s.icon==='terminal'&&!G.L.props.some(p=>p[4]==='terminal'&&Math.abs(p[0]+p[2]/2-s.x)<60))dS(c,STN.terminal,s.x,s.y,3);
 else{c.globalCompositeOperation='lighter';c.fillStyle=glow+'40';c.beginPath();c.moveTo(s.x,s.y-18);c.lineTo(s.x+30,s.y);c.lineTo(s.x,s.y+18);c.lineTo(s.x-30,s.y);c.closePath();c.fill();c.globalCompositeOperation='source-over';c.strokeStyle=glow;c.lineWidth=3;c.stroke();c.fillStyle=glow;c.fillRect(s.x-3,s.y-3-Math.abs(Math.sin(t*3))*6,6,6)}
 label(c,(s.done?'✓ ':lk?'LOCKED · ':'')+s.label,s.x,s.y+22,s.done?C.lime:lk?T.dim:T.ink);if(s.fic){c.fillStyle=C.tang;c.font='10px Silkscreen, monospace';c.fillText('FICTIONAL',s.x,s.y+40)}}
function drawMap(c,t){c.fillStyle=T.bg;c.fillRect(0,0,W,H);for(let k=0;k<90;k++){c.fillStyle=k%9?T.star:'#4a5070';c.fillRect((k*137)%W,(k*89)%H,2,2)}
 c.strokeStyle='#3a3f5c';c.lineWidth=6;c.setLineDash([10,10]);c.lineDashOffset=-t*24;c.beginPath();MN.forEach((p,k)=>k?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.setLineDash([]);
 MN.forEach((p,k)=>{const wd=k===4?150:180,ht=k===4?96:110,x=p[0]-wd/2,y=p[1]-ht/2+18,lock=!pOpen(k),acc=k===4?C.tang:PHASES[k].col;c.save();c.globalAlpha=lock?.45:1;
  c.fillStyle='#000a';c.fillRect(x+8,y+10,wd,ht);c.save();c.beginPath();c.rect(x,y,wd,ht);c.clip();c.translate(x,y);c.scale(2,2);c.fillStyle=c.createPattern(tile(k),'repeat');c.fillRect(0,0,wd/2+1,ht/2+1);c.restore();c.strokeStyle=INK;c.lineWidth=4;c.strokeRect(x,y,wd,ht);c.strokeStyle=acc;c.lineWidth=2;c.strokeRect(x+4,y+4,wd-8,ht-8);
  if(k===0){c.fillStyle='#3c3f55';c.fillRect(x+20,y+20,5,60);c.fillStyle=C.tang;c.fillRect(x+12,y+16,22,12);dS(c,npc('#00A3FF','#3a2010','#e8a070',0),x+wd-40,y+ht-14,2)}
  if(k===1)prop(c,[x+wd/2-36,y+20,72,56,'board'],acc,t);if(k===2){c.strokeStyle='#bfe9ff';c.lineWidth=2;c.strokeRect(x+40,y+18,46,70);c.strokeRect(x+46,y+24,34,10);c.strokeRect(x+100,y+30,40,40)}
  if(k===3){for(let i=0;i<3;i++){box(c,x+24+i*48,y+16,38,78,'#262f37','#39424b');for(let j=0;j<5;j++){c.fillStyle=((j+i+Math.floor(t*3))%3)?C.lime:C.azure;c.fillRect(x+48+i*48,y+26+j*13,4,4)}}}
  if(k===4){for(let i=0;i<4;i++){c.fillStyle='#efe6d6';c.fillRect(x+16+i*32,y+18+(i%2)*8,26,34);c.strokeStyle=C.tang;c.lineWidth=3;c.beginPath();c.moveTo(x+18+i*32,y+22+(i%2)*8);c.lineTo(x+40+i*32,y+50+(i%2)*8);c.stroke()}}
  c.restore();
  const sel=k===G.sel,done=k<4?pDone(k):!!S.boss,bx=p[0],by=y-6;if(sel){c.fillStyle=acc+'55';c.fillRect(bx-34,by-34,68,40)}
  c.fillStyle=lock?T.lock:done?C.lime:acc;c.fillRect(bx-28,by-28,56,28);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(bx-28,by-28,56,28);c.fillStyle=lock?T.dim:INK;c.font='13px Silkscreen, monospace';c.textAlign='center';c.fillText(k===4?'BOSS':done?'✓ '+BADGE[k]:BADGE[k],bx,by-9);
  c.fillStyle=T.ink;c.font='16px "Pixelify Sans", monospace';c.fillText(k===4?'TARGET USER REQUIREMENTS':PHASES[k].k.toUpperCase(),bx,y+ht+22);
  if(k<4){const steps=STEPS.map((s,i)=>[s,i]).filter(a=>a[0].ph===k);steps.forEach(([s,i],j)=>{const sx=bx-(steps.length-1)*9+j*18,sy=y+ht+36;c.fillStyle=S.done.includes(i)?C.lime:T.lock;c.strokeStyle=INK;c.lineWidth=2;if(s.opt){c.beginPath();c.moveTo(sx,sy-6);c.lineTo(sx+6,sy);c.lineTo(sx,sy+6);c.lineTo(sx-6,sy);c.closePath();c.fill();c.stroke()}else{c.fillRect(sx-5,sy-5,10,10);c.strokeRect(sx-5,sy-5,10,10)}})}});
 drawHero(c,G.mx==null?MN[G.sel][0]:G.mx,(G.my==null?MN[G.sel][1]:G.my)+40,{t,face:G.mface||1,state:G.mMove?'walk':'idle',walk:t,scale:.62});
 c.fillStyle=T.dim;c.font='13px "Space Grotesk", sans-serif';c.textAlign='center';c.fillText('◆ optional side mission   ■ core step   ·   A/D or tap to choose, E to play',W/2,H-10);
 if(G.toastT>0)drawToast(c)}
function drawToast(c){c.font='15px "Space Grotesk", sans-serif';c.textAlign='center';const words=G.toast.split(' ');const lines=[];let ln='';for(const w of words){if(c.measureText(ln+w).width>560){lines.push(ln);ln=''}ln+=w+' '}lines.push(ln);const h=lines.length*20+14;c.globalAlpha=Math.min(1,G.toastT*3);c.fillStyle='#FAF9F6';c.fillRect(W/2-300,56,600,h);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(W/2-300,56,600,h);c.fillStyle=C.orchid;c.fillRect(W/2-300,56+h,600,4);c.fillStyle=INK;lines.forEach((l,k)=>c.fillText(l.trim(),W/2,76+k*20));c.globalAlpha=1}
function drawLevel(c,t){const L=G.L,P=G.P,w=L.boss?4:L.ph,acc=WORLD[w].acc;
 wallArt(c,w,t,P.x);
 c.save();c.translate(0,FY0);c.scale(2,2);c.fillStyle=c.createPattern(tile(w),'repeat');c.fillRect(0,0,W/2+1,(H-FY0)/2+1);c.restore();
 if(w===0){c.fillStyle='#FAF9F6aa';for(let x=0;x<W;x+=64)c.fillRect(x+((t*0)|0),FY0+210,32,5)}if(w===3){c.fillStyle='#1d242b';c.fillRect(0,FY0+10,W,14);for(let x=0;x<W;x+=40){c.fillStyle=((x/40+Math.floor(t*6))%6)?'#2a333b':C.lime;c.fillRect(x+4,FY0+15,10,4)}}
 c.fillStyle='#0008';c.fillRect(0,FY0,FX0,H);c.fillRect(FX1,FY0,W-FX1,H);c.fillStyle=INK;c.fillRect(FX0-3,FY0,3,H);c.fillRect(FX1,FY0,3,H);
 c.globalCompositeOperation='lighter';const lg=c.createRadialGradient(480,150,10,480,150,480);lg.addColorStop(0,acc+'26');lg.addColorStop(1,acc+'00');c.fillStyle=lg;c.fillRect(0,FY0,W,H);c.globalCompositeOperation='source-over';
 L.zones.forEach(z=>{c.fillStyle=acc+'22';c.fillRect(z.x,z.y,z.w,z.h);c.strokeStyle=acc;c.setLineDash([8,6]);c.lineWidth=3;c.strokeRect(z.x,z.y,z.w,z.h);c.setLineDash([]);c.fillStyle=acc;c.fillRect(z.x,z.y,Math.min(z.w,c.measureText(z.label).width+40),22);c.fillStyle=INK;c.font='13px Silkscreen, monospace';c.textAlign='left';c.fillText(z.label.toUpperCase(),z.x+8,z.y+16)});
 if(L.i===9){c.fillStyle='#0b2a4a';c.fillRect(380,92,200,382);c.strokeStyle='#bfe9ff';c.lineWidth=4;c.strokeRect(380,92,200,382);c.fillStyle='#bfe9ff';c.fillRect(456,98,48,6);label(c,'PHONE WIREFRAME',480,494)}
 L.nodes.forEach(n=>{c.globalCompositeOperation='lighter';c.fillStyle=(n.hit?C.lime:acc)+'40';c.beginPath();c.arc(n.x,n.y,30,0,6.3);c.fill();c.globalCompositeOperation='source-over';c.strokeStyle=n.hit?C.lime:acc;c.lineWidth=4;c.beginPath();c.arc(n.x,n.y,22,0,6.3);c.stroke();c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(n.x,n.y,26,0,6.3);c.stroke();label(c,n.label.toUpperCase(),n.x,n.y-38,n.hit?C.lime:T.ink)});
 if(L.gate){const g=L.gate;box(c,g.x-24,g.y-124,48,248,'#1d242b','#39424b');c.fillStyle=g.hp>40?C.lime:C.tang;c.fillRect(g.x-14,g.y-112+224*(1-Math.max(0,g.hp)/100),28,224*Math.max(0,g.hp)/100);label(c,'SHIP',g.x,g.y-134,C.lime)}
 const D=[];L.props.forEach(p=>D.push([p[1]+p[3],()=>prop(c,p,acc,t)]));L.st.forEach(s=>D.push([s.y,()=>drawStation(c,s,t,acc)]));
 L.items.forEach(it=>{if(it.got)return;D.push([it.y,()=>{const b=Math.sin(t*4+it.x)*4;c.globalCompositeOperation='lighter';c.fillStyle=(it.kind==='clue'?'#9fe3ff':it.kind==='token'?C.azure:it.kind==='bonus'?'#ffd24a':C.lime)+'40';c.beginPath();c.arc(it.x,it.y-12+b,22,0,6.3);c.fill();c.globalCompositeOperation='source-over';dS(c,ITEMS[it.kind],it.x,it.y+b,3);if(it.kind==='token'||it.bon)label(c,it.text.toUpperCase()+(it.bon?' · BONUS':''),it.x,it.y+20,it.bon?'#ffd24a':T.ink)}])});
 L.carry.forEach(n=>D.push([n===P.carry?P.y+1:n.y,()=>{const lk=n.lock&&L.c.collect<8;c.globalAlpha=lk?.4:1;if(n!==P.carry){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(n.x-30,n.y-2,64,6)}c.fillStyle=n.col;c.fillRect(n.x-36,n.y-48,72,46);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(n.x-36,n.y-48,72,46);c.fillStyle='#0002';c.fillRect(n.x-34,n.y-10,68,6);c.fillStyle=INK;c.font='11px "Space Grotesk", sans-serif';c.textAlign='center';const ws=n.label.split(' ');const ls=['','',''];let li=0;ws.forEach(x=>{if((ls[li]+x).length>12&&li<2)li++;ls[li]+=x+' '});ls.forEach((l,k)=>l&&c.fillText(l.trim().slice(0,15),n.x,n.y-34+k*12));c.globalAlpha=1}]));
 L.walkers.forEach(wk=>D.push([wk.y,()=>{drawNPC(c,wk.x,wk.y,wk.col,'#2a1a40',t,Math.hypot(wk.tx-wk.x,wk.ty-wk.y)>4);label(c,wk.obs?'✓ '+wk.name:wk.name+' · FICTIONAL',wk.x,wk.y-62,wk.obs?C.lime:C.tang,'11px Silkscreen, monospace')}]));
 L.en.forEach(e=>D.push([e.y,()=>{const o=L.obst;c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(e.x,e.y,16,5,0,0,6.3);c.fill();const bob=Math.sin(e.t*5)*3;if(e.hurt>0)c.filter='brightness(3)';dS(c,enemy(o.pat,o.col,Math.floor(e.t*4)),e.x,e.y-2+bob,3,e.vxl<0);c.filter='none';if(e.max>1){c.fillStyle=INK;c.fillRect(e.x-17,e.y-50+bob,34,6);c.fillStyle=C.tang;c.fillRect(e.x-16,e.y-49+bob,32*e.hp/e.max,4)}c.font='10px Silkscreen, monospace';c.textAlign='center';c.fillStyle=T.ink;c.fillText(e.label,e.x,e.y-56+bob)}]));
 if(L.B)D.push([L.B.y+20,()=>drawBoss(c,L.B,t)]);
 D.push([P.y,()=>{const fl=P.hurt>0;drawHero(c,P.x,P.y,{t,face:P.face,state:P.state,walk:P.walk,z:P.z,flash:fl&&Math.floor(t*20)%2===0,alpha:P.dead?Math.max(0,1-P.dead):(P.inv>0&&!fl&&Math.floor(t*20)%2?.5:1),rot:P.dead?Math.min(1.5,P.dead*3)*P.face:0});if(P.shield>0){c.strokeStyle=C.azure;c.lineWidth=3;c.beginPath();c.arc(P.x,P.y-40-P.z,46,0,6.3);c.stroke()}}]);
 D.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
 if(L.orbs)L.orbs.forEach(o=>{c.fillStyle='#efe6d6';c.fillRect(o.x-7,o.y-8,14,16);c.strokeStyle=C.tang;c.lineWidth=2;c.strokeRect(o.x-7,o.y-8,14,16);c.beginPath();c.moveTo(o.x-4,o.y-4);c.lineTo(o.x+4,o.y+4);c.stroke()});
 G.bolts.forEach(b=>{c.fillStyle=C.lime;c.fillRect(b.x-5,b.y-5,10,10);c.fillStyle='#CCFF0066';c.fillRect(b.x-b.vx*.02-4,b.y-b.vy*.02-4,8,8)});
 if(L.fog){const f=Math.max(0,L.fog-L.c.defeat*.2);if(f>0){c.fillStyle=`rgba(190,190,230,${f*.32})`;for(let k=0;k<7;k++){const fx=(k*170+t*20)%(W+200)-100;c.beginPath();c.ellipse(fx,200+k*44,160,40,0,0,6.3);c.fill()}}}
 if(stat().compass&&!L.clear){const tg=target();if(tg){const a=Math.atan2(tg.y-P.y,tg.x-P.x);c.fillStyle=C.lime;c.save();c.translate(P.x+Math.cos(a)*54,P.y-30+Math.sin(a)*42);c.rotate(a);c.beginPath();c.moveTo(11,0);c.lineTo(-7,-7);c.lineTo(-7,7);c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=2;c.stroke();c.restore()}}
 G.parts.forEach(p=>{c.globalAlpha=Math.max(0,Math.min(1,p.l*2));c.fillStyle=p.c;c.fillRect(p.x,p.y,p.s,p.s)});c.globalAlpha=1;
 G.nums.forEach(n=>{c.globalAlpha=Math.max(0,n.l);c.font='15px Silkscreen, monospace';c.textAlign='center';c.fillStyle=INK;c.fillText(n.s,n.x+2,n.y+2);c.fillStyle=n.c;c.fillText(n.s,n.x,n.y)});c.globalAlpha=1;
 if(!RM)for(let k=0;k<22;k++){c.fillStyle=acc+'55';c.fillRect((k*97+t*(8+k%5))%W,FY0+((k*53+t*6)%(H-FY0)),2,2)}
 const vg=c.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,H*.95);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#000b');c.fillStyle=vg;c.fillRect(0,0,W,H);
 if(L.B&&L.B.hp>0){c.fillStyle=T.pan;c.fillRect(W/2-230,8,460,34);c.strokeStyle=C.tang;c.lineWidth=2;c.strokeRect(W/2-230,8,460,34);c.fillStyle='#3a1020';c.fillRect(W/2-218,28,436,8);c.fillStyle=C.tang;c.fillRect(W/2-218,28,436*L.B.hp/7,8);c.font='12px Silkscreen, monospace';c.textAlign='center';c.fillStyle=T.ink;c.fillText(`TARGET USER REQUIREMENTS · ${L.B.hp}/7 MANDATORY LEFT`,W/2,22)}
 if(G.toastT>0)drawToast(c)}
function glyph(c,kind,x,y,col){c.fillStyle=col;const R=(a,b,w,h)=>c.fillRect(x+a*2,y+b*2,w*2,h*2);if(kind==='user'){R(2,0,3,3);R(1,4,5,3)}else if(kind==='biz'){R(1,1,5,1);R(0,2,7,4);R(3,3,1,1)}else if(kind==='tech'){R(2,0,3,7);R(0,2,7,3);c.fillStyle=INK;R(3,3,1,1)}else{R(0,3,2,2);R(2,5,2,1);R(4,1,2,4);R(6,0,1,2)}}
function drawBoss(c,B,t){const dead=B.hp<=0;c.save();if(B.hurt>0)c.translate(rnd(-5,5),rnd(-5,5));const x=B.x,y=B.y,fl=Math.sin(t*2)*4;c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(x,y+20,96,18,0,0,6.3);c.fill();c.globalAlpha=dead?.3:1;
 [[-70,-120,-.12],[40,-130,.1],[-50,-60,.08],[30,-70,-.1]].forEach(([dx,dy,r],i)=>{c.save();c.translate(x+dx,y+dy+fl*(i%2?1:-1));c.rotate(r+Math.sin(t+i)*.04);c.fillStyle=i%2?'#efe6d6':'#e6dcc8';c.fillRect(-28,-36,56,72);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(-28,-36,56,72);c.fillStyle='#b9ad98';for(let k=0;k<6;k++)c.fillRect(-20,-26+k*10,36-(k%3)*8,3);c.strokeStyle=C.tang;c.lineWidth=3;c.beginPath();c.moveTo(-22,-30);for(let k=0;k<5;k++)c.lineTo(-22+k*10,(k%2?-20:-30));c.stroke();c.restore()});
 c.strokeStyle=C.azure;c.lineWidth=3;[[-120,-150],[96,-40],[-110,-20]].forEach(([dx,dy],i)=>{const bx=x+dx,by=y+dy+Math.sin(t*1.5+i)*8;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+40,by);c.moveTo(bx+40,by+6);c.lineTo(bx+40,by+30);c.lineTo(bx+10,by+30);c.moveTo(bx,by+22);c.lineTo(bx,by+8);c.stroke()});
 c.save();c.translate(x+70,y-150+fl);c.rotate(.14);c.fillStyle='#ffd24a';c.fillRect(-24,-18,48,36);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(-24,-18,48,36);c.fillStyle=INK;c.font='9px Silkscreen, monospace';c.textAlign='center';c.fillText('AS A USER',0,-4);c.fillText('I WANT…',0,8);c.restore();
 c.fillStyle='#1a0e22';c.fillRect(x-60,y-170+fl,120,180);c.strokeStyle=INK;c.lineWidth=4;c.strokeRect(x-60,y-170+fl,120,180);c.fillStyle='#2b1640';c.fillRect(x-52,y-162+fl,104,164);
 c.fillStyle='#efe6d6';c.fillRect(x-42,y-104+fl,84,100);c.strokeStyle=INK;c.lineWidth=2;c.strokeRect(x-42,y-104+fl,84,100);
 REQS.forEach((r,k)=>{const yy=y-96+k*13+fl,ok=G.L.st[k].done;c.fillStyle=ok?C.lime:'#d6cbb6';c.fillRect(x-36,yy,9,9);c.strokeStyle=INK;c.lineWidth=1;c.strokeRect(x-36,yy,9,9);if(!ok){c.strokeStyle=C.tang;c.beginPath();c.moveTo(x-36,yy);c.lineTo(x-27,yy+9);c.stroke()}c.fillStyle=r.t==='User need'?C.azure:C.orchid;c.fillRect(x-22,yy+3,54-(k%3)*10,3)});
 c.fillStyle=C.tang;c.fillRect(x-34,y-150+fl,68,30);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(x-34,y-150+fl,68,30);const ex=Math.max(-18,Math.min(18,(G.P.x-x)/20));c.fillStyle='#FAF9F6';c.fillRect(x-14+ex,y-145+fl,28,20);c.fillStyle=INK;c.fillRect(x-6+ex,y-141+fl,12,12);
 c.fillStyle='#1a0e22';c.fillRect(x-96,y-96+fl+Math.sin(t*3)*6,28,64);c.fillRect(x+68,y-96+fl-Math.sin(t*3)*6,28,64);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(x-96,y-96+fl+Math.sin(t*3)*6,28,64);c.strokeRect(x+68,y-96+fl-Math.sin(t*3)*6,28,64);c.fillStyle='#efe6d6';c.fillRect(x-92,y-88+fl+Math.sin(t*3)*6,20,30);c.fillRect(x+72,y-88+fl-Math.sin(t*3)*6,20,30);
 if(!dead)REQS.forEach((r,k)=>{if(G.L.st[k].done)return;const a=B.ang+k/7*6.28,sx=x+Math.cos(a)*140,sy=y-80+Math.sin(a)*66,user=r.t==='User need',col=user?C.azure:C.orchid;c.fillStyle=col;c.beginPath();if(user){for(let i=0;i<6;i++){const q=i/6*6.28;c.lineTo(sx+Math.cos(q)*16,sy+Math.sin(q)*16)}}else c.rect(sx-14,sy-14,28,28);c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=3;c.stroke();glyph(c,user?'user':r.id==='C1'?'biz':r.id==='C2'?'tech':'qa',sx-7,sy-7,'#FAF9F6');c.font='10px Silkscreen, monospace';c.textAlign='center';c.fillStyle=T.ink;c.fillText(r.id,sx,sy+28)});c.restore()}

/* ---------- loop ---------- */
let last=0;
function loop(ts){if(!G.open){G.loop=0;return}const dt=Math.min(1/30,(ts-last)/1000||0);last=ts;G.t+=dt;TH();
 if(!G.paused){if(G.scene==='map')updMap(dt);else if(G.L)updLevel(dt)}
 if(hit.has('esc')&&G.scene==='level'&&!G.dlg){if(G.pauseOpen)closeCard();else if(!G.paused)pause()}
 if(G.dlg&&$('#ovl').classList.contains('on'))['1','2','3','4'].forEach((n,k)=>{if(hit.has(n))answer(k)});
 hit.clear();
 G.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.vx*=.97;p.l-=dt});G.parts=G.parts.filter(p=>p.l>0);G.nums.forEach(n=>{n.y-=40*dt;n.l-=dt*.9});G.nums=G.nums.filter(n=>n.l>0);G.toastT-=dt;G.shake=Math.max(0,G.shake-dt*40);
 ctx.setTransform(SC*DPR,0,0,SC*DPR,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';if(G.shake>0)ctx.translate(rnd(-G.shake,G.shake)*.5,rnd(-G.shake,G.shake)*.5);
 if(G.scene==='map')drawMap(ctx,G.t);else if(G.L)drawLevel(ctx,G.t);
 if(G.scene==='level'&&G.P)$('#cdk').textContent=G.P.pcd>0?G.P.pcd.toFixed(1)+'s':'READY';
 requestAnimationFrame(loop)}
addEventListener('resize',()=>{if(G.open){const want=innerWidth<620?'#mgame':'#gameHome';if(!$(want).contains($('#game'))){mountGame();if(innerWidth>=620){$('#stage').classList.add('playing');$('#mon').classList.add('playing')}}fit()}});
