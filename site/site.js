// Candy's website. The hero is one clock: the chart, Candy's mood and the alert are functions of t, so the same page
// renders its own trailer (?capture=1 with the motion-studio engine). Everything else reveals once, from a readable state.
document.documentElement.classList.add('js');
(()=>{
// ---------- one clock: the chart, Candy's mood and the alert are all functions of t (seconds). Seeking backwards always works.
const Q=new URLSearchParams(location.search),CAP=Q.has('capture');if(CAP)document.documentElement.classList.add('cap');
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const CS=.55,P=44,DUR=P*CS,START=4.2;                          // a candle every 0.55 s; the story repeats every 44 candles (24.2 s)
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ss=u=>u*u*(3-2*u);
const hash=k=>{let a=Math.floor(k)*2654435761>>>0;a^=a>>>15;a=Math.imul(a,2246822519)>>>0;a^=a>>>13;return(a>>>0)/4294967296};
const bump=(ph,a,b,c)=>ph<a||ph>c?0:ph<b?ss((ph-a)/(b-a)):1-ss((ph-b)/(c-b));
const phase=k=>((k%P)+P)%P;
// price is a closed-form function of the candle index: no accumulation, so any t can be drawn on its own
const price=k=>{const ph=phase(k);return 38*Math.sin(k*.19)+20*Math.sin(k*.071+1.3)+9*Math.sin(k*.53+.4)+150*bump(ph,12,15.2,34)-120*bump(ph,30,31.3,42)};
const MOOD=ph=>ph>=12&&ph<13.2?'excited':ph>=13.2&&ph<16.6?(Math.floor(ph*4)%2?'celebrate-2':'celebrate-1'):ph>=16.6&&ph<24?'happy':ph>=30&&ph<31.1?'shocked':ph>=31.1&&ph<37?'sad':ph>=37&&ph<40?'relieved':'idle';
const EV={pump:13.2,dump:30.2};                                 // in candles, inside the story
const TL={pump:EV.pump*CS,dump:EV.dump*CS};
const stage=document.getElementById('stage'),cv=document.getElementById('chart'),g=cv.getContext('2d'),candy=document.getElementById('candy'),chip=document.getElementById('chip');
const room=document.getElementById('room'),chipT=document.getElementById('chipT'),chipS=document.getElementById('chipS'),chipTag=document.getElementById('chipTag'),copy=document.querySelector('.copy');
const NAMES=['idle','happy','celebrate-1','celebrate-2','excited','shocked','sad','relieved'];const IMG={};
const preload=Promise.all(NAMES.map(n=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src='/mascot/'+n+'.svg';IMG[n]=i})));
let W=1,H=1,DPR=1,L={};
function layout(){const r=stage.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);DPR=CAP?1:Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);const wide=!CAP&&W>820,cb=copy.getBoundingClientRect(),top=cb.bottom-r.top;
  const right=copy.querySelector('.copy-in').getBoundingClientRect().right-r.left;
  if(wide){const size=Math.min(H*.34,310);L={wide,x:W*.7,size,cw:Math.max(14,W/58),bandTop:96+size*1.08,bandBot:H-46,fadeA:right*.62,fadeB:right+80}}
  else{const rr=room.getBoundingClientRect(),y0=rr.top-r.top,row=CAP?150:80,area=Math.max(200,rr.height-row),size=Math.min(area*.5,CAP?320:190); // a phone: Candy and his chart sit between the title and the text
    L={wide,x:W*.64,size,cw:Math.max(10,W/(CAP?30:24)),chipY:y0,bandTop:y0+row+size*1.02,bandBot:y0+rr.height-8,fadeA:-1,fadeB:0}}
  candy.style.width=L.size+'px'}
