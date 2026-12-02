// Pip's website, built on one motion system (motion-studio's site recipe):
// - the hero is one clock: the chart, Pip's mood and the alert are functions of t, so the same page renders its own trailer
//   (?capture=1 with the motion-studio engine);
// - Pip is drawn as the app draws him (the mood's body, and the eyes on their own layer): the eyes follow the pointer, he blinks,
//   and he answers pokes the way the app does (a wave at two, a spin at three, dizzy at five, fed up at eight);
// - leaving the hero, he flies into the logo of a glass dock; the island scene below is pinned and drawn from scroll progress;
// - everything below the first screen reveals once; reduced motion, ?static and print show it all at rest.
const D=document,H=D.documentElement;H.classList.add('js');
(()=>{
const Q=new URLSearchParams(location.search),CAP=Q.has('capture'),STATIC=Q.has('static');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,FINE=matchMedia('(pointer: fine)').matches;
if(CAP)H.classList.add('cap');if(STATIC)H.classList.add('static');if(RM)H.classList.add('rm');
const $=id=>D.getElementById(id);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ss=u=>u*u*(3-2*u);
const quint=u=>1-Math.pow(1-u,5),inOut4=u=>u<.5?8*u*u*u*u:1-Math.pow(-2*u+2,4)/2;
const win=(x,a,b)=>clamp((x-a)/(b-a));
const hash=k=>{let a=Math.floor(k)*2654435761>>>0;a^=a>>>15;a=Math.imul(a,2246822519)>>>0;a^=a>>>13;return(a>>>0)/4294967296};

// ---------- Pip's looks: the app's own pairs of body and eyes (public/mascot/mascot.json)
const LOOK={idle:{f:['idle'],e:'open',b:1},happy:{f:['happy'],e:'happy'},celebrate:{f:['celebrate-1','celebrate-2'],e:'stars'},excited:{f:['excited'],e:'sparkle'},
  shocked:{f:['shocked'],e:'wide'},sad:{f:['sad'],e:'open',b:1},relieved:{f:['relieved']},wave:{f:['wave-1','wave-2'],e:'happy'},dizzy:{f:['dizzy']},
  angry:{f:['angry'],e:'narrow'},nervous:{f:['nervous'],e:'wide'},bored:{f:['bored']},sleepy:{f:['sleepy']},proud:{f:['proud']}};
const HERO_LOOKS=['idle','happy','celebrate','excited','shocked','sad','relieved','wave','dizzy','angry'];
const preload=Promise.all(HERO_LOOKS.flatMap(m=>[...LOOK[m].f.map(f=>'/mascot/'+f+'.svg'),...(LOOK[m].e?['/mascot/eyes/'+LOOK[m].e+'.svg']:[]),...(LOOK[m].b?['/mascot/eyes/blink.svg']:[])])
  .map(src=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src=src})));

// ---------- the hero: one clock. Seeking backwards always works.
const CS=.55,P=44,DUR=P*CS,START=4.2;                          // a candle every 0.55 s; the story repeats every 44 candles (24.2 s)
const bump=(ph,a,b,c)=>ph<a||ph>c?0:ph<b?ss((ph-a)/(b-a)):1-ss((ph-b)/(c-b));
const phase=k=>((k%P)+P)%P;
// price is a closed-form function of the candle index: no accumulation, so any t can be drawn on its own
const price=k=>{const ph=phase(k);return 38*Math.sin(k*.19)+20*Math.sin(k*.071+1.3)+9*Math.sin(k*.53+.4)+150*bump(ph,12,15.2,34)-120*bump(ph,30,31.3,42)};
const MOOD=ph=>ph>=12&&ph<13.2?'excited':ph>=13.2&&ph<16.6?'celebrate':ph>=16.6&&ph<24?'happy':ph>=30&&ph<31.1?'shocked':ph>=31.1&&ph<33.6?'sad':ph>=33.6&&ph<36.5?'relieved':'idle';
const EV={pump:13.2,dump:30.2};                                 // in candles, inside the story
const TL={pump:EV.pump*CS,dump:EV.dump*CS};
const stage=$('stage'),cv=$('chart'),g=cv.getContext('2d'),candy=$('candy'),flyer=$('flyer'),hopper=$('hopper'),body=$('cBody'),eyes=$('cEyes'),chip=$('chip');
const room=$('room'),chipT=$('chipT'),chipS=$('chipS'),chipTag=$('chipTag'),copy=D.querySelector('.copy');
let W=1,H2=1,DPR=1,L={};
// live state, never read by a capture: where the eyes look, a blink, a mood a poke asked for, the pointer on the chart
const live={ex:0,ey:0,tx:0,ty:0,blink:false,over:null,overUntil:0,ptr:null};
function layout(){const r=stage.getBoundingClientRect();W=Math.max(1,r.width);H2=Math.max(1,r.height);DPR=CAP?1:Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*DPR);cv.height=Math.round(H2*DPR);const wide=!CAP&&W>820;
  const right=copy.querySelector('.copy-in').getBoundingClientRect().right-r.left;
  if(wide){const size=Math.min(H2*.4,360);L={wide,x:W*.71,size,cw:Math.max(16,W/54),bandTop:70+size,bandBot:H2-40,fadeA:right-10,fadeB:right+140}}
  else{const rr=room.getBoundingClientRect(),y0=rr.top-r.top,row=CAP?150:80,area=Math.max(200,rr.height-row),size=Math.min(area*.5,CAP?320:190); // a phone: Pip and his chart sit between the title and the text
    L={wide,x:W*.64,size,cw:Math.max(10,W/(CAP?30:24)),chipY:y0,bandTop:y0+row+size*1.02,bandBot:y0+rr.height-8,fadeA:-1,fadeB:0}}
  candy.style.width=candy.style.height=L.size+'px'}
