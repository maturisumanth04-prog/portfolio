/* room.js: clocks, daylight, popovers, room objects, monitor tabs, particles, boot */
const isDark=()=>{const t=document.documentElement.dataset.theme;if(t==='dark')return true;if(t==='light')return false;return matchMedia('(prefers-color-scheme: dark)').matches};
function actx(){if(!actx.ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;actx.ac=new A()}return actx.ac}

/* monitor panes + mobile content */
$('#mon-process').innerHTML=procHTML()+'<button class="cta" type="button" data-play>PLAY IT AS A GAME →</button>';
$('#mon-work').innerHTML=workHTML();$('#mon-about').innerHTML=aboutHTML();
$('#mp-work').innerHTML=`<h2>Achievements</h2>${creditsHTML()}${DRAWERS.slice(0,3).map(d=>`<h3>${d.n}</h3>${achHTML(CASES.filter(c=>c.k===d.k))}`).join('')}<h3>Experience</h3>${EXP.map(e=>`<div class="item"><h3>${esc(e[0])}</h3><p>${esc(e[1])} · ${esc(e[2])}</p></div>`).join('')}`;
$('#mp-about').innerHTML=aboutHTML();
$('#mProcess').innerHTML='<div style="margin-top:16px">'+procHTML().replace('<h2>My design process</h2>','<h3>Read the process instead</h3>')+'</div>';
$$('.tabs [role=tab]').forEach(t=>t.addEventListener('click',()=>{selTab(t.id.slice(2));interactWithObject('monitor')}));
$('.tabs').addEventListener('keydown',e=>{const ts=$$('.tabs [role=tab]');const i=ts.indexOf(document.activeElement);if(i<0)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const n=ts[(i+(e.key==='ArrowRight'?1:ts.length-1))%ts.length];n.focus();selTab(n.id.slice(2))}});
const ROOM_TABS=['quest','process','work','about'];
function syncRoomNav(){
 const i=Math.max(0,ROOM_TABS.findIndex(k=>$('#t-'+k).getAttribute('aria-selected')==='true'));
 const prev=$('#roomPrev'),next=$('#roomNext'),state=$('#roomNavState');
 if(prev)prev.disabled=i===0;
 if(next)next.disabled=i===ROOM_TABS.length-1;
 if(state)state.textContent=`${String(i+1).padStart(2,'0')} / ${String(ROOM_TABS.length).padStart(2,'0')} · ${ROOM_TABS[i].toUpperCase()}`;
}
function selTab(k){if(k==='work')setTimeout(()=>countUp($('#mon-work')),60);$$('.tabs [role=tab]').forEach(t=>t.setAttribute('aria-selected',t.id==='t-'+k));$$('.pane').forEach(p=>p.classList.toggle('on',p.id==='mon-'+k));syncRoomNav();sparks(8)}
function moveRoomTab(dir){
 const i=ROOM_TABS.findIndex(k=>$('#t-'+k).getAttribute('aria-selected')==='true');
 const n=Math.max(0,Math.min(ROOM_TABS.length-1,(i<0?0:i)+dir));
 if(n===i)return;
 selTab(ROOM_TABS[n]);
}
$('#roomPrev').addEventListener('click',()=>moveRoomTab(-1));
$('#roomNext').addEventListener('click',()=>moveRoomTab(1));
addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const target=e.target;
 if(target&&target.closest&&target.closest('input,textarea,select,[contenteditable="true"]'))return;
 if(typeof G!=='undefined'&&G.open)return;
 if($('#chatBtn').getAttribute('aria-expanded')==='true')return;
 const inCase=$('#pop').classList.contains('on')&&$('#popB .case');
 if(inCase){
  if(e.altKey&&e.key==='ArrowLeft'){const b=$('#popB [data-case-nav="prev"]');if(b&&!b.disabled){e.preventDefault();b.click()}}
  if(e.altKey&&e.key==='ArrowRight'){const b=$('#popB [data-case-nav="next"]');if(b&&!b.disabled){e.preventDefault();b.click()}}
  return;
 }
 if($('#pop').classList.contains('on'))return;
 if(e.altKey&&e.key==='ArrowLeft'){e.preventDefault();moveRoomTab(-1)}
 else if(e.altKey&&e.key==='ArrowRight'){e.preventDefault();moveRoomTab(1)}
 else if(e.key==='PageUp'){e.preventDefault();moveRoomTab(-1)}
 else if(e.key==='PageDown'){e.preventDefault();moveRoomTab(1)}
});
syncRoomNav();
/* Touch-friendly previous/next navigation across the monitor's four panels. */
let swipeStart=null;
$('#screen').addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||e.target.closest('button,a,input,select,textarea,[contenteditable="true"]'))return;
 swipeStart={x:e.clientX,y:e.clientY};
},{passive:true});
$('#screen').addEventListener('pointerup',e=>{
 if(!swipeStart)return;
 const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;swipeStart=null;
 if(Math.abs(dx)>58&&Math.abs(dx)>Math.abs(dy)*1.3)moveRoomTab(dx<0?1:-1);
},{passive:true});
$('#screen').addEventListener('pointercancel',()=>{swipeStart=null},{passive:true});
$('#skiplink').addEventListener('click',e=>{e.preventDefault();if(innerWidth<620){mTab('quest');$('#mProcess').scrollIntoView();return}finishIntro();selTab('process');$('#mon-process').focus()});
function mTab(k){if(k==='work')countUp($('#mp-work'));$$('.mtabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.mt===k));$$('.mp').forEach(p=>p.classList.toggle('on',p.id==='mp-'+k))}
$$('.mtabs button').forEach(b=>b.addEventListener('click',()=>mTab(b.dataset.mt)));
$$('.tabchips [data-open]').forEach(b=>b.addEventListener('click',()=>{const t=$(b.dataset.open);t&&t.click()}));
// email: real mailto, plus copy for viewers whose browser blocks mailto
$('#mailBtn').addEventListener('click',()=>{try{navigator.clipboard.writeText(EMAIL)}catch(e){}say(`Email: ${EMAIL} (copied too)`,3200)});

/* clocks */
const fIST=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false});
const TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Local'}catch(e){return 'Local'}})();
const fLoc=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false});
const localZoneLabel=TZ.split('/').pop().replace(/_/g,' ');
$('#tzName').textContent=localZoneLabel;
function tick(){const n=new Date(),ist=fIST.format(n);$('#deskclock').textContent=ist;$('#mIst').textContent='IST '+ist;$('#loc').textContent=fLoc.format(n);applyTod()}

