/* paint.js: room painter. Drawn in 480x270 room units, rendered at HD (x4) with smooth gradients, no dithering, so the room reads as a clean illustration rather than chunky pixels. */
const HD=4;
function hd(cv,w,h){if(cv.width!==w*HD){cv.width=w*HD;cv.height=h*HD}const c=cv.getContext('2d');c.setTransform(HD,0,0,HD,0,0);c.imageSmoothingEnabled=true;return c}
const RP={wall0:'#5c3327',wall1:'#3f231b',pat:'#6a3b2d',panel:'#33190f',panelL:'#4a2618',trim:'#8a5530',trimL:'#b0733f',floor0:'#6e4024',floor1:'#4a2a16',seam:'#2f190c',wood:'#7a4724',woodD:'#4e2b14',woodL:'#a3653a',metal:'#5b5f78',metalD:'#3c3f55',metalL:'#8a8fac',leaf:'#3c8c52',leafD:'#25603a',leafL:'#64b878',pot:'#b5603d',potD:'#8a4228',rug:'#1c2030',rugL:'#262c42',sh:'rgba(10,4,2,.4)'};
const SKY={sunrise:['#ffb58a','#8fb6e8',[30,62],'#ffd27a'],day:['#6cbcff','#d8f0ff',[150,24],'#fff3b0'],golden:['#ffb347','#ff6f5a',[160,66],'#ffdd88'],evening:['#3d2670','#ff7a5c',[170,84],'#ffb36b'],night:['#080c26','#24174a',[44,26],'#e8ecff']};
function seeded(s){return()=>{s=s*16807%2147483647;return(s-1)/2147483646}}
function dither(c,w,h,q){const im=c.getImageData(0,0,w,h),d=im.data;const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]===0)continue;const t=(B[(y&3)*4+(x&3)]/16-.47)*q;for(let k=0;k<3;k++)d[i+k]=Math.max(0,Math.min(255,Math.round((d[i+k]+t)/q)*q))}c.putImageData(im,0,0)}
function pen(c){return{R:(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},LG:(x,y,w,h,st,hz)=>{const g=hz?c.createLinearGradient(x,0,x+w,0):c.createLinearGradient(0,y,0,y+h);st.forEach(s=>g.addColorStop(s[0],s[1]));c.fillStyle=g;c.fillRect(x,y,w,h)},E:(x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,6.3);c.fill()},PG:(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()},O:(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,1);c.fillRect(x,y+h-1,w,1);c.fillRect(x,y,1,h);c.fillRect(x+w-1,y,1,h)}}}
function paintBg(cv,tod,snk){if(snk==null)snk=8;const c=hd(cv,480,270);c.clearRect(0,0,480,270);const P=RP,{R,LG,E,PG,O}=pen(c);const rnd=seeded(11);
 // wall: wallpaper with diamond texture
 LG(0,0,480,140,[[0,P.wall1],[.5,P.wall0],[1,P.wall0]]);c.globalAlpha=.35;for(let y=6;y<138;y+=8)for(let x=(y/8%2)*6;x<480;x+=12){R(x,y,2,2,P.pat);R(x+1,y-1,1,1,P.pat)}c.globalAlpha=1;
 R(0,0,480,4,P.trim);R(0,4,480,1,P.panel);
 // wainscot panelling
 R(0,136,480,4,P.trimL);R(0,140,480,46,P.panelL);for(let x=4;x<480;x+=30){R(x,144,24,38,P.panel);R(x,144,24,1,'#0004');R(x,181,24,1,P.trim)}R(0,182,480,4,P.trim);
 // floor planks
 LG(0,186,480,84,[[0,P.floor1],[1,P.floor0]]);let y=186,k=0;while(y<270){const hg=4+k*1.2;R(0,Math.round(y),480,1,P.seam);const off=(k*41)%70;for(let x=-off;x<480;x+=70+k*5)R(Math.round(x),Math.round(y),1,Math.round(hg),P.seam);c.globalAlpha=.07;R(0,Math.round(y)+1,480,1,'#fff');c.globalAlpha=1;y+=hg;k++}
 // daylight through the window: floor + wall patch
 const L={day:.3,golden:.34,sunrise:.24,evening:.1,night:0}[tod];if(L){c.globalAlpha=L;PG([[138,186],[342,186],[440,270],[60,270]],tod==='golden'||tod==='evening'?'#ffb070':'#fff0c8');c.globalAlpha=L*.5;PG([[138,154],[342,154],[352,186],[128,186]],'#ffe0a8');c.globalAlpha=1}
 // rug
 PG([[70,232],[410,232],[430,268],[50,268]],P.rug);PG([[78,236],[402,236],[418,264],[62,264]],P.rugL);R(80,249,330,2,'#00a3ff55');R(84,255,322,1,'#a64dff55');
 // window frame (inner glass left transparent for the sky layer)
 R(126,8,228,150,P.woodD);R(128,10,224,146,P.wood);c.clearRect(138,20,204,124);
 R(206,20,4,124,P.wood);R(272,20,4,124,P.wood);R(138,80,204,3,P.wood);O(137,19,206,126,P.woodD);R(128,10,224,2,P.woodL);
 R(120,156,240,5,P.trimL);R(120,161,240,2,P.panel);
 // sheer curtains
 [[112,14,16],[352,14,16]].forEach(([x,y0,w])=>{for(let i=0;i<w;i+=3)LG(x+i,y0,3,150,[[0,i%6?'#c46a46':'#9c4c30'],[1,i%6?'#9c4c30':'#7a3822']])});R(106,10,268,3,P.metalD);
 // neon sign (abstract pixel loop) on the right wall
 c.globalAlpha=.9;const nz=[[412,30],[430,24],[448,30],[448,44],[430,50],[412,44]];nz.forEach((p,i)=>{const q=nz[(i+1)%nz.length];c.strokeStyle=i%2?'#00a3ff':'#a64dff';c.lineWidth=2;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()});R(426,34,8,8,'#ccff00');c.globalAlpha=1;
 // skills shelves (right)
 [72,106].forEach(yy=>{R(402,yy,74,3,P.woodL);R(402,yy+3,74,1,'#0005');R(408,yy+3,2,5,P.woodD);R(468,yy+3,2,5,P.woodD)});
 let bx=406;[[7,18,'#ff5e3a'],[6,15,'#00a3ff'],[8,20,'#a64dff'],[5,14,'#3e9a5a'],[7,17,'#e9c46a']].forEach(b=>{R(bx,72-b[1],b[0],b[1],b[2]);R(bx,72-b[1],1,b[1],'#fff4');R(bx+b[0]-1,72-b[1],1,b[1],'#0004');bx+=b[0]+1});
 R(448,60,12,12,P.pot);E(454,56,8,6,P.leaf);E(451,53,4,3,P.leafL);
 R(406,96,18,10,'#2b2140');R(408,98,14,6,'#00a3ff');R(412,94,6,2,'#2b2140');bx=430;[[6,14,'#ccff00'],[7,16,'#ff5e3a'],[6,12,'#a64dff'],[8,18,'#00a3ff'],[6,13,'#e9c46a']].forEach(b=>{R(bx,106-b[1],b[0],b[1],b[2]);R(bx,106-b[1],1,b[1],'#fff4');bx+=b[0]+1});
 // food station counter
 E(440,254,40,4,P.sh);R(400,194,78,6,P.woodL);R(400,194,78,1,'#fff3');R(402,200,74,52,P.wood);R(404,204,34,44,P.woodD);R(440,204,34,44,P.woodD);R(418,224,6,2,P.woodL);R(454,224,6,2,P.woodL);
 // record player
 R(406,184,34,10,'#231c2c');R(406,184,34,1,'#4a4258');E(419,188,9,3,'#0d0d0d');E(419,188,3,1,'#ff5e3a');R(432,182,2,6,'#c3c8d8');R(428,186,6,1,'#c3c8d8');
 // food tray with snacks + fruit
 R(444,190,30,4,'#c3c8d8');R(444,194,30,1,'#8a8fac');if(snk>0)E(452,187,5,3,'#ff5e3a');if(snk>3)E(462,186,4,3,'#e9c46a');if(snk>6)E(447,186,3,2,'#ccff00');R(466,184,6,6,'#f4ecdf');R(467,185,4,2,'#7a4724');
 // filing cabinet
 E(28,254,26,4,P.sh);R(2,116,52,4,P.metalD);LG(4,120,48,132,[[0,P.metalL],[.06,P.metal],[1,P.metalD]],true);
 for(let i=0;i<4;i++){const yy=124+i*31;R(7,yy,42,28,P.metal);R(7,yy,42,1,P.metalL);R(7,yy+27,42,1,P.metalD);R(16,yy+5,24,7,'#f4ecdf');R(18,yy+7,20,3,['#ff5e3a','#00a3ff','#a64dff','#ccff00'][i]);R(20,yy+18,16,4,P.metalD);R(21,yy+18,14,1,P.metalL)}}
