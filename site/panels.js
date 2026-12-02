// Pip's website: the four feature panels, live. The app's own screens are rebuilt in HTML at the app's size and scaled into their
// frames, so they move as the app does: the wallet ticks, the discipline timer counts and trades get logged, the chat reads a site,
// the closet tries hats on. Each panel is a pure function of its own clock (draw(t)), and that clock runs only while the panel is on
// screen and the tab is visible. Reduced motion and ?static show one full moment, still; without script the screenshots stay.
(()=>{
const D=document,Q=new URLSearchParams(location.search),STILL=matchMedia('(prefers-reduced-motion: reduce)').matches||Q.has('static')||Q.has('capture');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),win=(x,a,b)=>clamp((x-a)/(b-a)),out3=u=>1-Math.pow(1-u,3);
const back=u=>{const c=1.70158;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)};
const blink=t=>((t+.37)%4.3)<.13;
// a write only when the value changed: text, an attribute, a class list or a style property
const put=(el,v,k='t')=>{if(!el||el['_'+k]===v)return;el['_'+k]=v;if(k==='t')el.textContent=v;else if(k==='src')el.setAttribute('src',v);else if(k==='cls')el.className=v;else el.style.setProperty(k,v)};

// ---------- the app's icons, drawn on 16 units
const svg=(p,fill)=>`<svg viewBox="0 0 16 16" width="16" height="16" ${fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"'}>${p}</svg>`;
const I={
  trend:svg('<path d="M2 11.5 6 7.5l2.5 2.5L14 4.5"/><path d="M10.5 4.5H14V8"/>'),
  flame:svg('<path d="M8.2 1.2c.4 2.3 3.6 3.6 3.6 7.3a3.8 3.8 0 0 1-7.6 0c0-1.7.9-2.8 1.7-3.6.2 1.3.9 2 1.6 2.3-.5-1.9-.1-4 .7-6z"/>',1),
  bell:svg('<path d="M8 1.8a4 4 0 0 0-4 4v2.6L2.8 10.6v.9h10.4v-.9L12 8.4V5.8a4 4 0 0 0-4-4zM6.4 12.6a1.6 1.6 0 0 0 3.2 0z"/>',1),
  wallet:svg('<path d="M2.5 4.5A1.5 1.5 0 0 1 4 3h7.5v2H13a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H4a1.5 1.5 0 0 1-1.5-1.5zM10.5 8.2a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8z"/>',1),
  shield:svg('<path d="M8 1.5 13 3.3v4.1c0 3.2-2.1 5.6-5 6.9-2.9-1.3-5-3.7-5-6.9V3.3z"/>',1),
  chat:svg('<path d="M8 2.2c3.4 0 6 2.2 6 5s-2.6 5-6 5c-.7 0-1.4-.1-2-.3L3 13.2l.8-2.6C2.7 9.7 2 8.5 2 7.2c0-2.8 2.6-5 6-5z"/>',1),
  refresh:svg('<path d="M13 8a5 5 0 1 1-1.5-3.6"/><path d="M13 2.5v3h-3"/>'),
  layout:svg('<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><path d="M2.5 7h11"/>'),
  gear:svg('<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M3.6 12.4l1.3-1.3M11.1 4.9l1.3-1.3"/>'),
  mute:svg('<path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5z" fill="currentColor" stroke="none"/><path d="M10.5 6l3 4M13.5 6l-3 4"/>'),
  shirt:svg('<path d="M5.5 2.5 2 4.5l1.3 2.6 1.5-.7v7.1h6.4V6.4l1.5.7L14 4.5l-3.5-2a2.5 2.5 0 0 1-5 0z"/>'),
  undo:svg('<path d="M5.5 4 2.5 7l3 3"/><path d="M2.5 7H10a3.5 3.5 0 0 1 0 7H8"/>'),
  closet:svg('<rect x="3" y="2" width="10" height="12" rx="1.5"/><path d="M8 2v12M6.3 7.2v1.6M9.7 7.2v1.6"/>'),
  check:svg('<path d="M3.5 8.5 6.5 11.5 12.5 5" stroke-width="2.2"/>'),
  x:svg('<path d="M4 4l8 8M12 4l-8 8"/>')};