/* sun times + time of day (lighting only) */
const rad=Math.PI/180,J1970=2440588,J2000=2451545,DAY=864e5;
function sunTimes(date,lat,lng){const toJ=d=>d.valueOf()/DAY-.5+J1970,fromJ=j=>new Date((j+.5-J1970)*DAY);const lw=rad*-lng,phi=rad*lat,d=toJ(date)-J2000;const n=Math.round(d-.0009-lw/(2*Math.PI));const ds=.0009+lw/(2*Math.PI)+n;const M=rad*(357.5291+.98560028*ds);const Cc=rad*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M));const L=M+Cc+rad*102.9372+Math.PI;const dec=Math.asin(Math.sin(rad*23.4397)*Math.sin(L));const Jn=J2000+ds+.0053*Math.sin(M)-.0069*Math.sin(2*L);const w=Math.acos((Math.sin(-.833*rad)-Math.sin(phi)*Math.sin(dec))/(Math.cos(phi)*Math.cos(dec)));if(isNaN(w))return null;const a=.0009+(w+lw)/(2*Math.PI)+n;const Js=J2000+a+.0053*Math.sin(M)-.0069*Math.sin(2*L);return{rise:fromJ(Jn-(Js-Jn)),set:fromJ(Js)}}
let GEO=store.get('dq-geo',null);const estGeo=()=>({lat:30,lng:-new Date().getTimezoneOffset()/60*15,src:'est'});
let todMode=store.get('dq-tod','auto'),curTod='';
const TODS={sunrise:{amb:'#ffcf9e',ambA:.12,lamp:.25,star:0,beam:.5,mon:.25},day:{amb:'#ffffff',ambA:0,lamp:.08,star:0,beam:.6,mon:.15},golden:{amb:'#ff9a5a',ambA:.16,lamp:.35,star:.1,beam:.6,mon:.3},evening:{amb:'#5a3a8a',ambA:.28,lamp:.65,star:.5,beam:.1,mon:.5},night:{amb:'#14123a',ambA:.42,lamp:.9,star:1,beam:0,mon:.75}};
function autoTod(){const g=GEO||estGeo(),n=new Date(),t=sunTimes(n,g.lat,g.lng);if(!t){const h=n.getHours();return h<6||h>=20?'night':h<8?'sunrise':h<17?'day':h<19?'golden':'evening'}const m=+n,r=+t.rise,s=+t.set,M=6e4;if(m>=r-40*M&&m<r+60*M)return 'sunrise';if(m>=r+60*M&&m<s-80*M)return 'day';if(m>=s-80*M&&m<s+10*M)return 'golden';if(m>=s+10*M&&m<s+80*M)return 'evening';return 'night'}
function applyTod(force){const k=todMode==='auto'?autoTod():todMode;if(k===curTod&&!force)return;curTod=k;const v=TODS[k],s=SKY[k],st=$('#stage').style;$('#stage').dataset.tod=k;
 st.setProperty('--sky1',s[0]);st.setProperty('--sky2',s[1]);st.setProperty('--sunX',(s[2][0]/204*100)+'%');st.setProperty('--sunY',(s[2][1]/124*100)+'%');st.setProperty('--sunC',s[3]);
 st.setProperty('--amb',v.amb);st.setProperty('--ambA',v.ambA);st.setProperty('--lampA',v.lamp);st.setProperty('--starA',v.star);st.setProperty('--beamA',v.beam);st.setProperty('--monA',v.mon);repaint()}
