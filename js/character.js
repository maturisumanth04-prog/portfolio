/* character.js: Sumanth's movement + behaviour system.
   World space = the 480x270 room buffer (same pixels paint.js draws in). Screen space = % of the stage.
   One requestAnimationFrame loop owns position, animation frame and state transitions.
   Sprite frames (assets/sumanth-strip.png): 0-3 walk (side), 4 idle, 5 reach, 6 power pose, 7 recoil. Front art = facing the visitor. */
const WX=480,WY=270;
/* ---------- navigation (hand-authored to match paint.js) ---------- */
// walkable floor rectangles [x0,y0,x1,y1]: front walkway, aisle between plant and desk, corridor behind the desk to the chair, off-screen entry
const WALK=[[8,254,474,268],[76,224,98,258],[96,210,152,230],[-44,254,8,268]];
const A={ROOM_ENTRY:[-30,262],LEFT_WALKWAY:[58,262],AISLE_FOOT:[87,259],DESK_EXIT:[87,230],BEHIND_DESK:[104,220],DESK_SEAT:[120,217],CABINET_APPROACH:[38,262],PLANT_APPROACH:[90,262],WINDOW_VIEW:[240,262],DANCE_FLOOR:[300,262],RIGHT_WALKWAY:[380,262],RECORD_PLAYER_APPROACH:[408,262],BOOKSHELF_APPROACH:[432,262],FOOD_APPROACH:[454,262]};
const EDGES=[['ROOM_ENTRY','LEFT_WALKWAY'],['LEFT_WALKWAY','CABINET_APPROACH'],['LEFT_WALKWAY','AISLE_FOOT'],['LEFT_WALKWAY','PLANT_APPROACH'],['AISLE_FOOT','PLANT_APPROACH'],['AISLE_FOOT','DESK_EXIT'],['DESK_EXIT','BEHIND_DESK'],['BEHIND_DESK','DESK_SEAT'],['PLANT_APPROACH','WINDOW_VIEW'],['AISLE_FOOT','WINDOW_VIEW'],['WINDOW_VIEW','DANCE_FLOOR'],['DANCE_FLOOR','RIGHT_WALKWAY'],['RIGHT_WALKWAY','RECORD_PLAYER_APPROACH'],['RECORD_PLAYER_APPROACH','BOOKSHELF_APPROACH'],['BOOKSHELF_APPROACH','FOOD_APPROACH']];
const inWalk=(x,y)=>WALK.some(r=>x>=r[0]-.5&&x<=r[2]+.5&&y>=r[1]-.5&&y<=r[3]+.5);
function clear(a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/2));for(let i=0;i<=n;i++){const t=i/n;if(!inWalk(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false}return true}
function plan(from,to){if(clear(from,to))return[to];const names=Object.keys(A),dist={},prev={},Q=new Set(names.concat(['$s']));const pt=k=>k==='$s'?from:A[k];const nb=k=>{if(k==='$s')return names.filter(n=>clear(from,A[n]));return EDGES.filter(e=>e.includes(k)).map(e=>e[0]===k?e[1]:e[0])};
 Q.forEach(k=>dist[k]=Infinity);dist.$s=0;while(Q.size){let u=null;Q.forEach(k=>{if(u===null||dist[k]<dist[u])u=k});if(dist[u]===Infinity)break;Q.delete(u);for(const v of nb(u)){if(!Q.has(v))continue;const p=pt(u),q=pt(v),alt=dist[u]+Math.hypot(q[0]-p[0],q[1]-p[1]);if(alt<dist[v]){dist[v]=alt;prev[v]=u}}}
 let best=null,bd=Infinity;names.forEach(n=>{if(dist[n]<Infinity&&clear(A[n],to)){const t=dist[n]+Math.hypot(to[0]-A[n][0],to[1]-A[n][1]);if(t<bd){bd=t;best=n}}});if(!best)return null;const out=[to];let k=best;while(k&&k!=='$s'){out.unshift(A[k].slice());k=prev[k]}return out}
/* ---------- character model ---------- */
const CH={el:$('#char'),spr:$('#char .spr'),bob:$('#char .bob'),x:A.ROOM_ENTRY[0],y:A.ROOM_ENTRY[1],face:1,v:0,path:[],stride:0,lastFrame:-1,state:'OFF',seated:false,task:null,taskId:null,t:0,ambientAt:22,lastInput:performance.now(),musicMode:null,talking:false,frameOverride:null,pointerAt:0,pointerOnDesk:false,lookX:0,lookY:0};
$('#char .spr').style.backgroundImage=`url(${ASSET.big})`;
{const P=(sel,f)=>f($(sel).getContext('2d'));P('#char .prop.mug',c=>{c.fillStyle='#FAF9F6';c.fillRect(1,1,5,6);c.fillRect(6,2,2,3);c.fillStyle='#5a3320';c.fillRect(2,2,3,1)});P('#char .prop.snack',c=>{c.fillStyle='#FF5E3A';c.fillRect(1,2,6,4);c.fillStyle='#e9c46a';c.fillRect(2,1,3,2)});P('#char .prop.book',c=>{c.fillStyle='#A64DFF';c.fillRect(0,1,10,6);c.fillStyle='#FAF9F6';c.fillRect(1,2,3,4);c.fillRect(6,2,3,4);c.fillStyle='#141824';c.fillRect(5,1,1,6)});P('#char .prop.can',c=>{c.fillStyle='#00A3FF';c.fillRect(1,2,6,5);c.fillRect(7,3,3,1);c.fillStyle='#141824';c.fillRect(2,1,4,1)})}
const IMG_OK={big:true};{const i=new Image();i.onerror=()=>{IMG_OK.big=false;CH.el.classList.add('turned')};i.src=ASSET.big}
function frame(i){if(!IMG_OK.big)return;if(i!==CH.lastFrame){CH.lastFrame=i;CH.spr.style.backgroundPosition=`${i*100/7}% 0`}}
const behind=()=>CH.y<252&&CH.x>75;
function place(){const s=.9+Math.max(0,Math.min(1,(CH.y-217)/51))*.15,h=36*s,stage=$('#stage'),ar=(stage.clientHeight||270)/(stage.clientWidth||480),w=h*(280/246)*ar,st=CH.el.style;st.left=(CH.x/4.8-w/2)+'%';st.top=(CH.y/2.7-h)+'%';st.width=w+'%';st.height=h+'%';const b=behind();CH.el.classList.toggle('behind',b);CH.el.classList.toggle('left',CH.face<0);const hw=h*2.7;st.clipPath=b&&CH.x>=100?`inset(0 -40% ${Math.max(0,(CH.y-183)/hw*100).toFixed(1)}% -40%)`:''}
function setFront(on){CH.el.classList.toggle('turned',on||!IMG_OK.big)}
const CLS=['drink','eat','read','water','bend','lookup','hph','music','hop'];
function clean(){CLS.forEach(c=>CH.el.classList.remove(c));setFront(false);CH.bob.style.transform='';CH.frameOverride=null}
function say(t,ms=2400){const s=$('#say');s.textContent=t;s.style.left=Math.min(72,Math.max(2,CH.x/4.8-3))+'%';s.style.top=Math.max(6,CH.y/2.7-(CH.seated?42:46))+'%';s.classList.add('on');clearTimeout(say.tm);say.tm=setTimeout(()=>s.classList.remove('on'),ms)}
function fx(cls,x,y,n,spread){if(RM)return;for(let i=0;i<n;i++){const p=document.createElement('i');p.className=cls;p.style.left=(x+(Math.random()-.5)*spread)+'%';p.style.top=y+'%';p.style.setProperty('--sx',((Math.random()-.5)*160)+'%');p.style.animationDelay=(i*60)+'ms';$('#stage').appendChild(p);setTimeout(()=>p.remove(),900+i*60)}}
const panelOpen=()=>$('#pop').classList.contains('on');
/* ---------- task sequencer: one task at a time, steps advanced by the main loop ---------- */
// step kinds: {go:[x,y]|anchorName,state}, {face:±1}, {anim:STATE,dur,frame,cls,front,onStart,onEnd}, {call:fn}, {wait:fn,state,frame}, {sit:1}, {stand:1}
function run(id,steps){if(CH.taskId===id&&id!=='floor'&&CH.task)return;endTask(true);CH.taskId=id;CH.task={steps,i:0,t0:CH.t,started:false};}
function endTask(interrupt){const T=CH.task;if(T){const s=T.steps[T.i];if(interrupt&&s&&s.onEnd)s.onEnd(true);if(interrupt&&T.cleanup)T.cleanup()}CH.task=null;CH.taskId=null;CH.path=[];CH.v=0;clean();$('#marker').classList.remove('on')}
function standSteps(){return CH.seated?[{stand:1}]:[]}
function toDesk(state='RETURNING_TO_DESK'){return[{go:'DESK_SEAT',state},{face:1},{sit:1}]}
function stepStart(s){const T=CH.task;T.t0=CH.t;T.started=true;
 if(s.go){const tg=typeof s.go==='string'?A[s.go]:s.go;const p=plan([CH.x,CH.y],tg);if(!p){CH.path=[];s.failed=true;say('Let me take another route.',1500);return}CH.path=p;CH.state=s.state||'WALKING';CH.goT=CH.t;if(RM){CH.x=tg[0];CH.y=tg[1];CH.path=[]}}
 else if(s.face!=null){if(Math.sign(s.face)!==CH.face){CH.state='TURNING';CH.el.classList.add('squash')}}
 else if(s.sit){CH.state='SITTING';$('#chairc').classList.remove('out')}
 else if(s.stand){CH.state='STANDING';CH.seated=false;$('#chairc').classList.add('out')}
 else if(s.anim){CH.state=s.anim;if(s.cls)s.cls.split(' ').forEach(c=>CH.el.classList.add(c));if(s.front)setFront(true);if(s.onStart)s.onStart()}
 else if(s.wait){CH.state=s.state||'INTERACTING'}
 else if(s.call){s.call()}}
function stepDone(s){const T=CH.task,el=CH.t-T.t0;
 if(s.go){if(s.failed)return true;if(CH.path.length)return false;return CH.v<1||RM}
 if(s.face!=null){if(el>=(RM?0:.12)){CH.face=Math.sign(s.face);CH.el.classList.remove('squash');place();return true}return false}
 if(s.sit){if(el>=(RM?0:.45)){CH.seated=true;return true}return false}
 if(s.stand)return el>=(RM?0:.35);
 if(s.anim){if(el>=s.dur){if(s.cls)s.cls.split(' ').forEach(c=>CH.el.classList.remove(c));if(s.front)setFront(false);if(s.onEnd)s.onEnd(false);return true}return false}
 if(s.wait)return s.wait();
 return true}
function tickTask(){const T=CH.task;if(!T)return false;let guard=0;while(T===CH.task&&guard++<8){const s=T.steps[T.i];if(!s){CH.task=null;CH.taskId=null;return false}if(!T.started)stepStart(s);if(stepDone(s)){T.i++;T.started=false}else break}return !!CH.task}
/* ---------- objects: one entry point ---------- */
// each object: where to stand, which way to face, what to do there, whether to return afterwards
function objSteps(id,o){const open=o.open||(()=>{});
 const atDesk=a=>CH.seated?a:[...standSteps(),...toDesk(),...a];
 switch(id){
 case 'cabinet':{const df=()=>$(`.drawerface[data-f="${CAB.o.drawer||0}"]`);CAB.o=o;CAB.at=false;return{steps:[...standSteps(),{go:'CABINET_APPROACH',state:'WALKING_TO_OBJECT'},{face:-1},{anim:'INTERACTING',dur:.45,frame:5,onEnd:()=>{const d=df();d&&d.classList.add('open')}},{call:()=>{CAB.at=true;say(['My case files. Have a look.','Everything I have shipped is in here.'][Math.random()*2|0],1800);CAB.o.open&&CAB.o.open()}},{wait:()=>!panelOpen()&&CH.t-CH.task.t0>.3,state:'INTERACTING',frame:4},{call:()=>{CAB.at=false;$$('.drawerface').forEach(d=>d.classList.remove('open'))}},...toDesk()],cleanup:()=>{CAB.at=false;$$('.drawerface').forEach(d=>d.classList.remove('open'))}}}
 case 'trophy':return{steps:[...standSteps(),{go:'CABINET_APPROACH',state:'WALKING_TO_OBJECT'},{face:-1},{anim:'LOOKING',dur:.6,frame:4,cls:'lookup',onStart:()=>say('My achievements so far.',1800)},{anim:'INTERACTING',dur:.5,frame:6,onEnd:open},{wait:()=>!panelOpen()&&CH.t-CH.task.t0>.3,state:'INTERACTING',frame:4},...toDesk()]};
 case 'shelf':return{steps:[...standSteps(),{go:'BOOKSHELF_APPROACH',state:'WALKING_TO_OBJECT'},{face:1},{anim:'LOOKING',dur:.5,frame:4,cls:'lookup'},{anim:'INTERACTING',dur:.5,frame:5,cls:'lookup'},{anim:'READING',dur:.6,front:true,cls:'read',onStart:()=>say('My toolkit.',1400),onEnd:open},{wait:()=>!panelOpen()&&CH.t-CH.task.t0>.3,state:'READING',frame:4},...toDesk()]};
 case 'plant':return{steps:[...standSteps(),{go:'PLANT_APPROACH',state:'WALKING_TO_OBJECT'},{face:-1},waterStep(),{call:()=>{say('Grow, little buddy.',1800);open()}},{wait:()=>!panelOpen()&&CH.t-CH.task.t0>.3,state:'INTERACTING',frame:4},...toDesk()]};
 case 'food':return{steps:[...standSteps(),{go:'FOOD_APPROACH',state:'WALKING_TO_OBJECT'},{face:1},{anim:'INTERACTING',dur:.45,frame:5},eatStep(),{call:open},{wait:()=>!panelOpen()&&CH.t-CH.task.t0>.3,state:'INTERACTING',frame:4},...toDesk()]};
 case 'record':return{steps:[...standSteps(),{go:'RECORD_PLAYER_APPROACH',state:'WALKING_TO_OBJECT'},{face:1},{anim:'INTERACTING',dur:.45,frame:5},{call:open},{anim:'LISTENING',dur:1,front:true,cls:'hph music'},{wait:()=>!panelOpen()||CH.musicMode==='dance',state:'LISTENING',frame:4},{call:()=>{if(!AUD.paused&&CH.musicMode==='dance')startDance(true)}},...(AUD.paused?toDesk():[])]};
 case 'window':return{steps:[...standSteps(),{go:'WINDOW_VIEW',state:'WALKING_TO_OBJECT'},{face:1},{anim:'LOOKING',dur:.9,frame:4,cls:'lookup',onEnd:()=>{CH.face=-1;place()}},{anim:'LOOKING',dur:.9,frame:4,cls:'lookup',onStart:()=>say(SKYLINE[curTod]||'Nice view.',2200),onEnd:()=>{CH.face=1;place()}},{call:open},{wait:()=>!panelOpen()&&CH.t-CH.task.t0>.3,state:'INTERACTING',frame:4},...toDesk()]};
 case 'coffee':return{steps:atDesk([{anim:'INTERACTING',dur:.35,frame:5},drinkStep(),{call:open}])};
 case 'notebook':return{steps:atDesk([{anim:'READING',dur:.9,front:true,cls:'read'},{call:open}])};
 case 'monitor':return{steps:atDesk([{anim:'TYPING',dur:2.2,typing:true}])};
 }return{steps:[]}}
const CAB={o:{},at:false};
const SKYLINE={sunrise:'Morning light already.',day:'Bright day out there.',golden:'Golden hour. Best light.',evening:'Sunset over the city.',night:'City lights are on.'};
function waterStep(){return{anim:'WATERING',dur:1.6,frame:4,cls:'bend water',onStart:()=>{$('#plantc').classList.remove('wiggle');void $('#plantc').offsetWidth;$('#plantc').classList.add('wiggle');fx('drop',13.8,58,7,3)}}}
function eatStep(){return{anim:'EATING',dur:1.6,front:true,cls:'eat',onStart:()=>{setTimeout(()=>fx('crumb',CH.x/4.8+1,CH.y/2.7-26,6,2),400);say('Snack break!',1500)}}}
function drinkStep(){return{anim:'DRINKING',dur:1.3,front:true,cls:'drink',onStart:()=>say('Ahh, coffee.',1400)}}
function interactWithObject(id,o={}){CH.lastInput=performance.now();if(innerWidth<620||CH.state==='OFF'||G.open){o.open&&o.open();return}
 if(CH.intro)finishIntro();
 if(id==='cabinet'&&CH.taskId==='cabinet'&&CH.task){const was=CAB.o.drawer;CAB.o={...o,open:()=>{}};if(CAB.at&&was!==o.drawer){$$('.drawerface').forEach(d=>d.classList.toggle('open',+d.dataset.f===o.drawer));run('cabswap',[]);CH.taskId='cabinet';const r2=objSteps('cabinet',{...o,open:()=>{}});CAB.o={...o,open:()=>{}};CAB.at=true;CH.task={steps:r2.steps.slice(r2.steps.findIndex(s=>s.call&&s.wait===undefined&&!s.go&&!s.anim)),i:0,t0:CH.t,started:false,cleanup:r2.cleanup};$$('.drawerface').forEach(d=>d.classList.toggle('open',+d.dataset.f===o.drawer))}o.open&&o.open();return}
 const r=objSteps(id,{...o,open:()=>{}});run(id,r.steps);if(CH.task&&r.cleanup)CH.task.cleanup=r.cleanup;o.open&&o.open()}
/* in-place actions from popover buttons (he is already there) */
function actHere(kind){const steps={water:[waterStep()],eat:[{anim:'INTERACTING',dur:.35,frame:5},eatStep()],drink:[{anim:'INTERACTING',dur:.3,frame:5},drinkStep()]}[kind];if(!steps||!CH.task)return;const T=CH.task;T.steps.splice(T.i,0,...steps);T.started=false;clean()}
/* ---------- click / tap to move ---------- */
let msgT=0;
function floorMsg(t,x,y){const m=$('#floormsg');m.textContent=t;m.style.left=x+'%';m.style.top=y+'%';m.classList.add('on');clearTimeout(msgT);msgT=setTimeout(()=>m.classList.remove('on'),1300)}
$('#stage').addEventListener('click',e=>{if(G.open||CH.state==='OFF'||innerWidth<620)return;if(!e.target.matches('canvas.pxl,.vig,.amb,.lit,.dimmer,.stage,.glass'))return;const r=$('#stage').getBoundingClientRect();const px=(e.clientX-r.left)/r.width*100,py=(e.clientY-r.top)/r.height*100;const wx=px*4.8,wy=py*2.7;if(wy<186)return;
 const mk=$('#marker');mk.style.left=px+'%';mk.style.top=py+'%';
 let tx=wx,ty=wy;if(!inWalk(tx,ty)){if(ty>=246&&tx>=8&&tx<=474){ty=Math.max(254,Math.min(268,ty))}else{mk.classList.add('on','bad');setTimeout(()=>mk.classList.remove('on','bad'),700);floorMsg("Can't walk through furniture",px,py);return}}
 const path=plan([CH.x,CH.y],[tx,ty]);if(!path){floorMsg('No way through there',px,py);return}
 mk.classList.remove('bad');mk.style.left=(tx/4.8)+'%';mk.style.top=(ty/2.7)+'%';mk.classList.add('on');CH.lastInput=performance.now();if(CH.intro)finishIntro();
 if(CH.taskId==='floor'&&CH.task){const s=CH.task.steps[CH.task.i];if(s&&s.go){s.go=[tx,ty];CH.path=plan([CH.x,CH.y],[tx,ty])||[];return}}
 run('floor',[...standSteps(),{go:[tx,ty],state:'WALKING'},{call:()=>$('#marker').classList.remove('on')},{anim:'IDLE_ROOM',dur:.1,frame:4}])});
/* ---------- public API used by room / music / game / assistant ---------- */
const ROOM={
 turn(ms=900,then){if(CH.task||CH.state==='OFF'){then&&then();return}run('glance',[{anim:'LOOKING',dur:ms/1000,front:true},{call:()=>then&&then()}])},
 celebrate(){if(CH.state==='WALKING'||CH.state==='WALKING_TO_OBJECT')return;run('cel',[{anim:'INTERACTING',dur:1.25,frame:6,cls:'hop'}])},
 sitThen(cb){stopDance(false);if(CH.seated&&!CH.task){cb&&cb();return}if(CH.state==='OFF'||RM){placeSeated();cb&&cb();return}run('desk',[...standSteps(),...toDesk(),{call:()=>cb&&cb()}])},
 react(k){CH.lastInput=performance.now();if(CH.state==='OFF')return;
  if(k==='tab'||k==='project'){if(CH.seated&&!CH.task)run('type',[{anim:'TYPING',dur:2.4,typing:true}])}
  else if(k==='music'){CH.el.classList.add('music');setTimeout(()=>CH.el.classList.remove('music'),2300);if(CH.seated&&!CH.task)run('listen',[{anim:'LISTENING',dur:1.1,front:true,cls:'hph'}])}
  else if(k==='chat'||k==='game'||k==='lampon'||k==='lampoff'){if(!CH.task)ROOM.turn(k==='chat'?1500:800);if(k==='lampon')say('Better.',1200);if(k==='lampoff')say('Moody.',1200)}
  else if(k==='refill')say('Fresh cup.',1400);else if(k==='celebrate')ROOM.celebrate()},
 talk(on){CH.talking=on}
};
/* ---------- music: listen at the desk, dance on the floor ---------- */
const MOVES=[6,5,4,2,6,0,5,4];let danceI=0;
function startDance(fromRecord){if(G.open||RM||innerWidth<620)return;CH.musicMode='dance';run('dance',[...standSteps(),{go:'DANCE_FLOOR',state:'WALKING'},{face:-1},{call:()=>say('This one is good.',1500)},{wait:()=>AUD.paused||G.open||CH.musicMode!=='dance',state:'DANCING',frame:6},{call:()=>{CH.musicMode=null}},...toDesk()])}
function stopDance(){if(CH.musicMode==='dance'){CH.musicMode=null}}
function onBeat(strength){if(CH.state==='DANCING'){danceI=(danceI+1)%MOVES.length;frame(MOVES[danceI]);if(danceI%2===0){CH.face*=-1;place()}const up=Math.min(9,4+strength*6);CH.bob.style.transform=`translateY(-${up}%) scaleY(1.04)`;setTimeout(()=>{if(CH.state==='DANCING')CH.bob.style.transform='translateY(0) scaleY(.97)'},110)}
 else if(CH.seated&&!AUD.paused&&!RM&&(CH.state==='TYPING'||CH.state==='IDLE_DESK'||CH.state==='PLAYING_QUEST')){CH.bob.style.transform=`translateY(-${1.2+strength*1.8}%)`;setTimeout(()=>{CH.bob.style.transform=''},110)}}
/* ---------- intro ---------- */
function placeSeated(){endTask(false);CH.x=A.DESK_SEAT[0];CH.y=A.DESK_SEAT[1];CH.face=1;CH.v=0;CH.path=[];CH.seated=true;CH.state='TYPING';$('#chairc').classList.remove('out');place()}
function finishIntro(){if(CH.state==='OFF'||CH.intro){CH.intro=false;placeSeated()}$('#skipIntro').hidden=true;powerOn()}
function startIntro(){if(innerWidth<620||RM){finishIntro();return}CH.intro=true;CH.x=A.ROOM_ENTRY[0];CH.y=A.ROOM_ENTRY[1];$('#skipIntro').hidden=false;$('#chairc').classList.add('out');
 run('intro',[{go:'DESK_SEAT',state:'ENTERING'},{face:1},{sit:1},{anim:'LISTENING',dur:1.3,front:true,cls:'hph',onStart:()=>say("Hey, I'm Sumanth. Let me boot this up.",2400)},{call:()=>{CH.intro=false;$('#skipIntro').hidden=true;powerOn()}},{anim:'TYPING',dur:1.6,typing:true},{call:()=>{if(!store.get('dq-toured',0)&&!panelOpen()&&!G.open)tourCard(0,true)}}])}
$('#skipIntro').addEventListener('click',finishIntro);
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{CH.lastInput=performance.now()},{passive:true}));