function paintPlant(cv){const c=hd(cv,480,270);c.clearRect(0,0,480,270);const P=RP,{R,LG,E,PG}=pen(c);
 // tall plant
 E(64,254,12,3,P.sh);PG([[54,226],[74,226],[72,252],[56,252]],P.pot);R(54,224,20,3,P.potD);
 [[58,206,-1],[70,190,1],[56,172,-1],[72,158,1],[60,144,-1]].forEach(([lx,ly,d],i)=>{c.strokeStyle=P.leafD;c.lineWidth=1;c.beginPath();c.moveTo(64,226);c.lineTo(lx,ly);c.stroke();E(lx+d*5,ly,9,5,i%2?P.leaf:P.leafD);E(lx+d*6,ly-1,5,2,P.leafL)});}
function paintDesk(cv){const c=hd(cv,480,270);c.clearRect(0,0,480,270);c.save();c.translate(-9,0);const P=RP,{R,LG,E}=pen(c);
 E(248,253,158,5,P.sh);R(96,180,306,8,P.woodL);R(96,180,306,1,'#ffffff40');R(100,188,296,56,P.wood);R(100,188,296,4,P.woodD);R(100,240,296,2,'#a64dff');R(100,188,2,56,P.woodD);
 for(let i=0;i<2;i++){R(330,198+i*22,58,18,P.woodD);R(354,205+i*22,10,2,P.woodL)}R(102,244,8,8,P.woodD);R(386,244,8,8,P.woodD);
 // keyboard, mouse, notebook, mug, desk lamp
 R(198,175,66,5,'#1d1b2e');for(let i=0;i<15;i++)R(200+i*4,176,3,1,i%5?'#5a5288':'#00a3ff');for(let i=0;i<12;i++)R(204+i*4,178,3,1,'#5a5288');
 R(270,176,6,4,'#1d1b2e');R(272,176,2,1,'#a64dff');
 R(288,177,22,3,'#ff5e3a');R(290,177,18,2,'#faf9f6');R(298,177,1,2,'#ff5e3a');
 R(352,170,10,10,'#faf9f6');R(352,170,10,1,'#fff');R(362,172,3,5,'#faf9f6');R(353,171,8,2,'#5a3320');
 R(376,176,14,4,'#2b2140');R(382,150,2,26,'#3c3f55');R(372,144,16,8,'#2b2140');R(374,151,12,1,'#ffd27a');
 R(312,170,26,10,'#141824');R(312,170,26,1,'#3c3f55');c.restore();}