function repaint(){paintBg($('#bgc'),curTod||'day',typeof snk==='number'?snk:8);paintPlant($('#plantc'));paintCity($('#city'),curTod||'day');paintDesk($('#deskc'));paintChair($('#chairc'))}
const todLabel={sunrise:'Sunrise',day:'Day',golden:'Golden hour',evening:'Evening',night:'Night'};
function sunText(){const g=GEO||estGeo(),t=sunTimes(new Date(),g.lat,g.lng);if(!t)return 'No sunrise or sunset at this latitude today.';return `Sunrise ${fLoc.format(t.rise)} · sunset ${fLoc.format(t.set)} (${TZ}). ${g.src==='est'?'Estimated from your time zone.':g.src==='gps'?'From your location.':'From the coordinates you entered.'}`}
$('#room').addEventListener('pointermove',e=>{if(RM)return;const r=$('#stage').getBoundingClientRect();const k=((e.clientX-r.left)/r.width-.5)*-6;$('#city').style.transform=`translateX(${k}px)`});

/* compact, anchored game-style interaction dropdowns */
let popFrom=null;
function placePop(){
 const p=$('#pop'),stage=$('#stage');
 if(!p.classList.contains('on'))return;
 const sr=stage.getBoundingClientRect(),ar=popFrom?.getBoundingClientRect();
 p.style.left='0px';p.style.top='0px';p.style.right='auto';p.style.bottom='auto';
 p.style.visibility='hidden';
 requestAnimationFrame(()=>{
  if(!p.classList.contains('on'))return;
  const pr=p.getBoundingClientRect(),gap=12,edge=14,w=pr.width,h=pr.height;
  let x=(sr.width-w)/2,y=(sr.height-h)/2;
  if(ar){
   const ax=ar.left-sr.left,ay=ar.top-sr.top,aw=ar.width,ah=ar.height;
   if(p.dataset.side==='center')x=ax+aw/2-w/2;
   else if(p.dataset.side==='right')x=ax-w-gap;
   else x=ax+aw+gap;
   // Keep the dropdown on the same side where possible; clamp to the viewport
   // rather than jumping across the target and covering the centre of the room.
   if(x<edge||x+w>sr.width-edge)x=Math.max(edge,Math.min(x,sr.width-w-edge));
   y=ay+ah/2<sr.height*.48?ay+ah+gap:ay-h-gap;
  }
  x=Math.max(edge,Math.min(x,sr.width-w-edge));
  y=Math.max(edge,Math.min(y,sr.height-h-edge));
  p.style.left=Math.round(x)+'px';p.style.top=Math.round(y)+'px';p.style.visibility='visible';
 });
}
function openPop(html,from,side){
 const p=$('#pop');$('#popB').innerHTML=html;popFrom=from||null;p.dataset.side=side||'center';
 p.classList.add('on','game-pop');const h=$('#popB h2');if(h)h.id='popH';placePop();
 requestAnimationFrame(()=>{if(!p.classList.contains('on'))return;const f=p.querySelector('#popB button:not([disabled]),#popB a,#popB input')||$('#popX');f?.focus({preventScroll:true})});
}
function closePop(){const p=$('#pop');p.classList.remove('on');p.style.visibility='';p.style.left=p.style.top=p.style.right=p.style.bottom='';if(popFrom)popFrom.focus({preventScroll:true});popFrom=null}
$('#popX').addEventListener('click',closePop);
addEventListener('resize',placePop);
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('#pop').classList.contains('on')&&!(typeof G!=='undefined'&&G.open)){
  const menu=$('#todMenu');if(menu&&!menu.hidden){menu.hidden=true;$('#todTrigger')?.setAttribute('aria-expanded','false');$('#todTrigger')?.focus({preventScroll:true});return}
  closePop();
 }
});
// Clicking elsewhere dismisses the open interaction card without blocking another hotspot.
document.addEventListener('pointerdown',e=>{const p=$('#pop');if(!p.classList.contains('on'))return;if(p.contains(e.target)||e.target.closest('.hs,#trophy'))return;closePop()});
function drawerHTML(d){return d.k?`<h2>${d.n}</h2><p class="note">${esc(d.blurb)}</p>${achHTML(CASES.filter(c=>c.k===d.k))}`:`<h2>${d.n}</h2>${d.items.map((i,n)=>`<div class="item rise" style="--i:${n}"><h3>${esc(i[0])}</h3><p>${esc(i[1])}</p></div>`).join('')}${d.links.length?`<div class="row">${d.links.map(l=>`<a class="btn" href="${l[1]}">${esc(l[0])}</a>`).join('')}</div>`:''}`}
$$('.drw').forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.d,d=DRAWERS[k];interactWithObject('cabinet',{drawer:k,open:()=>openPop(drawerHTML(d),b,'left')})}));
/* achievements: one handler for every place a badge appears (popover, monitor, mobile) */
function trophyHTML(){return `<h2>Achievements <span class="cnt">${CASES.length}/${CASES.length}</span></h2>${creditsHTML()}${achHTML(CASES)}`}
function showCase(id,src){const c=CASES.find(x=>x.id===id);if(!c)return;sfxUnlock();
 const host=src.closest('#popB')||src.closest('.mp');
 if(host){host._back=host.innerHTML;host._focus=id;host.innerHTML=caseHTML(c);host.scrollTop=0;if(host.id==='popB')$('#pop').scrollTop=0;else host.scrollIntoView({block:'start'});host.querySelector('[data-back]').focus({preventScroll:true});return}
 openPop(caseHTML(c),src,'center');$('#popB')._back=null;$('#popB [data-back]').textContent='◂ Close'}