const dockImgs=[...document.querySelectorAll('#dockLogo img')];
function setLook(m,t){const l=LOOK[m],f=l.f[l.f.length>1?Math.floor(t*4)%l.f.length:0];
  if(body.dataset.f!==f){body.dataset.f=f;body.src='/mascot/'+f+'.svg';if(dockImgs[0])dockImgs[0].src=body.src}
  const e=l.e?(live.blink&&l.b?'blink':l.e):'';
  if(eyes.dataset.e!==e){eyes.dataset.e=e;if(e)eyes.src='/mascot/eyes/'+e+'.svg';eyes.style.visibility=e?'visible':'hidden';if(dockImgs[1]){if(e)dockImgs[1].src=eyes.src;dockImgs[1].style.visibility=e?'visible':'hidden'}}}
// confetti and rain: particles computed from the time since their event, never stepped
const CONF=Array.from({length:46},(_,i)=>({a:-Math.PI/2+(hash(i*7+1)-.5)*2.2,v:420+hash(i*7+2)*520,s:5+hash(i*7+3)*6,c:['#34d399','#86efac','#f5a524','#7dd3fc','#f472b6','#f5f6f8'][i%6],r:hash(i*7+4)*6}));
const BASE$=0.005563;                                           // CANDLE's demo price, as in the app's tour
function renderAt(t){
  if(!W||W<2)layout();if(CAP){const r=stage.getBoundingClientRect();if(r.width!==W||r.height!==H2)layout()} // the engine resizes the page after ready
  const now=t/CS,ph=phase(now),cw=L.cw,x0=L.x;
  // fit the recent range into the band; old extremes fade out over 20 candles, so the scale never jumps (and it is still a pure function of t)
  let hi=-1e9,lo=1e9;for(let j=0;j<=56;j++){const pv=price(now-j),f=ss(clamp((j-34)/20))*600;hi=Math.max(hi,pv+14-f);lo=Math.min(lo,pv-14+f)}
  const span=Math.max(140,hi-lo),Y=p=>L.bandTop+(hi-p)/span*(L.bandBot-L.bandTop),base=(L.bandTop+L.bandBot)/2;
  g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H2);
  g.globalAlpha=1;g.strokeStyle='rgba(255,255,255,.035)';g.lineWidth=1;for(let y=Math.round(base%56);y<H2;y+=56){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke()}
  // candles up to now; the one under Pip is still forming
  const first=Math.floor(now-(x0/cw)-2);
  for(let k=first;k<=Math.floor(now);k++){const x=x0-(now-k)*cw,o=price(k),c=price(Math.min(k+1,now)),hi2=Math.max(o,c)+6+hash(k*3)*10,lo2=Math.min(o,c)-6-hash(k*3+1)*10,up=c>=o;
    g.globalAlpha=.1+.9*clamp((x-L.fadeA)/(L.fadeB-L.fadeA));g.fillStyle=g.strokeStyle=up?'#34d399':'#f4505e';g.lineWidth=Math.max(1.5,cw*.12);
    g.beginPath();g.moveTo(x+cw*.36,Y(hi2));g.lineTo(x+cw*.36,Y(lo2));g.stroke();
    const y1=Y(Math.max(o,c)),h=Math.max(3,Math.abs(Y(o)-Y(c)));g.beginPath();g.roundRect(x+cw*.06,y1,cw*.6,h,Math.min(4,cw*.15));g.fill()}
  g.globalAlpha=1;
  const pn=price(now),yn=Y(pn);g.setLineDash([4,6]);g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(x0+cw*.4,yn);g.lineTo(W,yn);g.stroke();g.setLineDash([]);
  // the pointer on the chart: a crosshair and the price under it, the way a trader reads a chart (live only, fine pointers)
  const p=!CAP&&live.ptr;
  if(p&&p.x<x0+cw*.2&&p.x>(L.wide?L.fadeB-40:0)&&p.y>L.bandTop-30&&p.y<L.bandBot+20){
    const k=Math.floor(now-(x0-p.x)/cw),xk=x0-(now-k)*cw+cw*.36,pv=hi-(p.y-L.bandTop)/(L.bandBot-L.bandTop)*span,usd=BASE$*Math.exp((pv-pn)/420),pct=(usd/BASE$-1)*100;
    g.setLineDash([3,4]);g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=1;g.beginPath();g.moveTo(xk,L.bandTop-30);g.lineTo(xk,L.bandBot+10);g.moveTo(L.wide?L.fadeB-40:0,p.y);g.lineTo(x0+cw*.3,p.y);g.stroke();g.setLineDash([]);
    const a1=`$${usd.toFixed(6)}  `,a2=`${pct>=0?'+':'−'}${Math.abs(pct).toFixed(1)}% vs now`;g.font='500 12px "JetBrains Mono",ui-monospace,monospace';
    const w1=g.measureText(a1).width,tw=w1+g.measureText(a2).width+18,lx=Math.min(xk+10,x0-tw-6),ly=p.y-13;g.fillStyle='rgba(12,14,16,.92)';g.beginPath();g.roundRect(lx,ly,tw,26,8);g.fill();
    g.strokeStyle='rgba(255,255,255,.14)';g.stroke();g.textBaseline='middle';g.fillStyle='#f5f6f8';g.fillText(a1,lx+9,ly+13.5);g.fillStyle=pct>=0?'#34d399':'#f4505e';g.fillText(a2,lx+9+w1,ly+13.5)}
  // Pip stands on the price: breathing, a hop on the pump, a drop on the dump
  const tp=(ph-EV.pump)*CS,td=(ph-EV.dump)*CS,hop=tp>0&&tp<1.6?Math.abs(Math.sin(tp*Math.PI*2.4))*Math.exp(-tp*1.6)*L.size*.22:0;
  const squash=td>0&&td<.5?.12*Math.sin(td*Math.PI/.5):0,breath=.014*Math.sin(t*Math.PI*2/3.2);
  const cx=x0+cw*.36-L.size/2,cy=yn-L.size*.93-hop;candy.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) scale(${(1+squash*.6).toFixed(4)},${(1+breath-squash).toFixed(4)})`;
  const dropping=ph>=30&&ph<33.6,over=!CAP&&!dropping&&live.over&&performance.now()<live.overUntil?live.over:null;
  setLook(over||MOOD(ph),t);
  const u=L.size/128;eyes.style.transform=CAP?'':`translate(${(live.ex*u).toFixed(2)}px,${(live.ey*u).toFixed(2)}px)`;
  // confetti after the pump (now and then, not every candle)
  if(tp>0&&tp<2.2&&!(RM&&!CAP)){for(const c of CONF){const x=x0+cw*.36+Math.cos(c.a)*c.v*tp,y=cy+L.size*.2+Math.sin(c.a)*c.v*tp+620*tp*tp;g.globalAlpha=clamp(1-(tp-1.2)/1);g.fillStyle=c.c;g.save();g.translate(x,y);g.rotate(c.r+tp*6);g.fillRect(-c.s/2,-c.s/4,c.s,c.s/2);g.restore()}g.globalAlpha=1}
  // a rain cloud after the dump
  if(td>.4&&td<2.2){const a=clamp((td-.4)/.3)*clamp((2.2-td)/.35)*(1-win(live.flight||0,0,.3)),cxc=x0+cw*.36,cyc=cy-L.size*.12;g.globalAlpha=a;g.fillStyle='#3a3f47';
    for(const [dx,dy,r] of [[-34,4,22],[-8,-10,28],[22,0,24],[42,8,16]]){g.beginPath();g.arc(cxc+dx*(L.size/260),cyc+dy*(L.size/260),r*(L.size/260),0,7);g.fill()}
    g.strokeStyle='#7dd3fc';g.lineWidth=2;for(let i=0;i<9;i++){const fx=cxc+(-40+i*10)*(L.size/260),fy=cyc+20+((td*260+i*37)%90);g.beginPath();g.moveTo(fx,fy);g.lineTo(fx-3,fy+10);g.stroke()}g.globalAlpha=1}
  // the alert chip
  const up=tp>0&&tp<5.2,dn=td>.3&&td<2.9;
  if(up||dn){const v=up?tp:td-.3,s=lerp(.86,1,1-Math.pow(1-clamp(v/.25),3)),o=clamp(v/.12)*clamp(((up?5.2:2.6)-v)/.3)*(1-win(live.flight||0,0,.3));
    chip.style.visibility='visible';chip.style.opacity=o.toFixed(3);chip.classList.toggle('dn',dn);
    if(chip.dataset.k!==(up?'u':'d')){chip.dataset.k=up?'u':'d';chipTag.textContent=up?'ALERT · 5 MIN':'ALERT · 24 H';chipT.textContent=up?'CANDLE +34.2% in 5 min':'WICK −18.3% in 24 h';chipS.textContent=up?'MC $5.6M · liq $183K':'MC $919K · liq $96K'}
    // wide: the alert hangs over Pip's head (over the rain cloud in a drop), centred on him and clear of the copy; it ignores his hops
    const cw2=chip.offsetWidth,head=cy+hop+L.size*(dn?-.27:.05),cxp=L.wide?clamp(x0+cw*.36-cw2/2,16,W-16-cw2):(CAP?96:16),cyp=L.wide?Math.max(CAP?76:8,head-chip.offsetHeight-12):L.chipY; // the stage starts under the nav, so 8 px is clear of it
    chip.style.transform=`translate(${cxp.toFixed(1)}px,${cyp.toFixed(1)}px) scale(${s.toFixed(4)})`;chip.toggleAttribute('data-moving',v<.25)}
  else{chip.style.visibility='hidden';chip.dataset.k=''}
}
window.renderAt=t=>renderAt(t);
window.FILM={W:1080,H:1350,FPS:60,DUR,TL};
const fontsOr=ms=>Promise.race([Promise.all(['800 200px "Bricolage Grotesque"','500 16px Inter','500 12px "JetBrains Mono"','700 11px "JetBrains Mono"'].map(f=>D.fonts.load(f))).then(()=>D.fonts.ready),new Promise(r=>setTimeout(r,ms))]);
window.ready=(async()=>{await (CAP?fontsOr(30000):fontsOr(700));await preload;layout();renderAt(CAP?0:START)})();
if(CAP)return; // a capture re-measures inside renderAt; a resize listener here cleared the canvas after the first frame was drawn

// ---------- the opening: the title, the chart and Pip are there on the first frame; the rest rises in within a second
if(!RM&&!STATIC){H.classList.add('opening');fontsOr(700).then(()=>requestAnimationFrame(()=>{H.classList.add('opened');setTimeout(()=>say('wave',1400),150)}))}
function say(m,ms){live.over=m;live.overUntil=performance.now()+ms;kick();setTimeout(()=>{if(paused)renderAt(tNow)},ms+30)}

// ---------- live playback: the loop runs only while the hero is on screen, the tab is visible and motion is allowed
let t0=0,tNow=START,raf=0,paused=RM,visible=true,nextBlink=performance.now()+2600,blinkEnd=0,lastPtr=0;const btn=$('pause');
const frame=now=>{
  if(!paused)tNow=(now-t0)/1000;
  // the eyes follow the pointer (or the last tap, for 1.6 s), eased 20 % a frame; a blink every 2.6 to 6.4 s, 130 ms long
  if(!RM){const tgt=live.ptrSeen&&(FINE||now-lastPtr<1600)?[live.tx,live.ty]:[0,0];live.ex+=(tgt[0]-live.ex)*.2;live.ey+=(tgt[1]-live.ey)*.2;
    if(now>nextBlink){blinkEnd=now+130;nextBlink=now+2600+Math.random()*3800}live.blink=now<blinkEnd}
  renderAt(tNow);flight();
  raf=(!paused&&visible&&!D.hidden)?requestAnimationFrame(frame):0};
function kick(){if(raf||!visible||D.hidden)return;t0=performance.now()-tNow*1000;raf=requestAnimationFrame(frame)}
const go=()=>{if(!paused)kick()};
const setBtn=()=>{btn.textContent=paused?'Play motion':'Pause motion';btn.setAttribute('aria-pressed',String(paused))};
btn.onclick=()=>{paused=!paused;setBtn();if(!paused)go()};setBtn();
new IntersectionObserver(es=>{visible=es[0].isIntersecting;go()}).observe(stage);
D.addEventListener('visibilitychange',go);
new ResizeObserver(()=>window.ready.then(()=>{layout();renderAt(tNow);flight()})).observe(stage);
window.ready.then(()=>{if(RM){tNow=16*CS;renderAt(tNow)}else go()}); // reduced motion: the pump's peak, paused: star eyes and the alert, no confetti
// where the eyes should look: up to 3.4 units sideways and 2.4 up or down on the 128-unit art, scaled by distance
const look=e=>{if(RM)return;const r=candy.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
  const ex=r.left+r.width*.5,ey=r.top+r.height*.47;live.tx=clamp((e.clientX-ex)/260,-1,1)*3.4;live.ty=clamp((e.clientY-ey)/260,-1,1)*2.4;live.ptrSeen=true;lastPtr=performance.now();
  if(FINE&&e.pointerType==='mouse'){const s=stage.getBoundingClientRect();const x=e.clientX-s.left,y=e.clientY-s.top;live.ptr=x>=0&&y>=0&&x<=s.width&&y<=s.height?{x,y}:null}
  if(paused){renderAt(tNow)}};
addEventListener('pointermove',look,{passive:true});addEventListener('pointerdown',look,{passive:true});
stage.addEventListener('pointerleave',()=>{live.ptr=null;if(paused)renderAt(tNow)});
// pokes, as in the app: a hop; a wave at two, a spin at three, dizzy at five, fed up at eight
let pokes=0,pokeAt=0;
candy.addEventListener('click',()=>{const n=performance.now();pokes=n-pokeAt<1600?pokes+1:1;pokeAt=n;
  const k=L.size/300;
  if(pokes===2)say('wave',1400);else if(pokes===5)say('dizzy',1800);else if(pokes>=8){say('angry',2200);pokes=0}else if(pokes===1)say('happy',900);
  if(RM)return;
  const hopUp=[{transform:'translateY(0) scale(1,1)'},{transform:'translateY(0) scale(1.08,.9)',offset:.12},{transform:`translateY(${-58*k}px) scale(.95,1.06)`,offset:.45},{transform:'translateY(0) scale(1.12,.86)',offset:.78},{transform:'translateY(0) scale(.97,1.03)',offset:.9},{transform:'none'}];
  if(pokes===3)hopper.animate([{transform:'rotate(0deg)'},{transform:`translateY(${-30*k}px) rotate(180deg)`,offset:.5},{transform:'rotate(360deg)'}],{duration:620,easing:'cubic-bezier(.22,1,.36,1)'});
  else hopper.animate(hopUp,{duration:820,easing:'ease-out'});
  kick()});

// ---------- the dock, and Pip's flight into its logo: a pure function of the scroll
const hero=$('hero'),dock=$('dock'),dockLogo=$('dockLogo'),prog=$('prog'),dockLinks=[...dock.querySelectorAll('a')];
let dockOn=null;
function setDock(on){if(on===dockOn)return;dockOn=on;dock.classList.toggle('on',on);dock.setAttribute('aria-hidden',String(!on));for(const a of dockLinks)a.tabIndex=on?0:-1}
function flight(){
  const hr=hero.getBoundingClientRect(),hH=hr.height,into=-hr.top,a=hH*.1,b=hH-150,f=clamp((into-a)/(b-a));live.flight=RM||STATIC?0:f;
  const max=Math.max(1,H.scrollHeight-innerHeight);prog.style.scale=`${clamp(scrollY/max).toFixed(4)} 1`;
  if(RM||STATIC){setDock(hr.bottom<90);dockLogo.style.opacity='';flyer.style.transform='';return}
  if(f<=0){flyer.style.transform='';flyer.style.opacity='';dock.style.opacity='0';dock.style.translate='-50% -8px';dockLogo.style.opacity='0';setDock(false);return}
  const ex=inOut4(win(f,.3,1)),ey=1-Math.pow(1-f,2.2),se=1-(1-f)*(1-f),held=Math.max(0,into-a)*(1-ey);  // held: the scroll since the flight began, given back as it lands
  const s=candy.getBoundingClientRect(),d=dockLogo.getBoundingClientRect();
  const dx=(d.left+d.width/2-(s.left+s.width/2))*ex,dy=(d.top+d.height/2-(s.top+s.height/2))*ey+held,k=lerp(1,d.width/Math.max(1,s.width),se);
  flyer.style.transform=`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${k.toFixed(4)})`;flyer.style.opacity=f>.97?String(clamp(1-(f-.97)/.03)):'';
  const o=win(f,.75,.95);dock.style.opacity=o.toFixed(3);dock.style.translate=`-50% ${(-8*(1-o)).toFixed(1)}px`;dockLogo.style.opacity=f>=.97?String(clamp((f-.97)/.03)):'0';setDock(o>.5)}
let scrollRaf=0;
addEventListener('scroll',()=>{if(!scrollRaf)scrollRaf=requestAnimationFrame(()=>{scrollRaf=0;flight();sceneTarget()})},{passive:true});
addEventListener('resize',()=>{flight();sceneLayout();sceneTarget()});

// ---------- the island scene: pinned under the scroll, drawn from progress (scrolling back plays it backwards)
const track=$('scTrack'),scBox=$('scBox'),isl=$('isl'),clip=$('islClip'),list=$('islList'),alertI=$('islAlert'),tick=$('tick'),glow=$('islGlow'),unseen=$('unseen');
const steps=[...D.querySelectorAll('.sc-step')],dots=[...$('tkDots').children],tkSym=$('tkSym'),tkVal=$('tkVal'),tk5=$('tk5'),tk1=$('tk1');
const TOK=[['CANDLE','$4.24M','+1.9%','+6.4%'],['FROGE','$18.8M','−0.3%','−2.1%'],['WICK','$919K','+2.5%','+11.2%'],['SPARK','$61.3M','+0.5%','+1.8%']];
dots.forEach((d,i)=>d.classList.add(TOK[i][3].startsWith('+')?'u':'d'));
const sceneStatic=RM||STATIC;
if(sceneStatic){D.querySelector('.scene').classList.add('sc-static');
  const tk=dot=>`<div class="tick sc-tk"><span class="cdy"><img src="/mascot/idle.svg" alt="" width="26" height="26"><img src="/mascot/eyes/open.svg" alt="" width="26" height="26"></span>${dot?'<i class="unseen" style="opacity:1"></i>':''}<b class="sym">CANDLE</b><span class="val">$4.24M</span><span class="mv u">+1.9%</span><span class="mv u">+6.4%</span><span class="dots"><i class="u on"></i><i class="d"></i><i class="u"></i><i class="u"></i></span></div>`;
  const figs=[tk(false),'<img src="/assets/hero.webp" alt="The watchlist, open" width="660" height="260" loading="lazy">','<img src="/assets/alert.webp" alt="The alert card: CANDLE up 34.2% in 5 minutes" width="660" height="168" loading="lazy">',tk(true)];
  D.querySelectorAll('.sc-step').forEach((el,i)=>{const t=D.createElement('div');t.className='sc-text';while(el.firstChild)t.appendChild(el.firstChild);const f=D.createElement('figure');f.className='sc-fig';f.innerHTML=figs[i];el.append(t,f)})}
let q=0,qT=0,scRaf=0,tokShown=-1;
const scCopy=$('scCopy');
let sBase=1,zFold=1;
function sceneLayout(){sBase=Math.min(1.15,scBox.clientWidth/660);zFold=Math.min(scBox.clientWidth<600?1.9:1.35,scBox.clientWidth*.95/(350*sBase)); // a phone gets the folded ticker across the whole screen, so its text stays readableisl.style.transform=`translateX(-50%) scale(${sBase.toFixed(4)})`;
  if(!sceneStatic)scCopy.style.minHeight=Math.max(...steps.map(el=>el.offsetHeight))+'px'}  // the copy keeps the height of its tallest step
function drawScene(q){
  const open=inOut4(win(q,.14,.32)),toAlert=inOut4(win(q,.48,.6)),fold=inOut4(win(q,.76,.9)),o=open*(1-fold);
  const w=lerp(350,660,o),h=lerp(32,lerp(260,168,toAlert),o),r=lerp(16,22,o),side=(660-w)/2;
  isl.style.transform=`translateX(-50%) scale(${(sBase*lerp(zFold,1,quint(o))).toFixed(4)})`;
  clip.style.clipPath=`inset(0px ${side.toFixed(1)}px ${(260-h).toFixed(1)}px ${side.toFixed(1)}px round 0px 0px ${r.toFixed(1)}px ${r.toFixed(1)}px)`;
  Object.assign(glow.style,{left:side+'px',width:w+'px',height:h+'px',opacity:(toAlert*(1-fold)*.9).toFixed(3),borderRadius:`0 0 ${r}px ${r}px`});
  const inner=win(o,.45,.85);tick.style.opacity=clamp(1-o*3).toFixed(3);list.style.opacity=(inner*(1-toAlert)).toFixed(3);alertI.style.opacity=(inner*toAlert).toFixed(3);
  const ti=q>.88?0:Math.floor(q*28)%4;if(ti!==tokShown){tokShown=ti;const t=TOK[ti];tkSym.textContent=t[0];tkVal.textContent=t[1];tk5.textContent=t[2];tk1.textContent=t[3];
    tk5.className='mv '+(t[2].startsWith('+')?'u':'d');tk1.className='mv '+(t[3].startsWith('+')?'u':'d');dots.forEach((d,i)=>d.classList.toggle('on',i===ti))}
  unseen.style.opacity=win(q,.9,.95).toFixed(3);
  if(sceneStatic)return;
  const W4=[[0,.2],[.2,.46],[.46,.74],[.74,1.01]];
  steps.forEach((el,i)=>{const [a,b]=W4[i],v=Math.min(i?win(q,a-.03,a+.03):1,i<3?1-win(q,b-.03,b+.03):1);el.style.opacity=v.toFixed(3);el.style.translate=`0 ${((1-v)*12).toFixed(1)}px`;el.style.visibility=v<.01?'hidden':'visible'})}
function sceneTarget(){if(sceneStatic)return;const r=track.getBoundingClientRect();qT=clamp(-r.top/Math.max(1,r.height-innerHeight));if(!scRaf)scRaf=requestAnimationFrame(sceneStep)}
function sceneStep(){q+=(qT-q)*.22;if(Math.abs(qT-q)<.0004)q=qT;drawScene(q);scRaf=q!==qT?requestAnimationFrame(sceneStep):0}  // inertia: wheel steps glide
sceneLayout();if(sceneStatic)drawScene(.36);else{sceneTarget();drawScene(q)}
flight();

// ---------- moods: tap one to see it move
const box=$('moods');                                            // the buttons are in the page, so the row never shifts in
box.addEventListener('click',e=>{const b=e.target.closest('.mood');if(!b||RM)return;b.querySelector('.cdy').animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(0) scale(1.12,.86)',offset:.18},{transform:'translateY(-22px) scale(.94,1.08)',offset:.5},{transform:'translateY(0) scale(1.06,.92)',offset:.82},{transform:'none'}],{duration:520,easing:'ease-out'})});

// ---------- the feature panels: a pure function of the scroll. Below the screen's centre a panel slides in from its own side
// (scaled to 95 %), past it the panel only drifts on (parallax), so scrolling back plays it backwards. Positions are measured on the
// article, which never moves, never on the panel it moves. Each panel's Pip peeks over its edge: he breathes (CSS), blinks, follows
// the pointer with his eyes and acts out his mood when his panel reaches the centre, on hover and when poked.
const feats=[...D.querySelectorAll('#more .feat')].map((el,i)=>{const pk=el.querySelector('.peek'),c=pk&&pk.querySelector('.cdy'),im=c?[...c.querySelectorAll('img')]:[];
  const eye=im.length>1&&!/outfits/.test(im[1].src)?im[1]:null;return {el,shot:el.querySelector('.shot'),pk,c,eye,eyeSrc:eye&&eye.getAttribute('src'),blinks:!!(pk&&pk.hasAttribute('data-blink')),
    mood:pk&&pk.dataset.mood,side:i%2?-1:1,ex:0,ey:0,nextBlink:performance.now()+1800+i*900,blinkEnd:0,played:false,lastAct:0}});
const ACTS={
  proud:[[{transform:'translateY(0) scale(1,1)'},{transform:'translateY(0) scale(1.08,.9)',offset:.15},{transform:'translateY(-20px) scale(.96,1.05)',offset:.45},{transform:'translateY(0) scale(1.07,.92)',offset:.8},{transform:'none'}],720],
  nervous:[[0,-3,3,-3,3,-2,2,-1,1,0].map((x,k)=>({transform:`translateX(${x}px) rotate(${x*.8}deg)`})),620],
  curious:[[{transform:'rotate(0deg)'},{transform:'rotate(-13deg) translateY(-3px)',offset:.25},{transform:'rotate(-11deg) translateY(-3px)',offset:.7},{transform:'rotate(4deg)',offset:.86},{transform:'none'}],1150],
  love:[[{transform:'rotate(0deg)'},{transform:'rotate(-8deg) translateY(-8px)',offset:.2},{transform:'rotate(8deg) translateY(-12px)',offset:.45},{transform:'rotate(-5deg) translateY(-4px)',offset:.7},{transform:'none'}],1200]};
function act(f){const n=performance.now();if(RM||STATIC||!f.c||n-f.lastAct<900)return;f.lastAct=n;const a=ACTS[f.mood];if(a)f.c.animate(a[0],{duration:a[1],easing:'ease-out'})}
let fpx=-1,fpy=-1,featRaf=0,featOn=false;
function featFrame(now){featRaf=0;if(!featOn||D.hidden)return;const vh=innerHeight,vw=innerWidth,phone=vw<=820;
  for(const f of feats){const r=f.el.getBoundingClientRect();if(r.bottom<-200||r.top>vh+200){f.played=false;continue}
    const u=clamp((r.top+r.height/2-vh/2)/vh,-1,1),inn=ss(clamp(u/.8)),room=Math.max(0,Math.min(56,(vw-f.el.offsetWidth)/2-8));
    const x=phone?0:f.side*room*inn,y=u*(phone?16:36),k=phone?1:1-.05*inn;
    f.shot.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${k.toFixed(4)})`;
    if(!f.played&&Math.abs(u)<.16&&f.el.classList.contains('in')){f.played=true;setTimeout(()=>act(f),500)}
    if(f.eye){const p=f.pk.getBoundingClientRect(),cx=p.left+p.width/2,cy=p.top+p.height*.47,s=p.width/128;
      const tx=fpx<0?0:clamp((fpx-cx)/260,-1,1)*3.4*s,ty=fpx<0?0:clamp((fpy-cy)/260,-1,1)*2.4*s;f.ex+=(tx-f.ex)*.2;f.ey+=(ty-f.ey)*.2;
      if(f.blinks){if(now>f.nextBlink){f.blinkEnd=now+130;f.nextBlink=now+2600+Math.random()*3800}const src=now<f.blinkEnd?'/mascot/eyes/blink.svg':f.eyeSrc;if(f.eye.getAttribute('src')!==src)f.eye.setAttribute('src',src)}
      f.eye.style.transform=`translate(${f.ex.toFixed(2)}px,${f.ey.toFixed(2)}px)`}}
  featRaf=requestAnimationFrame(featFrame)}
