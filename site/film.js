// Pip's website: the film. One three.js world under the first part of the page, and the scroll is the playhead.
// Act 1, the studio: Pip, modelled from his own art (the app's body, wick and faces), turns once under a soft key and two rim
// lights. Act 2, the market: the camera pulls back and he is standing on the last candle of a chart that runs off into the
// night; a wave of light runs down the chart, it pumps (he cheers), it dumps (he worries), and the camera comes home to him.
// Everything the scroll moves is a pure function of progress, so scrolling back plays it backwards; only his breathing, his
// blinks and his eyes on the pointer run on a clock. Reduced motion and ?static show one frame and no track; without WebGL the
// poster (his 2D art) stays. Loaded after the page has painted; nothing here blocks the first frame.
import * as THREE from './vendor/three/three.module.min.js';
import {EffectComposer} from './vendor/three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from './vendor/three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from './vendor/three/addons/postprocessing/OutputPass.js';
import {Reflector} from './vendor/three/addons/objects/Reflector.js';
import {RoomEnvironment} from './vendor/three/addons/environments/RoomEnvironment.js';

const D=document,H=D.documentElement,Q=new URLSearchParams(location.search);
const CAP=Q.has('capture');                                       // the engine's capture: time drives everything, nothing live
const STILL=!CAP&&(matchMedia('(prefers-reduced-motion: reduce)').matches||Q.has('static'));
const FINE=!CAP&&matchMedia('(pointer: fine)').matches;
const cv=D.getElementById('film'),track=D.getElementById('filmTrack'),pin=D.getElementById('top'),chip=D.getElementById('filmChip'),pauseBtn=D.getElementById('pause');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ss=u=>u*u*(3-2*u),win=(x,a,b)=>clamp((x-a)/(b-a));
const inOut=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const chapters=[...D.querySelectorAll('.ch')].map(el=>({el,a:+el.dataset.from,b:+el.dataset.to,on:null,links:[...el.querySelectorAll('a,button')]}));

// ---------- the story, as progress windows (0 = the top of the page, 1 = the end of the track)
const ACT={turn:[.1,.3],reveal:[.38,.52],pump:[.56,.68],dump:[.73,.83],back:[.86,.94]};
// the camera as data: [progress, position, where it looks, field of view]. Pip stands at about (0, 4.1, 0).
const KEYS=[
  [0.00,[0.00,4.00,6.40],[0.00,3.95,0],26],
  [0.10,[0.00,4.05,5.90],[0.00,3.95,0],26],
  [0.30,[-0.70,4.45,5.40],[0.00,3.95,0],26],
  [0.38,[0.45,4.20,5.50],[0.00,3.90,0],27],
  [0.50,[4.80,6.40,12.4],[-4.0,3.00,-1.5],36],
  [0.60,[2.60,2.40,7.40],[-1.4,4.30,-0.4],32],
  [0.70,[3.40,5.60,8.80],[-0.6,4.90,0],30],
  [0.80,[-3.40,3.70,7.60],[0.00,3.30,0],30],
  [0.90,[-1.30,4.30,6.90],[0.00,3.30,0],28],
  [1.00,[0.00,3.90,7.20],[0.00,3.30,0],28]];
const curveP=new THREE.CatmullRomCurve3(KEYS.map(k=>new THREE.Vector3(...k[1])),false,'centripetal');
const curveL=new THREE.CatmullRomCurve3(KEYS.map(k=>new THREE.Vector3(...k[2])),false,'centripetal');
function keyU(p){for(let i=0;i<KEYS.length-1;i++){const a=KEYS[i][0],b=KEYS[i+1][0];if(p<=b){const f=ss(win(p,a,b));return{u:(i+f)/(KEYS.length-1),fov:lerp(KEYS[i][3],KEYS[i+1][3],f)}}}return{u:1,fov:KEYS[KEYS.length-1][3]}}