document.addEventListener('click',e=>{const a=e.target.closest('[data-case]');if(a){e.preventDefault();showCase(a.dataset.case,a);return}
 const step=e.target.closest('[data-case-nav]');if(step){const host=step.closest('#popB')||step.closest('.mp');const i=CASES.findIndex(x=>x.id===step.dataset.caseId);const next=CASES[i+(step.dataset.caseNav==='next'?1:-1)];if(!host||!next)return;host._focus=next.id;host.innerHTML=caseHTML(next);host.scrollTop=0;if(host.id==='popB')$('#pop').scrollTop=0;const focusTarget=host.querySelector(`[data-case-nav="${step.dataset.caseNav}"]:not(:disabled)`)||host.querySelector('[data-back]');focusTarget&&focusTarget.focus({preventScroll:true});return}
 const bk=e.target.closest('[data-back]');if(bk){const host=bk.closest('#popB')||bk.closest('.mp');if(host&&host._back){host.innerHTML=host._back;host._back=null;$$('[data-count]').forEach(x=>{if(host.contains(x))x.textContent=x.dataset.count});const f=host.querySelector(`[data-case="${host._focus}"]`);f&&f.focus({preventScroll:true})}else closePop();return}
 const ch=e.target.closest('.chips [data-f]');if(ch){const box=ch.closest('.pane,.pop,.mp')||document;box.querySelectorAll('.chips [data-f]').forEach(x=>x.setAttribute('aria-pressed',x===ch));let n=0;box.querySelectorAll('.ac').forEach(x=>{const on=ch.dataset.f==='all'||x.classList.contains('k-'+ch.dataset.f);x.hidden=!on;if(on){x.style.setProperty('--i',n++);x.classList.remove('rise2');void x.offsetWidth;x.classList.add('rise2')}})}});