const TABS=[['trend'],['flame'],['bell'],['wallet','My wallet'],['shield','Discipline'],['chat','Chat']];
const bar=(on,score='+1.70/3 · 3t')=>`<div class="ap-bar">${TABS.filter(([k])=>k!=='chat'||k===on).map(([k,l])=>k===on?`<span class="ap-tab">${I[k]}${l}</span>`:`<span class="ap-ic">${I[k]}</span>`).join('')}`+
  `<span class="ap-gap"></span><span class="ap-score" data-r="score">${score}</span><i class="ap-live"></i><span class="ap-ic">${I.refresh}</span><span class="ap-ic">${I.layout}</span><span class="ap-ic">${I.gear}</span><span class="ap-ic">${I.mute}</span></div><span class="ap-shirt">${I.shirt}</span>`;
// Pip as the app draws him: the mood's body, the eyes on their own layer, a hat on top
const pip=(r,body,eyes,cls='ap-pip',hat='')=>`<span class="cdy ${cls}"><img data-r="${r}b" src="/mascot/${body}.svg" alt="" width="64" height="64"><img data-r="${r}e" src="/mascot/eyes/${eyes||'open'}.svg" alt="" width="64" height="64"${eyes?'':' style="visibility:hidden"'}><img data-r="${r}h" src="${hat?'/mascot/outfits/'+hat+'.svg':'data:,'}" alt="" width="64" height="64"${hat?'':' style="visibility:hidden"'}></span>`;
const look=(R,r,body,eyes,hat)=>{put(R(r+'b'),'/mascot/'+body+'.svg','src');const e=R(r+'e');if(eyes)put(e,'/mascot/eyes/'+eyes+'.svg','src');put(e,eyes?'visible':'hidden','visibility');
  if(hat!==undefined){const h=R(r+'h');if(hat)put(h,'/mascot/outfits/'+hat+'.svg','src');put(h,hat?'visible':'hidden','visibility')}};

