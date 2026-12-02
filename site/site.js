// Pip's website, built on one motion system (motion-studio's site recipe):
// - the first part of the page is a film (film.js, a module loaded after first paint): Pip in 3D, and the scroll is the playhead;
//   this file only gives it its scroll track, opens its first chapter and sets window.ready for the engine's capture (?capture=1);
// - the dock fades in once the first chapter has gone; the island scene below is pinned and drawn from scroll progress;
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

// ---------- the film's scroll track: only when it will play (reduced motion and ?static get one still screen)
if(!RM&&!STATIC)H.classList.add('film-run');
{const f=D.querySelector('script[src="/film.js"]');if(f)f.addEventListener('error',()=>H.classList.add('no-webgl'))}   // the film's module could not load at all: the poster stands in
const fontsOr=ms=>Promise.race([Promise.all(['800 200px "Bricolage Grotesque"','500 16px Inter','600 16px Inter','500 12px "JetBrains Mono"','700 11px "JetBrains Mono"'].map(f=>D.fonts.load(f))).then(()=>D.fonts.ready),new Promise(r=>setTimeout(r,ms))]);
window.ready=fontsOr(CAP?30000:700);                            // film.js adds its own first frame to this
if(CAP)return;

// ---------- the opening: the title and Pip are there on the first frame; the small print rises in within a second
if(!RM&&!STATIC){H.classList.add('opening');fontsOr(700).then(()=>requestAnimationFrame(()=>H.classList.add('opened')))}

// ---------- the dock: it fades in once the film's first chapter has gone, and stays; its line is the page's progress
const dock=$('dock'),prog=$('prog'),dockLinks=[...dock.querySelectorAll('a')];
let dockOn=null;
function setDock(on){if(on===dockOn)return;dockOn=on;dock.classList.toggle('on',on);dock.setAttribute('aria-hidden',String(!on));for(const a of dockLinks)a.tabIndex=on?0:-1}
function dockFrame(){const max=Math.max(1,H.scrollHeight-innerHeight);prog.style.scale=`${clamp(scrollY/max).toFixed(4)} 1`;setDock(scrollY>innerHeight*.35)}
let scrollRaf=0;
addEventListener('scroll',()=>{if(!scrollRaf)scrollRaf=requestAnimationFrame(()=>{scrollRaf=0;dockFrame();sceneTarget()})},{passive:true});
addEventListener('resize',()=>{dockFrame();sceneLayout();sceneTarget()});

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
function sceneLayout(){sBase=Math.min(1.15,scBox.clientWidth/660);zFold=Math.min(scBox.clientWidth<600?1.9:1.35,scBox.clientWidth*.95/(350*sBase)); // a phone gets the folded ticker across the whole screen, so its text stays readable
  isl.style.transform=`translateX(-50%) scale(${sBase.toFixed(4)})`;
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
dockFrame();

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