function sfxUnlock(){try{if(typeof muted!=='undefined'&&muted)return;const ac=actx();if(!ac)return;[660,880,1320].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;const t=ac.currentTime+i*.07;g.gain.setValueAtTime(.02,t);g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.12)})}catch(e){}}
new MutationObserver(()=>{if($('#pop').classList.contains('on'))countUp($('#popB'))}).observe($('#popB'),{childList:true});
/* wall board: filled from the counted credits */
{const t=$('#trophy');t.querySelector('b').dataset.count=CREDITS.total;t.querySelector('small').textContent='/'+CREDITS.total;t.querySelector('.tl').textContent=`${CREDITS.live} LIVE · ${CREDITS.screens} SCREENS`;t.setAttribute('aria-label',`Achievements: ${CREDITS.total} case studies, ${CREDITS.live} live`);t.querySelector('.tbad').innerHTML=CASES.map((c,i)=>`<i style="--i:${i};--kc:${KIND[c.k].col}"></i>`).join('')}
$('#trophy').addEventListener('click',e=>{const b=e.currentTarget;interactWithObject('trophy',{open:()=>openPop(trophyHTML(),b,'left')})});
$('#lamp').addEventListener('click',e=>{const on=$('#room').dataset.lamp!=='off';$('#room').dataset.lamp=on?'off':'on';e.currentTarget.setAttribute('aria-pressed',!on);ROOM.react(on?'lampoff':'lampon')});
function winPop(from){
 const modeName=k=>k==='auto'?'Auto':todLabel[k];
 const activeMode=todMode==='auto'?autoTod():todMode;
 const opts=[['auto','Auto','Follow local daylight'],['sunrise','Sunrise','Soft morning light'],['day','Day','Bright natural light'],['golden','Golden hour','Warm sunset glow'],['evening','Evening','Purple dusk ambience'],['night','Night','Late-night desk lighting']];
 openPop(`<h2>Daylight</h2>
  <p class="pop-intro">Choose how the workspace is lit. The room atmosphere changes; the scene stays the same.</p>
  <div class="setting-cap">LIGHT PRESET</div>
  <div class="game-select">
   <button class="game-select-trigger" id="todTrigger" type="button" aria-haspopup="listbox" aria-expanded="false"><span><small>SELECT MODE</small><b id="todCurrent">${modeName(todMode)}</b></span><i aria-hidden="true">▾</i></button>
   <div class="game-select-menu" id="todMenu" role="listbox" aria-label="Daylight preset" hidden>
    ${opts.map((o,i)=>`<button type="button" role="option" data-t="${o[0]}" aria-selected="${todMode===o[0]}"><span><b>${o[1]}</b><small>${o[2]}</small></span><kbd>${String(i+1).padStart(2,'0')}</kbd></button>`).join('')}
   </div>
  </div>
  <div class="day-status" id="todStatus">CURRENT ATMOSPHERE <b>${todLabel[activeMode]}</b></div>
  <p class="note" id="sunTxt">${esc(sunText())}</p>
  <div class="row"><button class="btn" id="geoBtn" type="button">◎ Use my location</button></div>
  <div id="geoMan" hidden><p class="note">Location isn't available. Enter coordinates instead (optional):</p><div class="row"><label>Lat <input type="number" id="gLat" step="0.01" min="-90" max="90" value="${(GEO||estGeo()).lat.toFixed(2)}"></label><label>Lng <input type="number" id="gLng" step="0.01" min="-180" max="180" value="${(GEO||estGeo()).lng.toFixed(2)}"></label><button class="btn pri" id="gApply" type="button">Apply</button></div></div>
  <p class="note privacy-note">Location is optional and stays in your browser.</p>`,from,'left');
 const trigger=$('#todTrigger'),menu=$('#todMenu');
 const updateDaylight=()=>{
  $('#todCurrent').textContent=modeName(todMode);
  $('#todStatus').innerHTML=`CURRENT ATMOSPHERE <b>${todLabel[todMode==='auto'?autoTod():todMode]}</b>`;
  menu.querySelectorAll('[data-t]').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.t===todMode)));
  $('#sunTxt').textContent=sunText();
 };
 trigger.addEventListener('click',()=>{menu.hidden=!menu.hidden;trigger.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)menu.querySelector(`[data-t="${todMode}"]`)?.focus({preventScroll:true})});
 menu.addEventListener('click',ev=>{const b=ev.target.closest('[data-t]');if(!b)return;todMode=b.dataset.t;store.set('dq-tod',todMode);applyTod(true);menu.hidden=true;trigger.setAttribute('aria-expanded','false');updateDaylight();trigger.focus({preventScroll:true})});
 menu.addEventListener('keydown',ev=>{const items=[...menu.querySelectorAll('[role="option"]')],i=items.indexOf(document.activeElement);let next=null;if(ev.key==='ArrowDown')next=items[Math.min(items.length-1,i+1)];else if(ev.key==='ArrowUp')next=items[Math.max(0,i-1)];else if(ev.key==='Home')next=items[0];else if(ev.key==='End')next=items.at(-1);if(next){ev.preventDefault();next.focus({preventScroll:true})}});
 $('#popB').addEventListener('pointerdown',ev=>{if(!ev.target.closest('.game-select')&&!menu.hidden){menu.hidden=true;trigger.setAttribute('aria-expanded','false')} });
 $('#geoBtn').addEventListener('click',()=>{const man=()=>{$('#geoMan').hidden=false;placePop()};try{if(!navigator.geolocation)return man();navigator.geolocation.getCurrentPosition(pos=>{GEO={lat:pos.coords.latitude,lng:pos.coords.longitude,src:'gps'};store.set('dq-geo',GEO);applyTod(true);updateDaylight()},man,{timeout:6000})}catch(err){man()}});
 $('#gApply').addEventListener('click',()=>{const la=+$('#gLat').value,ln=+$('#gLng').value;if(isFinite(la)&&isFinite(ln)&&Math.abs(la)<=90&&Math.abs(ln)<=180){GEO={lat:la,lng:ln,src:'manual'};store.set('dq-geo',GEO);applyTod(true);updateDaylight()}});
}
$('#win').addEventListener('click',e=>{const b=e.currentTarget;interactWithObject('window',{open:()=>winPop(b)})});
$('#shelf').addEventListener('click',e=>{const b=e.currentTarget;interactWithObject('shelf',{open:()=>openPop(`<h2>Skills shelf</h2>${SKILLS.map(s=>`<div class="item"><h3>${s[0]}</h3><p>${esc(s[1])}</p></div>`).join('')}<p class="note">From my résumé.</p>`,b,'right')})});
$('#note').addEventListener('click',e=>{const b=e.currentTarget;interactWithObject('notebook',{open:()=>openPop(procHTML()+'<div class="row"><button class="btn pri" type="button" data-play>Play it as a game →</button></div>',b,'center')})});
let mug=store.get('dq-mug',4);
$('#mug').addEventListener('click',e=>{const b=e.currentTarget;const r=()=>{openPop(`<h2>Coffee</h2><p>${mug?`${mug} sip${mug>1?'s':''} left.`:'Empty.'}</p><div class="row"><button class="btn" id="sip" type="button" ${mug?'':'disabled'}>Take a sip</button><button class="btn" id="refill" type="button">Refill</button></div>`,b,'right');$('#sip').onclick=()=>{mug=Math.max(0,mug-1);store.set('dq-mug',mug);interactWithObject('coffee',{open:r})};$('#refill').onclick=()=>{mug=4;store.set('dq-mug',4);ROOM.react('refill');r()}};if(mug>0){mug--;store.set('dq-mug',mug)}interactWithObject('coffee',{open:r})});
let snk=store.get('dq-snk',8);
$('#jar').addEventListener('click',e=>{const b=e.currentTarget;const eat1=()=>{snk=Math.max(0,snk-1);store.set('dq-snk',snk);paintBg($('#bgc'),curTod||'day',snk)};const r=()=>{openPop(`<h2>Food tray</h2><p>${snk?`${snk} snack${snk>1?'s':''} left on the tray.`:'All gone. Time for a refill.'}</p><div class="row"><button class="btn" id="take" type="button" ${snk?'':'disabled'}>Grab another</button><button class="btn" id="fill" type="button">Refill</button></div><p class="note">Sumanth's real favourite snack goes here once he confirms it.</p>`,b,'right');$('#take').onclick=()=>{eat1();actHere('eat');r()};$('#fill').onclick=()=>{snk=8;store.set('dq-snk',8);paintBg($('#bgc'),curTod||'day',snk);r()}};if(snk>0)eat1();interactWithObject('food',{open:r})});
let plant=store.get('dq-plant',1);
$('#plant').addEventListener('click',e=>{const b=e.currentTarget;const grow=()=>{plant=plant>=3?0:plant+1;store.set('dq-plant',plant)};const r=()=>{openPop(`<h2>Plant</h2><p>Growth: ${plant}/3.</p><div class="row"><button class="btn" id="water" type="button">${plant>=3?'Prune and start again':'Water again'}</button></div>`,b,'left');$('#water').onclick=()=>{grow();actHere('water');r()}};grow();interactWithObject('plant',{open:r})});