if(!RM&&!STATIC&&feats.length){
  new IntersectionObserver(es=>{featOn=es[0].isIntersecting;if(featOn&&!featRaf)featRaf=requestAnimationFrame(featFrame)},{rootMargin:'200px 0px'}).observe($('more'));
  D.addEventListener('visibilitychange',()=>{if(featOn&&!D.hidden&&!featRaf)featRaf=requestAnimationFrame(featFrame)});
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){fpx=e.clientX;fpy=e.clientY}},{passive:true});
  for(const f of feats){if(!f.pk)continue;f.pk.addEventListener('click',()=>act(f));f.shot.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')act(f)})}}

// ---------- the download card for the visitor's system lights up
{const ua=navigator.userAgent,os=/Windows/i.test(ua)?'win':/Macintosh|Mac OS X/i.test(ua)&&!/iPhone|iPad/i.test(ua)?'mac':/Linux|X11/i.test(ua)&&!/Android/i.test(ua)?'linux':'';
  const c=os&&D.querySelector(`.get .card[data-os="${os}"]`);if(c){c.classList.add('mine');c.insertAdjacentHTML('afterbegin','<span class="yours">Your system</span>')}}

// ---------- reveal once, at 15 % visible
if(!RM&&!STATIC){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15,rootMargin:'0px 0px -6% 0px'});
  D.querySelectorAll('[data-rv]').forEach(s=>io.observe(s))}