/* Cursor awareness: a tiny gaze/weight shift and a short mouse-use cue when the visitor works in the monitor. */
let pointerFrame=0;
$('#stage').addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 const clientX=e.clientX,clientY=e.clientY,target=e.target;
 if(pointerFrame)return;
 pointerFrame=requestAnimationFrame(()=>{
  pointerFrame=0;
  const stageRect=$('#stage').getBoundingClientRect(),monRect=$('#mon').getBoundingClientRect(),charRect=CH.el.getBoundingClientRect();
  const inside=clientX>=stageRect.left&&clientX<=stageRect.right&&clientY>=stageRect.top&&clientY<=stageRect.bottom;
  const onMonitor=clientX>=monRect.left&&clientX<=monRect.right&&clientY>=monRect.top&&clientY<=monRect.bottom;
  CH.pointerOnDesk=onMonitor;
  if(onMonitor)CH.pointerAt=performance.now();
  if(inside)CH.lastInput=performance.now();
  if(inside&&CH.seated&&!CH.path.length&&!CH.task){
   const dx=Math.max(-1.4,Math.min(1.4,(clientX-(charRect.left+charRect.width/2))/Math.max(stageRect.width,1)*3.8));
   const dy=Math.max(-.7,Math.min(.4,(clientY-(charRect.top+charRect.height*.35))/Math.max(stageRect.height,1)*1.8));
   CH.el.style.setProperty('--look-x',dx.toFixed(2)+'px');CH.el.style.setProperty('--look-y',dy.toFixed(2)+'px');
   CH.el.classList.toggle('attentive',!!target.closest?.('.mon,.hs,#trophy,.room-nav,.bar,.who'));
   CH.lastInput=performance.now();
  }else CH.el.classList.remove('attentive');
 });
},{passive:true});
$('#stage').addEventListener('pointerleave',()=>{CH.pointerOnDesk=false;CH.el.classList.remove('attentive','mouse-use')},{passive:true});
/* ---------- ambient behaviour (desk first, rare exploration) ---------- */
function ambient(){const idleFor=(performance.now()-CH.lastInput)/1000;if(panelOpen()||$('#chat').classList.contains('on'))return;
 if(idleFor<32){CH.ambientAt=10;return}
 if(!CH.seated){run('home',toDesk());return}
 if(idleFor>95&&Math.random()<.22){routine();return}
 const opts=[
  ()=>run('a',[...decide('Hmm… what does the user actually need?',1.4)]),
  ()=>run('a',[{anim:'LOOKING',dur:1.4,front:true}]),
  ()=>{if(mug>0)run('a',[...decide('Coffee.',.6),{anim:'INTERACTING',dur:.4,frame:5},{anim:'DRINKING',dur:1.4,front:true,cls:'drink'}])},
  ()=>run('a',[{call:()=>think('Stretch break.',1200)},{anim:'STRETCHING',dur:1.3,frame:6}]),
  ()=>run('a',[...decide('Maybe fewer steps here.',1.2),{anim:'TYPING',dur:2,typing:true}])];
 opts[Math.floor(Math.random()*opts.length)]()}