/* pixel particles escaping the monitor */
function sparks(n=14){if(RM||innerWidth<620)return;const m=$('#mon').getBoundingClientRect(),s=$('#stage').getBoundingClientRect();const cols=[C.lime,C.azure,C.orchid,C.tang];for(let i=0;i<n;i++){const p=document.createElement('i');p.className='pxp';const edge=Math.random();const x=(m.left-s.left+Math.random()*m.width)/s.width*100,y=(m.bottom-s.top-4)/s.height*100;p.style.left=x+'%';p.style.top=y+'%';const col=cols[i%4];p.style.background=col;p.style.color=col;p.style.setProperty('--dx',((Math.random()-.5)*8)+'cqw');p.style.setProperty('--dy',(2+Math.random()*7)+'cqh');$('#stage').appendChild(p);setTimeout(()=>p.remove(),950)}}
/* show once which objects can be used: each one flashes its label in turn */
function hintSweep(){if(RM||innerWidth<620)return;$$('.hs:not(.drw),.drw[data-d="0"],#trophy').forEach((h,i)=>setTimeout(()=>{h.classList.add('hint');setTimeout(()=>h.classList.remove('hint'),1500)},i*260))}
function powerOn(){const m=$('#mon');if(m.classList.contains('on'))return;setTimeout(()=>{$('#trophy').classList.add('shown');countUp($('#trophy'))},500);if(!store.get('dq-hinted',0)){store.set('dq-hinted',1);setTimeout(hintSweep,2200)}m.classList.add('on','glitch');sparks(20);setTimeout(()=>m.classList.remove('glitch'),400)}

