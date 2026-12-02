/* site.js: landing page behaviour. Reveal on scroll, case sheet, workspace overlay, dock, copy email, deep links. */
(()=>{
const RMo=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* avatar: head of the pixel character until a real photo arrives */
const av=document.querySelector('.av');if(av)av.style.background='#ec0131 url(assets/sumanth-front.png) 50% 6%/210% auto no-repeat';

/* reveal on scroll, staggered inside each grid */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const el=e.target;const sib=[...el.parentElement.children].filter(x=>x.classList.contains('rv'));const i=Math.max(0,sib.indexOf(el));el.style.transitionDelay=RMo?'0ms':Math.min(i,6)*70+'ms';el.classList.add('in');io.unobserve(el)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
document.querySelectorAll('.rv').forEach(el=>io.observe(el));

/* nav: active section dot + floating dock after the hero */
const links=[...document.querySelectorAll('.pill a[href^="#"]')],secs=['top','work','about'].map(id=>document.getElementById(id));
const dock=document.getElementById('dock'),hero=document.querySelector('.hero');
function onScroll(){const y=scrollY+innerHeight*.35;let cur='top';secs.forEach(s=>{if(s&&s.offsetTop<=y&&s.id!=='top')cur=s.id});if(scrollY<200)cur='top';links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+cur));dock.classList.toggle('show',scrollY>hero.offsetTop+hero.offsetHeight-80)}
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* case sheet */
const sheet=document.getElementById('sheet'),body=document.getElementById('csB');let lastFocus=null;
const K={live:'Live product',app:'App case study',web:'Web & brand'};
function caseBody(c){const I=(window.IMGS||{})[c.id]||[];const host=c.url?new URL(c.url).hostname.replace('www.',''):'';
 const i=CASES.findIndex(x=>x.id===c.id),prev=CASES[i-1],next=CASES[i+1];
 return `<p class="ck" style="margin:0;color:var(--mute);font-size:14px">${c.no?'Case study '+String(c.no).padStart(2,'0'):'Live work'}</p><nav class="case-step-nav" aria-label="Case study navigation"><button type="button" class="case-step-btn" data-site-case-nav="prev" data-case-id="${c.id}" ${prev?'':'disabled'}>← Previous</button><span>${String(i+1).padStart(2,'0')} / ${String(CASES.length).padStart(2,'0')}</span><button type="button" class="case-step-btn" data-site-case-nav="next" data-case-id="${c.id}" ${next?'':'disabled'}>Next case →</button></nav><h3 id="csT">${esc(c.name)}</h3><p class="lead">${esc(c.t)}</p>
 <div class="tags">${c.k==='live'||c.shipped?'<span class="lv">● Shipped</span>':''}<span>${esc(c.dom)}</span><span>${esc(c.plat)}</span>${c.scope?`<span>${c.scope[0]} ${esc(c.scope[1])}</span>`:''}</div>
 ${c.stats.length?`<div class="kp">${c.stats.map(s=>`<div><b>${esc(s[0])}</b><small>${esc(s[1])}</small></div>`).join('')}</div><p class="note">As reported in the case study. Ask Sumanth about method and baseline.</p>`:''}
 ${I.length?`<div class="gal">${I.map(src=>`<img src="${src}" alt="${esc(c.name)} screen" loading="lazy">`).join('')}</div>`:''}
 <div class="blk"><h4>Problem</h4><p>${esc(c.prob)}</p></div>${c.how?`<div class="blk"><h4>Research</h4><p>${esc(c.how)}</p></div>`:''}<div class="blk"><h4>Decision</h4><p>${esc(c.dec)}</p></div><div class="blk"><h4>Outcome</h4><p>${esc(c.out)}</p></div>
 <div class="acts2"><a class="dk" href="case-studies/${c.pdf}" target="_blank" rel="noopener">Full case study (PDF) ↗</a>${c.url?`<a class="ghost" href="${c.url}" target="_blank" rel="noopener">${c.url.includes('behance')?'View on Behance':'Visit '+esc(host)} ↗</a>`:''}<button type="button" class="ghost" data-copy="${c.id}">Copy link</button></div>`}