/* ---------- owner routines: he looks after his own room when nobody is clicking ---------- */
const ROUTINES=[
 ()=>[...decide('Plant looks a bit dry…'),{stand:1},{go:'PLANT_APPROACH',state:'WALKING'},{face:-1},waterStep(),...toDesk()],
 ()=>[...decide('Where did I put that book?'),{stand:1},{go:'BOOKSHELF_APPROACH',state:'WALKING'},{face:1},{anim:'LOOKING',dur:1.1,frame:4,cls:'lookup'},{anim:'INTERACTING',dur:.6,frame:5,cls:'lookup'},{anim:'READING',dur:1.6,front:true,cls:'read'},...toDesk()],
 ()=>[...decide('Need a minute…'),{stand:1},{go:'WINDOW_VIEW',state:'WALKING'},{face:1},{anim:'LOOKING',dur:2,frame:4,cls:'lookup',onStart:()=>say(SKYLINE[curTod]||'Nice view.',2000)},...toDesk()],
 ()=>[...decide('Too quiet in here.'),{stand:1},{go:'RECORD_PLAYER_APPROACH',state:'WALKING'},{face:1},{anim:'INTERACTING',dur:.5,frame:5,onStart:()=>say(AUD.paused?'Press play if you like.':'Good track.',1700)},{anim:'LISTENING',dur:1,front:true,cls:'hph'},...toDesk()],
 ()=>[...decide('Let me file that project.'),{stand:1},{go:'CABINET_APPROACH',state:'WALKING'},{face:-1},{anim:'INTERACTING',dur:.6,frame:5},{anim:'INTERACTING',dur:.4,frame:4},...toDesk()]];