/* boot: SUMANTH.OS */
function boot(){applyTod(true);tick();setInterval(tick,1000);const seen=store.get('dq-seen',0)||/case=/.test(location.hash)||/open=/.test(location.search);store.set('dq-seen',1);
 const imgs=[ASSET.big,ASSET.sm,ASSET.hero];let done=0;const tot=imgs.length+1,t0=performance.now();const lines=$$('#bootlines li');
 const upd=()=>{const p=Math.round(done/tot*100);$('#lbar').style.width=p+'%';$('#lpct').textContent=p+'%'};
 const pr=imgs.map(src=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{done++;upd();r()};i.src=src}));pr.push((document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{done++;upd()}));
 lines.forEach((l,k)=>setTimeout(()=>l.classList.add('on'),RM||seen?0:280+k*380));
 let ended=false;const next=()=>seen?finishIntro():startIntro();const end=()=>{if(ended)return;ended=true;const b=$('#boot');if(!b)return;if(RM){b.remove();next();return}b.classList.add('out');setTimeout(()=>{b.remove();next()},seen?250:500)};
 $('#skipBoot').addEventListener('click',()=>{ended=true;const bb=$('#boot');bb&&bb.remove();finishIntro()});
 Promise.all(pr).then(()=>setTimeout(end,Math.max(0,(seen?500:1900)-(performance.now()-t0))));setTimeout(end,6000)}