// ---------- try it, or watch the tour, in the same screen. Phones can't click around the desk, so they start on the tour.
const screen=D.querySelector('.screen'),frameEl=screen?.querySelector('iframe'),note=$('screen-note'),pill=$('pillbg');
const MODES={play:{src:'/demo.html?play&format=horizontal',note:'This is the real Pip, on demo data. Click around.'},tour:{src:'/demo.html?format=horizontal',note:'The tour, about a minute. Press play, with sound on.'}};
const tabs=[...D.querySelectorAll('.modes button')];
const placePill=()=>{const t=tabs.find(b=>b.getAttribute('aria-selected')==='true');if(t&&pill){pill.style.width=t.offsetWidth+'px';pill.style.translate=`${t.offsetLeft}px 0`}};
const show=mode=>{if(!screen||!frameEl)return;screen.dataset.mode=mode;for(const t of tabs)t.setAttribute('aria-selected',String(t.dataset.mode===mode));if(note)note.textContent=MODES[mode].note;frameEl.src=MODES[mode].src;placePill()};
for(const t of tabs)t.addEventListener('click',()=>show(t.dataset.mode));
if(matchMedia('(max-width: 700px)').matches)show('tour');
pill&&(pill.style.transition='none');placePill();fontsOr(700).then(()=>{placePill();requestAnimationFrame(()=>pill&&(pill.style.transition=''))});
})();