let lastRoutine=-1;
function routine(){let i;do{i=Math.random()*ROUTINES.length|0}while(i===lastRoutine&&ROUTINES.length>1);lastRoutine=i;run('routine',ROUTINES[i]())}
/* ---------- guided room tour, in order: desk -> cabinet -> window -> shelf -> record player -> contact ---------- */
const TOUR=[
 {at:'DESK_SEAT',sit:1,hl:'#mon',h:'The desk',t:()=>"This is my desk. The monitor runs the Design Quest: my design process, played as a short game.",go:['Play the Quest',()=>launch()]},
 {at:'CABINET_APPROACH',face:-1,hl:'.drw',drawer:0,h:'The work cabinet',t:()=>"My work lives in this cabinet: live products up top, then app case studies, web and brand work, and my experience.",go:['Open live products',()=>$$('.drw')[0].click()]},
 {at:'CABINET_APPROACH',face:-1,hl:'#trophy',h:'The achievement board',t:()=>`${CREDITS.total} case studies so far, ${CREDITS.live} of them shipped or live. Every badge opens the full story.`,go:['See achievements',()=>$('#trophy').click()]},
 {at:'WINDOW_VIEW',face:1,hl:'#win',h:'The window',t:()=>`The room runs on Bengaluru time, so the light matches my day. It's ${fIST.format(new Date())} IST here right now.`},
 {at:'RECORD_PLAYER_APPROACH',face:1,hl:'#player',h:'The record player',t:()=>"Free-to-use lo-fi tracks. Put one on and I'll dance.",go:['Play music',()=>musPlay()]},
 {at:'BOOKSHELF_APPROACH',face:1,hl:'#shelf',h:'The skills shelf',t:()=>"My toolkit: research and testing, UI and prototyping, and the frontend skills I ship with.",go:['See my skills',()=>$('#shelf').click()]},
 {at:'DANCE_FLOOR',hl:'#chatBtn,.bar a[href$=".pdf"]',h:"That's the room",t:()=>"Thanks for visiting. My résumé is up top, and my assistant can answer anything about my work.",go:['Ask SUMANTH.AI',()=>openChat()],last:1}];