document.addEventListener('click',e=>{if(e.target.closest('[data-play]')){closePop();launch()}});
/* attract mode on the title screen: tiny Sumanth walks the four worlds to the boss */
{const cv=$('#attract'),c=cv.getContext('2d'),img=new Image();img.src=ASSET.sm;const cols=[C.tang,C.orchid,C.azure,C.lime],lab=['DIS','DEF','DEV','DEL'];
 let lastDraw=0;function draw(ts){if(ts-lastDraw<32){if(!RM&&$('#mon-quest').classList.contains('on')&&!$('#mon').classList.contains('playing'))requestAnimationFrame(draw);else setTimeout(()=>requestAnimationFrame(draw),600);return}lastDraw=ts;const t=ts/1000,W=480,H=64;c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.clearRect(0,0,W,H);c.fillStyle='#0b0d17';c.fillRect(0,0,W,H);for(let i=0;i<40;i++){c.fillStyle=i%5?'#262a44':'#4a5070';c.fillRect((i*53+Math.floor(t*6))%W,(i*29)%30,2,2)}
  c.fillStyle='#1d2036';c.fillRect(0,50,W,14);for(let x=0;x<W;x+=16){c.fillStyle=(x/16)%2?'#232744':'#1d2036';c.fillRect(x,50,16,4)}
  const xs=[50,150,250,350],bx=440;c.strokeStyle='#3a3f5c';c.setLineDash([4,4]);c.lineDashOffset=-t*12;c.lineWidth=2;c.beginPath();c.moveTo(20,44);c.lineTo(bx,44);c.stroke();c.setLineDash([]);
  xs.forEach((x,i)=>{const on=Math.floor((t*.25)%5)>i;c.fillStyle='#141824';c.fillRect(x-16,22,32,24);c.fillStyle=cols[i];c.fillRect(x-14,24,28,20);c.fillStyle='#141824';c.font='10px Silkscreen, monospace';c.textAlign='center';c.fillText(lab[i],x,38);if(on){c.fillStyle='#CCFF00';c.fillRect(x+10,16,8,8);c.fillStyle='#141824';c.fillRect(x+12,19,2,2);c.fillRect(x+14,21,2,1)}});
  c.fillStyle='#141824';c.fillRect(bx-18,10,36,36);c.fillStyle=C.tang;c.fillRect(bx-16,12,32,32);c.fillStyle='#FAF9F6';c.fillRect(bx-8,20,16,10);c.fillStyle='#141824';c.fillRect(bx-3+Math.round(Math.sin(t*2)*3),23,6,5);
  const p=(t*.25)%5,seg=Math.min(4,Math.floor(p)),f=p-seg,from=seg===0?14:xs[seg-1],to=seg<4?xs[seg]:bx-24,hx=from+(to-from)*Math.min(1,f*1.6);
  if(img.complete&&img.naturalWidth){const fr=f*1.6<1?Math.floor(t*8)%4:4;c.drawImage(img,fr*104,0,104,92,Math.round(hx-19),12,38,34)}
  if(!RM&&$('#mon-quest').classList.contains('on')&&!$('#mon').classList.contains('playing'))requestAnimationFrame(draw);else setTimeout(()=>requestAnimationFrame(draw),600)}
 requestAnimationFrame(draw)}
function titleSave(){const el=$('#tsave');if(!el||typeof S==='undefined')return;const n=[0,1,2,3].filter(pDone).length;el.textContent=S.boss?'QUEST COMPLETE ✓':n||S.done.length?`CONTINUE · ${n}/4 WORLDS · ${S.xp} XP`:'NEW GAME'}
addEventListener('DOMContentLoaded',titleSave);