// ---------- the wallet: holdings that tick every 1.6 s (a closed-form wobble around the screenshot's numbers), the totals counting up once
const TOK=[{s:'CANDLE',av:'#16a34a',bar:'#34d399',e:.001757,n:.004226,v:6340,p:3700,pr:.42},{s:'WICK',av:'#a855f7',bar:'#60a5fa',e:.001126,n:.0009254,v:1850,p:-401,pr:0},{s:'SPARK',av:'#f59e0b',bar:'#f59e0b',e:.0546,n:.0612,v:1840,p:197,pr:.125}];
const SUB='₀₁₂₃₄₅₆₇₈₉';
const price=x=>x>=.01?'$'+x.toFixed(4):x>=.001?'$'+x.toFixed(6):(()=>{const z=Math.floor(-Math.log10(x))-1;return '$0.0'+SUB[z]+String(Math.round(x*Math.pow(10,z+5))).padStart(4,'0')})();
const usd=v=>{const a=Math.abs(v);return '$'+(a>=1000?(a/1000).toFixed(2)+'K':Math.round(a))};
const sgn=v=>(v<0?'−':'+');
const wob=(q,i)=>.03*Math.sin(q*.83+i*2.1)+.02*Math.sin(q*1.97+i*.7)+.012*Math.sin(q*4.1+i*1.3);
const WALLET={W:660,H:320,still:1.4,html:`<div class="ap" style="width:660px;height:320px">${bar('wallet')}
  <div class="ap-side" style="top:118px">${pip('m','celebrate-1','stars')}<i class="w-spark">✦</i><p class="ap-say"><span data-r="say">Your CANDLE: 2.4x</span><span>from entry!</span></p></div>
  <span class="w-chip"><b>Main</b> Demo…1111 <em>SOL</em> · 12.4 SOL · $14.8K ×</span><span class="ap-seg"><b>Holdings</b><span>Activity</span></span>
  <div class="w-stats"><div class="ap-card"><small>WALLET</small><b data-r="wal">$10.0K</b><span class="up">+$9.65K in all</span></div><div class="ap-card"><small>OPEN PNL</small><b data-r="pnl">+$3.50K</b><span data-r="pct">+53.6%</span></div>
    <div class="ap-card"><small>TAKEN<br>TODAY</small><b class="up" data-r="tak">+$640</b><span>from sales</span></div><div class="ap-card"><small>BEST</small><b class="up" data-r="best">2.4x</b><span>CANDLE</span></div></div>
  <div class="w-alloc">${TOK.map((k,i)=>`<i data-r="a${i}" style="background:${k.bar}"></i>`).join('')}</div>
  <div class="w-legend">${TOK.map((k,i)=>`<span><i style="background:${k.bar}"></i>${k.s} <span data-r="l${i}">0%</span></span>`).join('')}</div>
  <div class="w-grid w-head"><span>TOKEN · HELD · ENTRY → NOW</span><b>VALUE ▾</b><span>PNL</span><span>%</span><span>X</span></div>
  ${TOK.map((k,i)=>`<div class="w-grid w-row" style="top:${176+i*40}px"><span class="av" style="background:${k.av}">${k.s[0]}</span><span class="nm"><b>${k.s}</b><span>5h · ${price(k.e)} → <b data-r="n${i}"></b></span></span>
    <span class="vl"><b data-r="v${i}"></b><span data-r="w${i}"></span></span><span class="pn" data-r="p${i}"></span><span class="pc" data-r="c${i}"></span><span class="xx" data-r="x${i}"></span>${k.pr?`<i class="pr" style="width:${Math.round(k.pr*496)}px"></i>`:''}</div>`).join('')}
  <div class="ap-foot"><span>Click an entry to type yours · ◯ held before tr…</span><span><u class="g">Share my day</u> · <u class="g">my week</u> <u>($ shown)</u> · <u>Replay today</u></span></div></div>`,
  init(R){let lastQ=-1;
    return t=>{const k=STILL?1:out3(win(t,.15,1.35)),q=STILL?0:Math.floor(t/1.6),tq=q*1.6;
      if(q!==lastQ){lastQ=q;let tot=0,pnl=0,cost=0,best=0;const rows=TOK.map((o,i)=>{const r=1+wob(q,i)-wob(0,i),v=o.v*r,c=o.v-o.p,p=v-c;tot+=v;pnl+=p;cost+=c;best=Math.max(best,v/c);return {v,p,c,n:o.n*r,d:wob(q,i)-wob(q-1,i)}});
        R('_')._rows=rows;R('_')._tot=tot;R('_')._pnl=pnl;R('_')._cost=cost;
        rows.forEach((o,i)=>{put(R('n'+i),price(o.n));put(R('v'+i),usd(o.v));put(R('w'+i),Math.round(o.v/tot*100)+'%');put(R('l'+i),Math.round(o.v/tot*100)+'%');
          put(R('p'+i),sgn(o.p)+usd(o.p));put(R('p'+i),'pn '+(o.p<0?'dn':'up'),'cls');put(R('c'+i),sgn(o.p)+Math.abs(o.p/o.c*100).toFixed(1)+'%');put(R('c'+i),'pc '+(o.p<0?'dn':'up'),'cls');
          const x=o.v/o.c;put(R('x'+i),x.toFixed(1)+'x');put(R('x'+i),'xx'+(x>=1.5?' up':''),'cls')});
        put(R('best'),best.toFixed(1)+'x');put(R('say'),'Your CANDLE: '+(rows[0].v/rows[0].c).toFixed(1)+'x')}
      const S=R('_'),rows=S._rows;
      put(R('wal'),'$'+(S._tot*k/1000).toFixed(1)+'K');put(R('pnl'),sgn(S._pnl)+usd(S._pnl*k));put(R('pnl'),S._pnl<0?'dn':'up','cls');put(R('pct'),sgn(S._pnl)+Math.abs(S._pnl/S._cost*100*k).toFixed(1)+'%');put(R('pct'),S._pnl<0?'dn':'up','cls');
      put(R('tak'),'+$'+Math.round(640*k));
      let room=496-4;rows.forEach((o,i)=>put(R('a'+i),(room*o.v/S._tot*(STILL?1:out3(win(t,.2+i*.12,1.1+i*.12)))).toFixed(1)+'px','width'));
      // the PnL cells flash in the direction of the last tick
      const f=STILL||q===0?0:clamp(1-(t-tq)/.8);rows.forEach((o,i)=>put(R('p'+i),f?`rgba(${o.d<0?'244,80,94':'52,211,153'},${(.2*f).toFixed(3)})`:'transparent','background-color'));
      look(R,'m',Math.floor(t*4)%2&&!STILL?'celebrate-2':'celebrate-1','stars')}}};  // the app's celebrate: two frames at 4 fps