const TS={adv:false,i:-1};
function tourHL(sel){$$('.tourhl').forEach(e=>e.classList.remove('tourhl'));if(sel)$$(sel).forEach(e=>e.classList.add('tourhl'))}
function tourCard(i,invite){const c=$('#tour'),s=TOUR[i];TS.i=i;
 c.innerHTML=invite?`<p class="tk">SUMANTH</p><p class="tt">Hey, welcome to my room. Want a quick tour? It takes about a minute.</p><div class="tbtn"><button type="button" class="pri" data-t="start">Show me around ▸</button><button type="button" data-t="end">I'll explore</button></div>`
 :`<p class="tk">ROOM TOUR · ${i+1}/${TOUR.length} · ${esc(s.h)}</p><p class="tt">${esc(s.t())}</p><div class="tbtn">${s.go?`<button type="button" data-t="go">${esc(s.go[0])}</button>`:''}<button type="button" class="pri" data-t="next">${s.last?'Finish ✓':'Next ▸'}</button>${s.last?'':'<button type="button" data-t="end">End tour</button>'}</div>`;
 const x=Math.min(70,Math.max(2,CH.x/4.8-12)),y=Math.max(4,CH.y/2.7-(CH.seated?50:56));c.style.left=x+'%';c.style.top=y+'%';c.hidden=false;c.classList.remove('on');void c.offsetWidth;c.classList.add('on');
 setTimeout(()=>{const b=c.querySelector('.pri');b&&b.focus({preventScroll:true})},60)}