// confetti and rain: particles computed from the time since their event, never stepped
const CONF=Array.from({length:46},(_,i)=>({a:-Math.PI/2+(hash(i*7+1)-.5)*2.2,v:420+hash(i*7+2)*520,s:5+hash(i*7+3)*6,c:['#34d399','#86efac','#f5a524','#7dd3fc','#f472b6','#f5f6f8'][i%6],r:hash(i*7+4)*6}));
function renderAt(t){
  if(!W||W<2)layout();if(CAP){const r=stage.getBoundingClientRect();if(r.width!==W||r.height!==H)layout()} // the engine resizes the page after ready
  const tk=t/CS,now=tk,ph=phase(now),cw=L.cw,x0=L.x;
  // keep the price in frame: the middle follows the recent average, sampled, so it is still a pure function of t
  // fit the recent range into the band; old extremes fade out over 20 candles, so the scale never jumps (and it is still a pure function of t)
  let hi=-1e9,lo=1e9;for(let j=0;j<=56;j++){const pv=price(now-j),f=ss(clamp((j-34)/20))*600;hi=Math.max(hi,pv+14-f);lo=Math.min(lo,pv-14+f)}
  const span=Math.max(140,hi-lo),Y=p=>L.bandTop+(hi-p)/span*(L.bandBot-L.bandTop),base=(L.bandTop+L.bandBot)/2;
  g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
  // faint grid
  g.globalAlpha=1;g.strokeStyle='rgba(255,255,255,.035)';g.lineWidth=1;for(let y=Math.round(base%56);y<H;y+=56){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke()}
  // candles up to now; the one under Candy is still forming
  const first=Math.floor(now-(x0/cw)-2);
  for(let k=first;k<=Math.floor(now);k++){const x=x0-(now-k)*cw,o=price(k),c=price(Math.min(k+1,now)),hi=Math.max(o,c)+6+hash(k*3)*10,lo=Math.min(o,c)-6-hash(k*3+1)*10,up=c>=o;
    const a=.06+.94*clamp((x-L.fadeA)/(L.fadeB-L.fadeA));g.globalAlpha=a;g.fillStyle=g.strokeStyle=up?'#34d399':'#f4505e';g.lineWidth=Math.max(1.5,cw*.12);
    g.beginPath();g.moveTo(x+cw*.36,Y(hi));g.lineTo(x+cw*.36,Y(lo));g.stroke();
    const y1=Y(Math.max(o,c)),h=Math.max(3,Math.abs(Y(o)-Y(c)));g.beginPath();g.roundRect(x+cw*.06,y1,cw*.6,h,Math.min(4,cw*.15));g.fill()}
  g.globalAlpha=1;
  // the price now, and a dashed line into the future
  const pn=price(now),yn=Y(pn);g.setLineDash([4,6]);g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(x0+cw*.4,yn);g.lineTo(W,yn);g.stroke();g.setLineDash([]);
  // Candy stands on the price: breathing, a hop on the pump, a drop on the dump
  const tp=(ph-EV.pump)*CS,td=(ph-EV.dump)*CS,hop=tp>0&&tp<1.6?Math.abs(Math.sin(tp*Math.PI*2.4))*Math.exp(-tp*1.6)*L.size*.22:0;
  const squash=td>0&&td<.5?.12*Math.sin(td*Math.PI/.5):0,breath=.014*Math.sin(t*Math.PI*2/3.2);
  const cx=x0+cw*.36-L.size/2,cy=yn-L.size*.93-hop;candy.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) scale(${(1+squash*.6).toFixed(4)},${(1+breath-squash).toFixed(4)})`;
  const m=MOOD(ph);if(candy.dataset.m!==m){candy.dataset.m=m;candy.src='/mascot/'+m+'.svg'}
  // confetti after the pump (now and then, not every candle)
  if(tp>0&&tp<2.2){for(const p of CONF){const x=x0+cw*.36+Math.cos(p.a)*p.v*tp,y=cy+L.size*.2+Math.sin(p.a)*p.v*tp+620*tp*tp;g.globalAlpha=clamp(1-(tp-1.2)/1);g.fillStyle=p.c;g.save();g.translate(x,y);g.rotate(p.r+tp*6);g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);g.restore()}g.globalAlpha=1}
  // a rain cloud after the dump
  if(td>.4&&td<3.6){const a=clamp((td-.4)/.3)*clamp((3.6-td)/.4),cxc=x0+cw*.36,cyc=cy-L.size*.12;g.globalAlpha=a;g.fillStyle='#3a3f47';
    for(const [dx,dy,r] of [[-34,4,22],[-8,-10,28],[22,0,24],[42,8,16]]){g.beginPath();g.arc(cxc+dx*(L.size/260),cyc+dy*(L.size/260),r*(L.size/260),0,7);g.fill()}
    g.strokeStyle='#7dd3fc';g.lineWidth=2;for(let i=0;i<9;i++){const fx=cxc+(-40+i*10)*(L.size/260),fy=cyc+20+((td*260+i*37)%90);g.beginPath();g.moveTo(fx,fy);g.lineTo(fx-3,fy+10);g.stroke()}g.globalAlpha=1}
  // the alert chip over Candy
  const up=tp>0&&tp<5.2,dn=td>.3&&td<4.4;
  if(up||dn){const u=up?tp:td-.3,s=lerp(.86,1,1-Math.pow(1-clamp(u/.25),3)),o=clamp(u/.12)*clamp(((up?5.2:4.1)-u)/.3);
    chip.style.visibility='visible';chip.style.opacity=o.toFixed(3);chip.classList.toggle('dn',dn);
    if(chip.dataset.k!==(up?'u':'d')){chip.dataset.k=up?'u':'d';chipTag.textContent=up?'ALERT · 5 MIN':'ALERT · 1 H';chipT.textContent=up?'CANDLE +34.2% in 5 min':'WICK −18.3% in 1 h';chipS.textContent=up?'MC $5.6M · liq $183K':'MC $919K · liq $96K'}
    const cw2=chip.offsetWidth,cxp=L.wide?(dn?Math.min(W-cw2-16,x0+cw*.36+L.size*.52):Math.min(W-cw2-16,Math.max(16,x0-cw2*.55))):(CAP?96:16),cyp=L.wide?(dn?cy+L.size*.18:Math.max(76,cy-chip.offsetHeight-14)):L.chipY; /* the drop's alert goes right of Candy, clear of the rain cloud */ chip.style.transform=`translate(${cxp.toFixed(1)}px,${cyp.toFixed(1)}px) scale(${s.toFixed(4)})`;chip.toggleAttribute('data-moving',u<.25)}
  else{chip.style.visibility='hidden';chip.dataset.k=''}
}
window.renderAt=t=>renderAt(t);
window.FILM={W:1080,H:1350,FPS:60,DUR,TL};
window.ready=(async()=>{try{await Promise.all(['800 200px "Bricolage Grotesque"','500 16px Inter','700 11px "JetBrains Mono"'].map(f=>document.fonts.load(f)))}catch(e){}await document.fonts.ready;await preload;layout();renderAt(CAP?0:START)})();
if(CAP){addEventListener('resize',()=>{layout()});return}

// ---------- live: the loop runs only while the hero is on screen, the tab is visible and motion is allowed
let t0=0,tNow=START,raf=0,paused=RM.matches,visible=true;const btn=document.getElementById('pause');
const frame=now=>{tNow=(now-t0)/1000;renderAt(tNow);raf=(!paused&&visible&&!document.hidden)?requestAnimationFrame(frame):0};
const go=()=>{if(raf||paused||!visible||document.hidden)return;t0=performance.now()-tNow*1000;raf=requestAnimationFrame(frame)};
const setBtn=()=>{btn.textContent=paused?'Play motion':'Pause motion';btn.setAttribute('aria-pressed',String(paused))};
btn.onclick=()=>{paused=!paused;setBtn();if(!paused)go()};setBtn();
new IntersectionObserver(es=>{visible=es[0].isIntersecting;go()}).observe(stage);
document.addEventListener('visibilitychange',go);
new ResizeObserver(()=>window.ready.then(()=>{layout();renderAt(tNow)})).observe(stage);
window.ready.then(()=>{if(RM.matches){tNow=23.5*CS;renderAt(tNow)}else go()}); // reduced motion: a calm, happy frame, paused

// ---------- moods: tap one to see it move (a hop and the face), 150 ms feedback
const MOODS=[['happy','Happy','a pump'],['nervous','Nervous','a wobble'],['bored','Bored','a flat day'],['sleepy','Sleepy','after midnight'],['excited','Excited','a breakout'],['dizzy','Dizzy','five pokes'],['proud','Proud','a green week'],['sad','Sad','a hard drop']];
const box=document.getElementById('moods');
box.innerHTML=MOODS.map(([f,n,w])=>`<button class="mood rv" type="button" style="--i:${MOODS.findIndex(x=>x[0]===f)}"><img src="/mascot/${f}.svg" alt="" width="84" height="84"><b>${n}</b><span>${w}</span></button>`).join('');
box.addEventListener('click',e=>{const b=e.target.closest('.mood');if(!b||RM.matches)return;b.querySelector('img').animate([{transform:'translateY(0) scale(1,1)'},{transform:'translateY(0) scale(1.12,.86)',offset:.18},{transform:'translateY(-22px) scale(.94,1.08)',offset:.5},{transform:'translateY(0) scale(1.06,.92)',offset:.82},{transform:'none'}],{duration:520,easing:'ease-out'})});

// ---------- reveal once at 20 %, from a state that is already readable
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.2});
document.querySelectorAll('[data-rv]').forEach(s=>io.observe(s));

// ---------- try it, or watch the tour, in the same screen. Phones can't click around the desk, so they start on the tour.
const screen=document.querySelector('.screen'),frameEl=screen?.querySelector('iframe'),note=document.getElementById('screen-note');
const MODES={play:{src:'/demo.html?play&format=horizontal',note:'This is the real Candy, on demo data. Click around.'},tour:{src:'/demo.html?format=horizontal',note:'The tour, about a minute. Press play, with sound on.'}};
const tabs=[...document.querySelectorAll('.modes button')];
const show=mode=>{if(!screen||!frameEl)return;screen.dataset.mode=mode;for(const t of tabs)t.setAttribute('aria-selected',String(t.dataset.mode===mode));if(note)note.textContent=MODES[mode].note;frameEl.src=MODES[mode].src};
for(const t of tabs)t.addEventListener('click',()=>show(t.dataset.mode));
if(matchMedia('(max-width: 700px)').matches)show('tour');
})();