function openCase(id,push=true){const c=CASES.find(x=>x.id===id);if(!c)return;lastFocus=document.activeElement;document.getElementById('csK').textContent=K[c.k]||'Case study';body.innerHTML=caseBody(c);sheet.hidden=false;sheet.classList.add('on');document.body.style.overflow='hidden';requestAnimationFrame(()=>requestAnimationFrame(()=>sheet.classList.add('in')));sheet.querySelector('.pn').scrollTop=0;setTimeout(()=>sheet.querySelector('.x').focus({preventScroll:true}),60);if(push&&location.hash!=='#case='+id)history.pushState(null,'','#case='+id)}
function closeCase(){if(!sheet.classList.contains('on'))return;sheet.classList.remove('in');setTimeout(()=>{sheet.classList.remove('on');sheet.hidden=true},RMo?0:420);document.body.style.overflow='';if(location.hash.startsWith('#case='))history.pushState(null,'',location.pathname+location.search);lastFocus&&lastFocus.focus({preventScroll:true})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-case]');if(a){e.preventDefault();openCase(a.dataset.case);return}
 const step=e.target.closest('[data-site-case-nav]');if(step){const i=CASES.findIndex(x=>x.id===step.dataset.caseId),next=CASES[i+(step.dataset.siteCaseNav==='next'?1:-1)];if(next){openCase(next.id,true);sheet.querySelector('.case-step-btn:not(:disabled)')?.focus({preventScroll:true})}return}
 if(e.target.closest('[data-close]')){closeCase();return}
 const cp=e.target.closest('[data-copy]');if(cp){const u=location.origin+location.pathname+'#case='+cp.dataset.copy;const t=cp.textContent;const ok=()=>{cp.textContent='Link copied ✓';setTimeout(()=>cp.textContent=t,1600)};navigator.clipboard?navigator.clipboard.writeText(u).then(ok,()=>prompt('Copy this link',u)):prompt('Copy this link',u);return}
 const w=e.target.closest('[data-ws]');if(w){openWS(w.dataset.ws);return}});

/* the gamified workspace, opened in place */
const ws=document.getElementById('ws'),wf=document.getElementById('wsF');
function openWS(mode){lastFocus=document.activeElement;wf.src='workspace.html'+(mode?'?open='+mode:'');ws.hidden=false;ws.classList.add('on');document.body.style.overflow='hidden';setTimeout(()=>wf.focus(),300);if(location.hash!=='#workspace')history.pushState(null,'','#workspace')}
function closeWS(){if(!ws.classList.contains('on'))return;ws.classList.remove('on');ws.hidden=true;wf.src='about:blank';document.body.style.overflow='';if(location.hash==='#workspace')history.pushState(null,'',location.pathname+location.search);lastFocus&&lastFocus.focus({preventScroll:true})}
document.getElementById('wsX').addEventListener('click',closeWS);
addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(ws.classList.contains('on'))closeWS();else closeCase();return}
 if(!sheet.classList.contains('on')||!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 const direction=e.key==='ArrowRight'?'next':'prev';
 const control=sheet.querySelector(`[data-site-case-nav="${direction}"]`);
 if(control&&!control.disabled){e.preventDefault();control.click()}
});

/* deep links: #case=steps opens that case, #workspace opens the room */
function route(){const m=location.hash.match(/^#case=([a-z]+)/);if(m)openCase(m[1],false);else closeCase();if(location.hash==='#workspace'){if(!ws.classList.contains('on'))openWS('')}else closeWS()}
addEventListener('popstate',route);route();

/* copy email */
const cm=document.getElementById('copyMail');cm.addEventListener('click',()=>{const m=cm.dataset.mail;const lab=cm.firstChild.textContent;const done=()=>{cm.firstChild.textContent='Copied ✓ ';setTimeout(()=>cm.firstChild.textContent=lab,1600)};if(navigator.clipboard)navigator.clipboard.writeText(m).then(done,()=>location.href='mailto:'+m);else location.href='mailto:'+m});
})();