function tourHide(){const c=$('#tour');c.classList.remove('on');c.hidden=true;tourHL(null);TS.i=-1}
$('#tour').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.t;
 if(k==='start'){tourHide();startTour();return}
 if(k==='next'){TS.adv=true;return}
 if(k==='end'){tourHide();if(CH.taskId==='tour')endTask(true);if(!CH.seated)run('home',toDesk());return}
 if(k==='go'){const s=TOUR[TS.i];endTask(true);tourHide();store.set('dq-toured',1);s.go[1]()}});
function startTour(){if(innerWidth<620){mTab('work');return}if(G.open)return;if(CH.state==='OFF'||CH.intro)finishIntro();closePop();stopDance();store.set('dq-toured',1);TS.adv=false;
 const steps=[];TOUR.forEach((s,i)=>{
  if(s.sit){if(!CH.seated)steps.push(...toDesk('TOURING'))}
  else{if(i===1&&(CH.seated||TOUR[0].sit))steps.push({stand:1});steps.push({go:s.at,state:'TOURING'},{face:s.face||1});if(s.face)steps.push({anim:'INTERACTING',dur:.45,frame:5,onStart:()=>{if(s.drawer!=null)$(`.drawerface[data-f="${s.drawer}"]`).classList.add('open')}})}
  steps.push({call:()=>{TS.adv=false;tourHL(s.hl);if(!s.sit)setFront(true);tourCard(i)}},{wait:()=>TS.adv,state:'PRESENTING',frame:4},{call:()=>{TS.adv=false;setFront(false);tourHide();$$('.drawerface').forEach(d=>d.classList.remove('open'))}})});
 steps.push(...toDesk());run('tour',steps);CH.task.cleanup=()=>{tourHide();$$('.drawerface').forEach(d=>d.classList.remove('open'))}}