// ---------- discipline: the session counts, a win is logged, then a loss (the limit bar fills, Pip gets nervous), and both are undone
const DISC={W:660,H:236,still:1,html:`<div class="ap" style="width:660px;height:236px">${bar('shield')}
  <div class="ap-side" style="top:86px">${pip('m','idle','open')}<p class="ap-say"><span data-r="say">Watching the market.</span></p></div>
  <span class="ap-seg"><b>Today</b><span>Journal</span></span>
  <p class="d-l" style="top:50px">Session: <span data-r="ses">8s</span> · next break in <span data-r="brk">1h 29m</span> &nbsp;·&nbsp; end in <u class="g">30m</u> <u class="g">1h</u> <u class="g">2h</u></p>
  <p class="d-l" style="top:72px">Today: <span data-r="n">3 trades</span> · &nbsp; <b class="up" data-r="sol">+1.70 SOL</b> &nbsp;· <span data-r="wl">2W / 1L</span></p>
  <span class="d-loss"><i data-r="bar"></i></span><p class="d-l" style="top:93px;left:308px">loss limit: −3.00 SOL</p>
  <span class="d-in" data-r="amt" style="left:138px;top:120px;width:83px">0.5</span><span class="d-tx" style="left:228px;top:127px">SOL</span>
  <span class="d-in" data-r="note" style="left:262px;top:120px;width:215px">Note (optional)</span>
  <span class="d-btn d-win" data-r="win">+ Win</span><span class="d-btn d-lose" data-r="lose">− Loss</span><span class="d-undo" data-r="undo">${I.undo}</span>
  <div class="d-size"><b>Size:</b><i>bank</i>SOL&nbsp;risk<i class="v">1</i>%&nbsp;stop<i>20</i>% → set your bank</div>
  <div class="ap-foot end"><span><u class="g">Share my day</u> · <u class="g">my week</u> <u>($ shown)</u> · <u>Replay today</u> · Your rules. <u>Edit</u> · <u>Turn off</u></span></div></div>`,
  init(R){
    // the story of one 12 s loop: [from, trades, sol, wins, losses, loss used]
    const ST=[[0,3,1.7,2,1,0],[3.15,4,2.2,3,1,0],[6.65,5,1.7,3,2,.5],[9.75,4,2.2,3,1,0],[10.75,3,1.7,2,1,0]];
    const typed=(u,a,b,s)=>u>=a&&u<b?s.slice(0,Math.ceil(s.length*win(u,a,a+.45))):'';
    return t=>{const u=STILL?0:t%12,s=8+Math.floor(STILL?0:t),st=ST.filter(x=>u>=x[0]).pop();
      put(R('ses'),s<60?s+'s':Math.floor(s/60)+'m '+(s%60)+'s');put(R('brk'),'1h '+(29-Math.floor((STILL?0:t)/60)%29)+'m');
      put(R('n'),st[1]+' trades');put(R('sol'),'+'+st[2].toFixed(2)+' SOL');put(R('wl'),st[3]+'W / '+st[4]+'L');put(R('score'),'+'+st[2].toFixed(2)+'/3 · '+st[1]+'t');
      put(R('bar'),(st[5]/3*100*(u>=6.65?out3(win(u,6.65,7.1)):1)).toFixed(1)+'%','width');
      const amt=typed(u,2.2,3.15,'0.5')||typed(u,5.7,6.65,'0.5'),note=typed(u,5.95,6.65,'chased it');
      put(R('amt'),amt||'0.5');put(R('amt'),'d-in'+(amt?' on':''),'cls');put(R('note'),note||'Note (optional)');put(R('note'),'d-in'+(note?' on':''),'cls');
      put(R('win'),'d-btn d-win'+(u>=3&&u<3.15?' press':''),'cls');put(R('lose'),'d-btn d-lose'+(u>=6.5&&u<6.65?' press':''),'cls');
      put(R('undo'),(u>=9.6&&u<9.95)||(u>=10.6&&u<10.95)?'rotate(-40deg)':'none','transform');
      const happy=u>=3.15&&u<5.4,nerv=u>=6.65&&u<9.4;
      look(R,'m',happy?'happy':nerv?'nervous':'idle',happy?'happy':nerv?'wide':blink(t)&&!STILL?'blink':'open');
      put(R('say'),happy?'Nice one.':nerv?'Easy now.':'Watching the market.')}}};