function paintChair(cv){const c=hd(cv,48,90);c.clearRect(0,0,48,90);const {R,LG,E}=pen(c);
 E(24,86,16,3,'rgba(0,0,0,.35)');LG(10,4,24,52,[[0,'#2a2348'],[1,'#141824']]);R(12,6,20,46,'#1d1838');R(14,8,16,4,'#a64dff');R(14,14,2,34,'#a64dff');R(28,14,2,34,'#a64dff');R(8,54,32,8,'#141824');R(8,54,32,1,'#3a3266');R(22,62,4,18,'#2a2a2a');R(10,80,28,3,'#1a1a1a');R(10,80,3,3,'#00a3ff');R(35,80,3,3,'#00a3ff');}
function paintCity(cv,tod){const c=hd(cv,204,124);c.clearRect(0,0,204,124);const {R}=pen(c);const rnd=seeded(5);const night=tod==='night'||tod==='evening';
 const far=night?'#2a2156':tod==='golden'?'#a05a6e':'#8f8cb8',mid=night?'#1a1440':tod==='golden'?'#6e3a52':'#6a6896',near=night?'#0e0a26':tod==='golden'?'#4a2238':'#4a4870';
 [[0,70,14,54],[16,60,18,64],[36,76,12,48],[50,56,20,68],[74,66,16,58],[92,52,14,72],[110,64,22,60],[134,58,16,66],[152,70,18,54],[172,54,14,70],[188,66,16,58]].forEach(b=>R(b[0],b[1],b[2],b[3],far));
 R(96,40,2,12,far);R(176,42,2,12,far);
 [[0,88,22,36],[24,80,16,44],[42,92,20,32],[64,84,14,40],[80,90,24,34],[106,82,18,42],[126,94,16,30],[144,86,20,38],[166,90,14,34],[182,84,22,40]].forEach(b=>R(b[0],b[1],b[2],b[3],mid));
 [[0,104,30,20],[32,100,24,24],[58,108,30,16],[90,102,26,22],[118,106,34,18],[154,100,22,24],[178,106,26,18]].forEach(b=>R(b[0],b[1],b[2],b[3],near));
 const lit=night?.95:tod==='golden'?.35:0;if(lit){for(let i=0;i<80;i++){c.globalAlpha=lit*(.5+rnd()*.5);R(Math.floor(rnd()*200),60+Math.floor(rnd()*60),2,2,rnd()>.6?'#ffd27a':rnd()>.5?'#ff9f5a':'#9fe3ff')}c.globalAlpha=1}
 if(night){R(96,38,2,2,'#ff5e3a');R(176,40,2,2,'#ff5e3a')}}