addEventListener('keydown',e=>{if($('#tour').hidden||e.target.matches('input,textarea'))return;if(e.key==='Escape'){$('#tour [data-t="end"]')?.click()}else if(e.key==='ArrowRight'){$('#tour .pri')?.click()}});
/* ---------- seated work rhythm: mostly still and thinking, with short typing bursts ---------- */
function work(dt){const mouseActive=CH.pointerOnDesk&&performance.now()-CH.pointerAt<950;CH.el.classList.toggle('mouse-use',mouseActive);
 if(mouseActive){CH.state='MOUSE_USE';frame(Math.floor(CH.t*3.5)%2?5:4);return}
 const W=CH.W||(CH.W={typing:false,left:3});W.left-=dt;if(W.left<=0){W.typing=!W.typing;W.left=W.typing?1.15+Math.random()*1.1:3.5+Math.random()*4}
 CH.state=W.typing?'TYPING':'THINKING';frame(W.typing&&!RM?(Math.floor(CH.t*2.6)%2?5:4):4)}
/* thought bubble: he decides before he acts */
function think(t,ms=1500){const s=$('#say');s.classList.add('thought');say(t,ms);clearTimeout(think.tm);think.tm=setTimeout(()=>s.classList.remove('thought'),ms+250)}
const decide=(t,d=1)=>[{call:()=>think(t,d*1000+500)},{anim:'THINKING',dur:d,frame:4}];
/* ---------- the one loop ---------- */
let lastT=performance.now();
function charLoop(now){const dt=Math.min(.05,(now-lastT)/1000);lastT=now;CH.t+=dt;
 tickTask();
 const s=CH.task&&CH.task.steps[CH.task.i];
 // movement with acceleration, deceleration and stride-locked frames
 if(CH.path.length){const vmax=CH.state==='ENTERING'?42:CH.state==='TOURING'?40:38;let rem=0,px=CH.x,py=CH.y;CH.path.forEach(p=>{rem+=Math.hypot(p[0]-px,p[1]-py);px=p[0];py=p[1]});const targetV=Math.min(vmax,Math.sqrt(2*210*rem));const ease=1-Math.exp(-(targetV>CH.v?8:12)*dt);CH.v+=(targetV-CH.v)*ease;let step=CH.v*dt;
  while(step>0&&CH.path.length){const tg=CH.path[0],dx=tg[0]-CH.x,dy=tg[1]-CH.y,d=Math.hypot(dx,dy);if(Math.abs(dx)>.6)CH.face=dx>0?1:-1;if(d<=step){CH.x=tg[0];CH.y=tg[1];CH.path.shift();step-=d}else{CH.x+=dx/d*step;CH.y+=dy/d*step;CH.stride+=step;step=0}}
  const f=Math.floor(CH.stride/10)%4;if((f===0||f===2)&&f!==CH.lastFrame&&!behind()&&CH.x>0)fx('step',CH.x/4.8,CH.y/2.7,1,1);frame(f);if(!CH.path.length)CH.v=0;place()}
 else{CH.v=0;
  if(s&&s.frame!=null&&!s.go)frame(typeof s.frame==='function'?s.frame():s.frame);
  else if(s&&s.typing)frame(Math.floor(CH.t*3)%2?5:4);
  else if(!CH.task){if(G.open&&CH.seated){CH.state='PLAYING_QUEST';frame(Math.floor(CH.t*3)%2?5:4)}
   else if(CH.seated){work(dt);if(CH.talking&&!RM)CH.bob.style.transform=`translateY(${Math.sin(CH.t*7)>0?-.6:0}%)`;else if(CH.bob.style.transform&&AUD.paused)CH.bob.style.transform='';
    if(!G.open&&CH.state!=='OFF'){CH.ambientAt-=dt;if(CH.ambientAt<=0){CH.ambientAt=24+Math.random()*20;ambient()}}}
   else if(CH.state!=='OFF'){CH.state='IDLE_ROOM';frame(4);CH.roomIdle=(CH.roomIdle||0)+dt;if(CH.roomIdle>9&&!panelOpen()&&!G.open){CH.roomIdle=0;if(!AUD.paused&&CH.musicMode==='dance')startDance();else run('home',toDesk())}}}}
 if(CH.task)CH.roomIdle=0;
 CH.el.classList.toggle('moving',CH.path.length>0||CH.state==='DANCING');
 requestAnimationFrame(charLoop)}
frame(0);place();addEventListener('DOMContentLoaded',()=>{lastT=performance.now();requestAnimationFrame(charLoop)});
document.addEventListener('visibilitychange',()=>{lastT=performance.now();if(document.hidden){CH.pointerOnDesk=false;CH.el.classList.remove('attentive','mouse-use')}});