// ---------- the chat: a link goes in, Pip reads the site, the report comes in line by line (a 15 s loop)
const REP=['📌 Summary: Candle Cat is a cat memecoin on Solana. The site is a meme page with a buy link, no product or roadmap.','🏷️ Category: Memecoin','🌐 Domain: registered 4 days ago · owner hidden · expires in 1 year','🔧 Infrastructure: Cloudflare · mail: no','⚠️ Flags: brand-new domain, anonymous team, no mail server'];
const URL_='https://candlecat.demo';
const CHAT={W:660,H:320,still:8,html:`<div class="ap" style="width:660px;height:320px">${bar('chat')}
  <div class="ap-side" style="top:126px">${pip('m','idle','open')}<p class="ap-say"><span data-r="say">Watching the market.</span></p></div>
  <div data-r="msgs"><span class="c-me" data-r="mine">${URL_}</span><span class="c-dots" data-r="dots"><i></i><i></i><i></i></span>
    <div class="c-rep" data-r="rep">${REP.map((l,i)=>`<p data-r="r${i}">${l}</p>`).join('')}<span class="c-r" data-r="rr">Report</span></div></div>
  <i class="c-div"></i><span class="c-new">New conversation</span><span class="c-ta" data-r="ta">Ask Pip…</span><span class="c-send" data-r="send">Send</span></div>`,
  init(R){return t=>{const u=STILL?8:t%15;
    const n=u>=.5&&u<1.5?Math.ceil(URL_.length*win(u,.5,1.35)):0;put(R('ta'),n?URL_.slice(0,n):'Ask Pip…');put(R('ta'),'c-ta'+(n?' on':''),'cls');
    put(R('send'),'c-send'+(u>=1.45&&u<1.6?' press':''),'cls');
    const me=win(u,1.6,1.95);put(R('mine'),me?'1':'0','opacity');put(R('mine'),`scale(${(.85+.15*back(me)).toFixed(3)}) translateX(${((1-out3(me))*14).toFixed(1)}px)`,'transform');
    put(R('dots'),u>=2&&u<3.6?'1':'0','opacity');
    put(R('rep'),win(u,3.6,3.8).toFixed(3),'opacity');
    REP.forEach((_,i)=>{const a=win(u,3.7+i*.35,3.95+i*.35);put(R('r'+i),a.toFixed(3),'opacity');put(R('r'+i),`translateY(${((1-out3(a))*5).toFixed(1)}px)`,'transform')});
    put(R('rr'),win(u,5.5,5.8).toFixed(3),'opacity');
    put(R('msgs'),(1-win(u,13.6,14.3)).toFixed(3),'opacity');
    const read=u>=1.8&&u<5.45,warn=u>=5.45&&u<14.3;
    look(R,'m',read?'curious':warn?'worried':'idle',blink(t)&&!STILL?'blink':'open');
    put(R('say'),read?'Reading candlecat.demo…':warn?'Careful with this one.':'Watching the market.')}}};