// the chart: a closed-form price per candle, so any candle can be drawn on its own
const K=44,GAP=.92,CW=.46;
const price=k=>2.55+.8*Math.sin(k*.37)+.45*Math.sin(k*.13+1)+.32*Math.sin(k*.71+.4)+.24*Math.sin(k*1.9+2)+.012*k;
// the candle under Pip: it rises on the pump and falls on the dump
const topNow=p=>3.1+1.25*ss(win(p,ACT.pump[0],ACT.pump[1]-.02))-1.85*ss(win(p,ACT.dump[0],ACT.dump[1]-.02))+.95*ss(win(p,ACT.back[0],ACT.back[1]));

async function main(){
  if(!cv)return;
  if(!CAP)await new Promise(r=>{requestAnimationFrame(()=>setTimeout(r));setTimeout(r,150)});   // let the page paint its words first: the GPU's set-up below can hold the main thread for half a second on a first visit
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})}
  catch(e){H.classList.add('no-webgl');return}
  const phone=innerWidth<=820;
  let tier=Q.has('tier')?+Q.get('tier'):phone&&!CAP?1:2;const fixed=CAP||Q.has('tier');   // 2: full, 1: no mirror, 0: lowest; ?tier= pins it (screens, tests)
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  renderer.setClearColor(0x030405,1);
  const pr=()=>CAP?1:Math.min(devicePixelRatio||1,tier===2?1.6:tier===1?1.25:.9);
  renderer.setPixelRatio(pr());

  const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x030405,.042);
  const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.3;
  const camera=new THREE.PerspectiveCamera(26,innerWidth/innerHeight,.05,160);

  // ---------- light: a soft key, two rims that carve his outline, and a low fill. The studio dims as the market lights up.
  const key=new THREE.DirectionalLight(0xfff4e8,2.4);key.position.set(-3,7,6);
  const rimL=new THREE.DirectionalLight(0xcfe9ff,2.2);rimL.position.set(-5,5,-4);
  const rimR=new THREE.DirectionalLight(0xd8ffe8,1.8);rimR.position.set(5,4,-3);
  const fill=new THREE.HemisphereLight(0x9fb4c8,0x020302,.25);
  scene.add(key,rimL,rimR,fill);
  for(const l of [key,rimL,rimR])l.target.position.set(0,4,0),scene.add(l.target);

  const tame=(m,max)=>{const prev=m.onBeforeCompile;m.customProgramCacheKey=()=>"tame"+max;m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>\ngl_FragColor.rgb=min(gl_FragColor.rgb,vec3(${max.toFixed(2)}));`)};return m};   // highlights stay highlights, never a flare the bloom spreads
  // ---------- Pip, from his art: body 72 x 82 units with 22-unit corners, a wick from y 6 to 122, one unit = 1/72
  const pip=new THREE.Group(),rig=new THREE.Group();pip.add(rig);scene.add(pip);
  const U=1/72,BW=72*U,BH=82*U,BR=22*U,BEV=.13,DEP=.3;
  const shape=(w,h,r)=>{const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-h/2);s.lineTo(a,-h/2);s.absarc(a,-b,r,-Math.PI/2,0);s.lineTo(w/2,b);
    s.absarc(a,b,r,0,Math.PI/2);s.lineTo(-a,h/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.lineTo(-w/2,-b);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);return s};
  const bodyG=new THREE.ExtrudeGeometry(shape(BW-2*BEV,BH-2*BEV,BR-BEV),{depth:DEP,bevelEnabled:true,bevelThickness:BEV*1.2,bevelSize:BEV,bevelSegments:10,curveSegments:28});
  bodyG.translate(0,0,-DEP/2);bodyG.computeVertexNormals();
  {const pos=bodyG.attributes.position,col=new Float32Array(pos.count*3),c0=new THREE.Color('#16a34a'),c1=new THREE.Color('#86efac'),c=new THREE.Color();   // the art's gradient, top to bottom
    for(let i=0;i<pos.count;i++){c.lerpColors(c0,c1,clamp((pos.getY(i)+BH/2)/BH));col.set([c.r,c.g,c.b],i*3)}bodyG.setAttribute('color',new THREE.BufferAttribute(col,3))}
  const bodyM=tame(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.38,clearcoat:.8,clearcoatRoughness:.3,specularIntensity:.6,envMapIntensity:.6}),1.15);   // his rim highlights came out 40 to 140 times white before the clamp
  const body=new THREE.Mesh(bodyG,bodyM);rig.add(body);
  const FRONT=DEP/2+BEV*1.2;
  const wick=new THREE.Mesh(new THREE.CapsuleGeometry(4*U,116*U-8*U,6,18),tame(new THREE.MeshPhysicalMaterial({color:'#15803d',roughness:.45,clearcoat:.5,clearcoatRoughness:.35}),1.1));
  wick.position.set(0,(65-64)*U,-.02);rig.add(wick);
  // the face: the mood's own SVG without its body, on the flat front; the eyes on a layer of their own so they can look around
  const faceC=D.createElement('canvas');faceC.width=576;faceC.height=656;const faceT=new THREE.CanvasTexture(faceC);faceT.colorSpace=THREE.SRGBColorSpace;faceT.anisotropy=4;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(BW,BH),new THREE.MeshStandardMaterial({map:faceT,transparent:true,roughness:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  face.position.z=FRONT+.002;rig.add(face);
  const eyeC=D.createElement('canvas');eyeC.width=448;eyeC.height=272;const eyeT=new THREE.CanvasTexture(eyeC);eyeT.colorSpace=THREE.SRGBColorSpace;eyeT.anisotropy=4;
  const eyes=new THREE.Mesh(new THREE.PlaneGeometry(56*U,34*U),tame(new THREE.MeshPhysicalMaterial({map:eyeT,transparent:true,roughness:.2,clearcoat:1,clearcoatRoughness:.15,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),1.3));
  eyes.position.set(0,(65-59)*U,FRONT+.004);rig.add(eyes);
  const svgImg=(txt,vb,w,h)=>new Promise(r=>{const s=txt.replace(/viewBox="[^"]*"/,`viewBox="${vb}"`).replace(/width="\d+"/,`width="${w}"`).replace(/height="\d+"/,`height="${h}"`);
    const i=new Image(),u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));i.onload=()=>{URL.revokeObjectURL(u);r(i)};i.onerror=()=>r(null);i.src=u});
  const FACES={},EYES={};
  async function loadFace(m){if(FACES[m]!==undefined)return FACES[m];const t=await (await fetch('/mascot/'+m+'.svg')).text();
    FACES[m]=await svgImg(t.replace(/<rect[^>]*\/>/g,''),'28 24 72 82',576,656);return FACES[m]}
  async function loadEyes(e){if(EYES[e]!==undefined)return EYES[e];const t=await (await fetch('/mascot/eyes/'+e+'.svg')).text();EYES[e]=await svgImg(t,'36 42 56 34',448,272);return EYES[e]}
  const LOOKS={idle:['idle','open'],happy:['happy','happy'],celebrate:['celebrate-1','stars'],nervous:['nervous','wide'],wave:['happy','happy'],curious:['curious','open']};
  await Promise.all(Object.values(LOOKS).flatMap(([f,e])=>[loadFace(f),loadEyes(e)]).concat(loadEyes('blink')));
  let shownF='',shownE='';
  function setLook(m,blink){const [f,e0]=LOOKS[m]||LOOKS.idle,e=blink&&e0==='open'?'blink':e0;
    if(f!==shownF&&FACES[f]){shownF=f;const g=faceC.getContext('2d');g.clearRect(0,0,576,656);g.drawImage(FACES[f],0,0,576,656);faceT.needsUpdate=true}
    if(e!==shownE&&EYES[e]){shownE=e;const g=eyeC.getContext('2d');g.clearRect(0,0,448,272);g.drawImage(EYES[e],0,0,448,272);eyeT.needsUpdate=true}}
  setLook('idle',false);

  // ---------- the market: candles as two instanced meshes (bodies, wicks); colour per candle, glow per candle for the wave
  // no fireflies: one hot face on a far candle would bloom across the frame, so the candles' output is clamped before the bloom
  const glowMat=(rough)=>{const m=new THREE.MeshPhysicalMaterial({color:0x2b2f31,roughness:rough,clearcoat:.4,clearcoatRoughness:.36,specularIntensity:.5,envMapIntensity:.4,emissive:0xffffff,emissiveIntensity:.6});
    m.onBeforeCompile=sh=>{sh.vertexShader='attribute float aGlow;\nvarying float vGlow;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=aGlow;');
      sh.fragmentShader='varying float vGlow;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb*vGlow;')
        .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=min(gl_FragColor.rgb,vec3(1.1));')};return m};
  const rows=[{z:0,n:K,s:1,g:1},{z:-10,n:phone?30:52,s:1.05,g:.3},{z:-22,n:phone?0:60,s:1.15,g:.16}];  // the chart Pip stands on, and two further back for depth
  const candles=[];
  for(const row of rows){if(!row.n)continue;
    const bodyI=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),glowMat(.42),row.n),wickI=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),glowMat(.5),row.n);
    const gB=new Float32Array(row.n),gW=new Float32Array(row.n);bodyI.geometry.setAttribute('aGlow',new THREE.InstancedBufferAttribute(gB,1));wickI.geometry.setAttribute('aGlow',new THREE.InstancedBufferAttribute(gW,1));
    scene.add(bodyI,wickI);candles.push({row,bodyI,wickI,gB,gW})}
  const M4=new THREE.Matrix4(),Qn=new THREE.Quaternion(),V=new THREE.Vector3(),Sc=new THREE.Vector3(),C=new THREE.Color(),GREEN=new THREE.Color('#34d399'),RED=new THREE.Color('#f4505e');
  function placeCandles(p){
    const wave=win(p,ACT.reveal[0],ACT.reveal[1])*(K+30),studio=1-ss(win(p,ACT.reveal[0]-.02,ACT.reveal[0]+.06)),flip=ss(win(p,ACT.dump[0],ACT.dump[0]+.02));
    for(const c of candles){const {row}=c;
      for(let i=0;i<row.n;i++){const k=-i,o=row.z?price(k*1.7+row.z)*1.05:(i===0?1.85:price(k-1)),cl=row.z?price(k*1.7+row.z+1)*1.05:(i===0?topNow(p):price(k)),up=i===0&&!row.z?topNow(p)>=o+.9||flip<.5:cl>=o;
        const lit=row.z?ss(clamp((wave-K*.5-i*.3)/6)):ss(clamp((wave-i)/4)),grow=i===0&&!row.z?1:lit;   // the wave runs from Pip down the chart, then to the far rows
        const lo=Math.min(o,cl)*row.s,hi=Math.max(Math.max(o,cl)*row.s,lo+.12),x=(row.z?-(i-row.n*.3)*GAP*1.6:k*GAP),z=row.z+(row.z?Math.sin(i*.5)*.6:0);
        V.set(x,(lo+hi)/2,z);Sc.set(CW*(row.z?1.3:1)*grow,(hi-lo)*grow+1e-4,CW*(row.z?1.3:1)*grow);M4.compose(V,Qn,Sc);c.bodyI.setMatrixAt(i,M4);
        const wl=lo-.25-(i%3)*.08,wh=i===0&&!row.z?hi-.02:hi+.22+(i%4)*.06;   // the candle under him has no upper wick: his own wick is its wickV.set(x,(wl+wh)/2,z);Sc.set(.065*grow,(wh-wl)*grow+1e-4,.065*grow);M4.compose(V,Qn,Sc);c.wickI.setMatrixAt(i,M4);
        C.copy(up?GREEN:RED);c.bodyI.setColorAt(i,C);c.wickI.setColorAt(i,C);
        const g=(i===0&&!row.z?Math.max(lit,.0):lit)*row.g*(1-studio*.85);c.gB[i]=g;c.gW[i]=g*1.5}
      c.bodyI.instanceMatrix.needsUpdate=c.wickI.instanceMatrix.needsUpdate=true;c.bodyI.instanceColor.needsUpdate=c.wickI.instanceColor.needsUpdate=true;
      c.bodyI.geometry.attributes.aGlow.needsUpdate=c.wickI.geometry.attributes.aGlow.needsUpdate=true}}

  // ---------- the floor: a dark mirror that blurs and fades with distance (full tier only), else a dark glossy plane
  let mirror=null,floor=null;
  const mirrorShader={uniforms:{color:{value:new THREE.Color(0x07090a)},tDiffuse:{value:null},textureMatrix:{value:null}},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;varying vec4 vUv;varying vec3 vW;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 uv=vUv.xy/vUv.w;vec3 r=vec3(0.);float s=.0035+h(vW.xz*3.)*.0015;
        for(int i=0;i<8;i++){float a=float(i)*.785;r+=texture2D(tDiffuse,uv+vec2(cos(a),sin(a))*s).rgb;}r/=8.;
        float d=length(vW.xz-vec2(-4.,-2.));float fade=exp(-d*.045);
        gl_FragColor=vec4(color+r*.42*fade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`};
  function makeFloor(){if(mirror){scene.remove(mirror);mirror.dispose();mirror=null}if(floor){scene.remove(floor);floor=null}
    if(tier===2){mirror=new Reflector(new THREE.PlaneGeometry(220,220),{color:0x040506,textureWidth:Math.round(innerWidth*pr()*.5),textureHeight:Math.round(innerHeight*pr()*.5),shader:mirrorShader,clipBias:.003});
      mirror.rotation.x=-Math.PI/2;scene.add(mirror)}
    else{floor=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshStandardMaterial({color:0x050607,roughness:.3,metalness:.6}));floor.rotation.x=-Math.PI/2;scene.add(floor)}}
  makeFloor();

  // ---------- dust in the air: depth you can feel when the camera moves; a closed-form drift, never stepped
  const DN=phone?260:620,dust=new Float32Array(DN*3),seed=new Float32Array(DN*3);
  for(let i=0;i<DN;i++){const r=(n)=>{const x=Math.sin(i*127.1+n*311.7)*43758.5453;return x-Math.floor(x)};seed.set([r(1)*60-48,r(2)*12+.3,r(3)*40-30],i*3)}
  const dustG=new THREE.BufferGeometry();dustG.setAttribute('position',new THREE.BufferAttribute(dust,3));
  const dustM=new THREE.PointsMaterial({color:0xbfeed2,size:.045,sizeAttenuation:true,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending});
  const dustP=new THREE.Points(dustG,dustM);dustP.frustumCulled=false;scene.add(dustP);
  function placeDust(t){for(let i=0;i<DN;i++){const b=i*3;dust[b]=seed[b]+Math.sin(t*.07+i)*.4;dust[b+1]=((seed[b+1]+t*.06*(.4+(i%5)*.15))%12.3);dust[b+2]=seed[b+2]+Math.cos(t*.05+i*1.3)*.4}dustG.attributes.position.needsUpdate=true}

  // ---------- the lens: a little barrel, aberration that grows with scroll speed, grain, a vignette
  const Lens={uniforms:{tDiffuse:{value:null},uT:{value:0},uVel:{value:0},uGrain:{value:.035},uRes:{value:new THREE.Vector2(1,1)}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uVel,uGrain;uniform vec2 uRes;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 c=vUv-.5;vec2 uv=.5+c*(1.+.035*dot(c,c))/(1.+.035*.25);
        float ca=.0007+abs(uVel)*.006;vec3 col=vec3(texture2D(tDiffuse,uv+c*ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-c*ca).b);
        col+= (h(vUv*uRes+fract(uT*7.13))-.5)*uGrain;
        col*=mix(1.,.62,smoothstep(.35,.95,length(c*vec2(1.,.82))));
        gl_FragColor=vec4(col,1.);}`};
  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.42,.4,.95);composer.addPass(bloom);
  const lens=new ShaderPass(Lens);composer.addPass(lens);composer.addPass(new OutputPass());

  // ---------- layout: on a wide screen the subject sits right of the words, on a phone above them
  let W=1,Hh=1,top0=0,len=1;
  function layout(){W=Math.max(1,pin.clientWidth);Hh=Math.max(1,pin.clientHeight);renderer.setPixelRatio(pr());renderer.setSize(W,Hh,false);composer.setPixelRatio(pr());composer.setSize(W,Hh);
    bloom.resolution.set(Math.round(W*(tier===2?.5:.33)),Math.round(Hh*(tier===2?.5:.33)));lens.uniforms.uRes.value.set(W,Hh);
    camera.aspect=W/Hh;const wide=W>820;camera.setViewOffset(W,Hh,wide?-W*.2:0,wide?0:Hh*.19,W,Hh);camera.updateProjectionMatrix();
    top0=track.offsetTop;len=Math.max(1,track.offsetHeight-Hh);if(mirror)mirror.getRenderTarget().setSize(Math.round(W*pr()*.5),Math.round(Hh*pr()*.5))}

  // ---------- one frame, from progress p and the clock t
  const live={ex:0,ey:0,tx:0,ty:0,blink:false,blinkEnd:0,nextBlink:2600,lookX:0,lookY:0};
  const head=new THREE.Vector3(),look=new THREE.Vector3();
  function moodAt(p){return p<ACT.turn[0]?'idle':p<ACT.turn[1]+.04?'happy':p<ACT.pump[0]?'curious':p<ACT.dump[0]?'celebrate':p<ACT.back[0]+.02?'nervous':'happy'}
  function frame(p,t,vel){
    const k=keyU(p),tall=camera.aspect<1;camera.position.copy(curveP.getPoint(k.u));curveL.getPoint(k.u,look);
    if(tall){look.x*=.35;look.z*=.35;camera.position.sub(look).multiplyScalar(1.25).add(look)}   // a portrait screen is narrow: keep him in it, from further back
    camera.lookAt(look);camera.fov=k.fov*(tall?1.35:1);camera.updateProjectionMatrix();
    // Pip: on his candle, a full turn in act 1, a hop on the pump, a flinch on the dump, breathing and his eyes on the pointer
    const ct=topNow(p),pumpU=win(p,ACT.pump[0]+.04,ACT.pump[1]+.02),hop=Math.abs(Math.sin(pumpU*Math.PI*3))*(1-pumpU)*.55,
      dumpU=win(p,ACT.dump[0],ACT.dump[0]+.05),flinch=Math.sin(dumpU*Math.PI)*.12;
    pip.position.set(0,ct+58*U+hop,0);
    const turn=inOut(win(p,ACT.turn[0],ACT.turn[1]))*Math.PI*2;
    live.lookX+=(live.tx*.28-live.lookX)*.06;live.lookY+=(live.ty*.12-live.lookY)*.06;
    rig.rotation.set(-live.lookY+flinch*.6,turn+live.lookX,Math.sin(t*.9)*.015-flinch*.4);
    const br=STILL?0:Math.sin(t*2.1)*.012;rig.scale.set(1-br*.5,1+br,1-br*.5);rig.position.y=br*.4;
    eyes.position.x=live.ex*.035;eyes.position.y=(65-59)*U+live.ey*.025;
    setLook(moodAt(p),CAP?(t%3.7)>3.57:!STILL&&live.blink);
    // light: the studio dims as the market lights up; the dump turns the key a little red
    const studio=1-ss(win(p,ACT.reveal[0],ACT.reveal[1]));key.intensity=lerp(.9,2.0,studio);rimL.intensity=lerp(1.3,2.2,studio);rimR.intensity=lerp(1.1,1.8,studio);
    key.color.setRGB(1,lerp(.96,.72,ss(win(p,ACT.dump[0],ACT.dump[1]))*(1-win(p,.9,1))),lerp(.91,.7,ss(win(p,ACT.dump[0],ACT.dump[1]))*(1-win(p,.9,1))));
    scene.environmentIntensity=lerp(.18,.3,studio);
    placeCandles(p);placeDust(t);
    lens.uniforms.uT.value=STILL?0:t;lens.uniforms.uVel.value=vel;
    composer.render();
    // the alert chip hangs over his head on the pump and the dump (DOM, so it stays sharp and readable)
    if(chip){const up=p>ACT.pump[0]+.03&&p<ACT.pump[1]+.04,dn=p>ACT.dump[0]+.01&&p<ACT.dump[1]+.05,o=up?Math.min(win(p,ACT.pump[0]+.03,ACT.pump[0]+.05),1-win(p,ACT.pump[1]+.02,ACT.pump[1]+.04)):dn?Math.min(win(p,ACT.dump[0]+.01,ACT.dump[0]+.03),1-win(p,ACT.dump[1]+.03,ACT.dump[1]+.05)):0;
      if(o>0){head.set(0,pip.position.y+.95,0).project(camera);const x=(head.x*.5+.5)*W,y=(-head.y*.5+.5)*Hh;
        if(chip.dataset.k!==(up?'u':'d')){chip.dataset.k=up?'u':'d';chip.classList.toggle('dn',!up);chip.querySelector('s').textContent=up?'ALERT · 5 MIN':'ALERT · 24 H';
          chip.querySelector('b').textContent=up?'CANDLE +34.2% in 5 min':'WICK −18.3% in 24 h';chip.querySelector('span').textContent=up?'MC $5.6M · liq $183K':'MC $919K · liq $96K'}
        chip.style.opacity=o.toFixed(3);chip.style.transform=`translate(${clamp(x-chip.offsetWidth/2,12,W-12-chip.offsetWidth).toFixed(1)}px,${Math.max(CAP?24:84,y-chip.offsetHeight-14).toFixed(1)}px) scale(${lerp(.9,1,o).toFixed(3)})`;chip.style.visibility='visible'}
      else chip.style.visibility='hidden'}}

  // ---------- the words: each chapter has a window of progress; it fades and rises in over 3 % and leaves the same way
  function paintChapters(p){const f=.03;
    for(const c of chapters){let o=Math.min((p-(c.a-f))/f,((c.b+f)-p)/f);if(c.a<=0&&p<=c.b)o=Math.min(1,((c.b+f)-p)/f);if(c.b>=1&&p>=c.a)o=Math.min(1,(p-(c.a-f))/f);
      o=clamp(o);c.el.style.opacity=o.toFixed(3);c.el.style.translate=`0 ${((1-o)*22).toFixed(1)}px`;const on=o>.6;
      if(on!==c.on){c.on=on;c.el.classList.toggle('on',on);for(const l of c.links)l.tabIndex=on?0:-1}}}   // the words stay readable to a screen reader; only the links leave the tab order

  // ---------- adaptive quality: two slow windows drop a tier; it never climbs back mid-visit (no flicker of detail)
  let acc=0,frames=0,slow=0;
  function measure(dt){acc+=dt;frames++;if(acc<1.2)return;const ms=acc/frames*1000;acc=0;frames=0;
    if(!fixed&&ms>24&&tier>0){if(++slow>=2){tier--;slow=0;makeFloor();layout()}}else slow=0}

  layout();
  if(Q.has('debug'))window.__film={THREE,scene,renderer,composer,bloom,lens,camera,key,rimL,rimR,fill,getMirror:()=>mirror,dustP,candles,pip,bodyM};
  const S={p:0,target:0,vel:0};
  const readScroll=()=>{S.target=clamp((scrollY-top0)/len)};
  function draw(t){paintChapters(S.p);frame(S.p,t,S.vel)}
  window.filmAt=p=>{S.p=S.target=p;S.vel=0;draw(4)};                 // for screens and tests: draw any moment
  if(CAP){window.renderAt=t=>{if(pin.clientWidth!==W||pin.clientHeight!==Hh)layout();S.p=clamp(t/FILM.DUR);S.vel=0;draw(t)};
    window.renderAt(0);H.classList.add('film-on');return}
  if(STILL){H.classList.add('film-still');S.p=0;draw(0);H.classList.add('film-on');addEventListener('resize',()=>{layout();draw(0)});return}
  addEventListener('resize',()=>{layout();readScroll();wake()});
  // compile the shaders off the main thread before the first frame: the page keeps moving while the GPU works (a first visit spent 0.9 s frozen here)
  if(renderer.compileAsync){try{for(const t of [composer.readBuffer,mirror&&mirror.getRenderTarget()]){if(!t)continue;renderer.setRenderTarget(t);await renderer.compileAsync(scene,camera)}}catch(e){}renderer.setRenderTarget(null)}
  readScroll();S.p=S.target;draw(0);H.classList.add('film-on');        // the first frame is drawn now, not on the first animation frame (a background tab may never run one)
  addEventListener('scroll',readScroll,{passive:true});
  if(FINE)addEventListener('pointermove',e=>{live.tx=e.clientX/W*2-1;live.ty=e.clientY/Hh*2-1;live.ex=clamp((e.clientX/W-(W>820?.67:.5))*2.2,-1,1);live.ey=clamp(-(e.clientY/Hh-.42)*2.2,-1,1);wake()},{passive:true});
  // the pause button stops the clock (breathing, blinks, dust, grain); the scroll still plays the film
  let paused=false,clock=0;
  if(pauseBtn){const setBtn=()=>{pauseBtn.textContent=paused?'Play motion':'Pause motion';pauseBtn.setAttribute('aria-pressed',String(paused))};
    pauseBtn.addEventListener('click',()=>{paused=!paused;setBtn();wake()});setBtn()}
  let last=performance.now(),raf=0;
  const loop=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(!paused)clock+=dt;
    if(!paused&&now>live.nextBlink){live.blinkEnd=now+130;live.nextBlink=now+2600+Math.random()*3800}live.blink=now<live.blinkEnd;
    const prev=S.p;S.p+=(S.target-S.p)*(1-Math.exp(-dt*6));if(Math.abs(S.target-S.p)<1e-5)S.p=S.target;
    const v=dt>0?(S.p-prev)/dt:0;S.vel+=(clamp(v*3,-1,1)-S.vel)*Math.min(1,dt*8);if(Math.abs(S.vel)<1e-4)S.vel=0;
    draw(clock);measure(dt);
    const settled=paused&&S.p===S.target&&S.vel===0&&Math.abs(live.tx*.28-live.lookX)<1e-3&&Math.abs(live.ty*.12-live.lookY)<1e-3;
    raf=(!settled&&!D.hidden&&scrollY<top0+len+Hh)?requestAnimationFrame(loop):0};
  function wake(){if(!raf&&!D.hidden&&scrollY<top0+len+Hh){last=performance.now();raf=requestAnimationFrame(loop)}}
  addEventListener('scroll',wake,{passive:true});D.addEventListener('visibilitychange',wake);
  // context loss (a GPU reset, often on a reload): the stage goes back to the studio's black, never to the 2D poster, and Pip fades up again with the restored context's first frame
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();H.classList.remove('film-on')});
  cv.addEventListener('webglcontextrestored',()=>{layout();draw(clock);H.classList.add('film-on');wake()});
  wake();
}
// the engine's capture reads the same story as a 20 s film: every beat is a window of the scroll
const FILM={W:1920,H:1080,FPS:30,DUR:28};FILM.TL={open:0,turn:ACT.turn[0]*FILM.DUR,reveal:ACT.reveal[0]*FILM.DUR,pump:ACT.pump[0]*FILM.DUR,dump:ACT.dump[0]*FILM.DUR,home:.9*FILM.DUR};
if(CAP)window.FILM=FILM;
const before=window.ready;
window.filmReady=main().catch(e=>{console.warn('film',e);H.classList.add('no-webgl')});
window.ready=Promise.all([before,window.filmReady]);