// ---------- the closet: Pip tries the hats on one by one (1.3 s each) and wears every fourth
const HATS=[['None',''],['Cap','cap'],['Crown','crown'],['Party hat','party'],['Headphones','headphones'],['Top hat','tophat'],['Cowboy','cowboy'],['Beanie','beanie'],['Halo','halo'],['Horns','horns'],['Wizard','wizard'],['Viking','viking'],['Bow','bow'],['Chef','chef'],['Pirate','pirate'],['Santa','santa']];
const CLOSET={W:880,H:640,still:0,html:`<div class="ap" style="width:880px;height:640px;box-shadow:none">
  <span class="k-icon">${I.closet}</span><b class="k-title">Closet</b><span class="k-tools">${I.gear}<span class="bx">${I.closet}</span><i class="sep"></i>${I.x}</span>
  <p class="k-hint">Hover to try on. Click to wear.</p>
  <div class="k-tabs"><span class="on">Hats <em>37</em></span><span>Faces <em>36</em></span><span>Colours <em>24</em></span><span>Costumes <em>16</em></span><span>Island <em>18</em></span></div>
  <div class="k-prev">${pip('m','idle','open','k-big','crown')}</div>
  <div class="k-tbl"><div class="on">Hat<b data-r="hat">Crown</b></div><div>Face<b>None</b></div><div>Colour<b>Mint</b></div><div>Costume<b>Pip</b></div><div>Island<b>Classic</b></div></div>
  <p class="k-foot">${I.gear}Seasonal looks and more in Settings</p>
  <div class="k-grid">${HATS.map(([n,h],i)=>`<div class="k-tile" data-r="t${i}"><div class="im">${pip('t'+i,'idle','open','',h)}</div><p>${n}</p><span class="k-chk">${I.check}</span></div>`).join('')}</div></div>`,
  init(R){const N=12;
    return t=>{const s=STILL?0:Math.floor(t/1.3),ph=STILL?1:t-s*1.3,hov=(2+s)%N;
      // the hat worn: crown, then every fourth tile tried is clicked half a second after the pointer reaches it
      let worn=2;for(let j=3;j<=s;j+=4)if(j<s||ph>=.5)worn=(2+j)%N;
      for(let i=0;i<HATS.length;i++)put(R('t'+i),'k-tile'+(i===hov&&!STILL?' hov':'')+(i===worn?' on':'')+(i===hov&&s%4===3&&ph>=.42&&ph<.56?' press':''),'cls');
      const h=HATS[hov];look(R,'m','idle',blink(t)&&!STILL?'blink':'open',h[1]);put(R('hat'),h[0]);
      const pop=STILL?1:win(ph,0,.38);put(R('mh'),`translateY(${((1-out3(pop))*-10).toFixed(1)}px) scale(${(.8+.2*back(pop)).toFixed(3)})`,'transform')}}};

// ---------- mount: each panel replaces its screenshot, scaled to its frame; its clock runs while it is on screen
const DEFS={wallet:WALLET,discipline:DISC,chat:CHAT,closet:CLOSET},P=[];
const io=STILL?null:new IntersectionObserver(es=>{const n=performance.now();for(const e of es){const p=P.find(p=>p.fig===e.target);if(!p)continue;
  if(e.isIntersecting&&!p.vis){p.vis=true;p.since=n}else if(!e.isIntersecting&&p.vis){p.vis=false;p.acc+=(n-p.since)/1000}}tick()},{rootMargin:'0px 0px -12% 0px'});
let raf=0;const tick=()=>{if(!raf&&!D.hidden&&P.some(p=>p.vis))raf=requestAnimationFrame(frame)};
function frame(n){raf=0;for(const p of P)if(p.vis)p.draw(p.acc+(n-p.since)/1000);tick()}
D.addEventListener('visibilitychange',()=>{const n=performance.now();for(const p of P)if(p.vis){if(D.hidden)p.acc+=(n-p.since)/1000;else p.since=n}tick()});
for(const fig of D.querySelectorAll('figure.island[data-app]')){const def=DEFS[fig.dataset.app];if(!def)continue;const img=fig.querySelector('img');
  const wrap=D.createElement('div');wrap.className='ap-wrap';wrap.setAttribute('aria-hidden','true');wrap.innerHTML=def.html;
  const store={},R=r=>r[0]==='_'?(store[r]||(store[r]={})):wrap.querySelector(`[data-r="${r}"]`);
  fig.style.aspectRatio=def.W+'/'+def.H;fig.setAttribute('role','img');if(img)fig.setAttribute('aria-label',img.alt);fig.appendChild(wrap);fig.classList.add('live');
  const fit=()=>{wrap.style.scale=String(fig.clientWidth/def.W)};new ResizeObserver(fit).observe(fig);fit();
  const p={fig,draw:def.init(R),vis:false,acc:0,since:0};P.push(p);p.draw(STILL?def.still:0);if(io)io.observe(fig)}
})();
