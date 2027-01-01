/* 3D preview for the hook page. Shows the real hook (model/hook.bin, made from the print file) and puts the customer's text and logo on the lettered side.
   Built into ../viewer.js, in this folder, with: npx esbuild viewer.js --bundle --format=esm --minify --outfile=../viewer.js   (needs three@0.170 from npm) */
import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,BufferGeometry,BufferAttribute,MeshStandardMaterial,DirectionalLight,HemisphereLight,PMREMGenerator,
  PlaneGeometry,ShadowMaterial,CanvasTexture,SRGBColorSpace,NeutralToneMapping,PCFShadowMap,RepeatWrapping,Vector3} from "three";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";

const TAU=Math.PI*2,VIEWS={front:[0,.03],angle:[-.55,.2],back:[Math.PI-.45,.16]};

async function loadModel(url){
  let b=url;                                   /* a link, or the file itself in the one-page preview */
  if(typeof url==="string"){const r=await fetch(url);if(!r.ok)throw new Error("model "+r.status);b=await r.arrayBuffer()}
  const n=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
  for(const p of m.parts){
    const q=new Int16Array(b,o+p.p,p.nv*3),v=new Float32Array(q.length),uv=new Float32Array(p.nv*2);for(let i=0;i<q.length;i++)v[i]=q[i]/100;
    for(let i=0;i<p.nv;i++){uv[i*2]=v[i*3]/GRAIN;uv[i*2+1]=v[i*3+1]/GRAIN}
    const g=new BufferGeometry();g.setAttribute("position",new BufferAttribute(v,3));g.setAttribute("normal",new BufferAttribute(new Int8Array(b,o+p.n,p.nv*3),3,true));
    g.setAttribute("uv",new BufferAttribute(uv,2));g.setIndex(new BufferAttribute(new Uint32Array(b,o+p.i,p.ni),1));p.geo=g;
  }
  return m;
}
/* the lettered side is printed on a textured plate: fine random pebble, tiles every GRAIN mm */
const GRAIN=17;
function grain(){
  const N=256,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),d=x.createImageData(N,N);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const a=Float32Array.from({length:N*N},rnd),b=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let i=0;i<N;i++){let t=0;for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)t+=a[((y+v+N)%N)*N+(i+u+N)%N];b[y*N+i]=t/25}
  for(let i=0;i<N*N;i++){const g=Math.max(0,Math.min(255,128+(b[i]-.5)*900));d.data.set([g,g,g,255],i*4)}
  x.putImageData(d,0,0);const t=new CanvasTexture(c);t.wrapS=t.wrapT=RepeatWrapping;t.anisotropy=4;return t;
}
export async function createViewer(canvas,{url,arm,reduced=false}){
  const M=await loadModel(url);
  const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=.8;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;
  const scene=new Scene(),cam=new PerspectiveCamera(24,1,50,3000);
  const pm=new PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.6;
  scene.add(new HemisphereLight(0xffffff,0x8a8f95,.3));
  const key=new DirectionalLight(0xffffff,2.1);key.position.set(-110,230,230);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.2;key.shadow.radius=5;
  Object.assign(key.shadow.camera,{left:-120,right:120,top:120,bottom:-120,near:50,far:700});scene.add(key);
  const rim=new DirectionalLight(0xffffff,1.6);rim.position.set(160,140,-200);scene.add(rim);
  const floor=new Mesh(new PlaneGeometry(1600,1600),new ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.position.y=-M.mm[1]/2-.1;floor.receiveShadow=true;scene.add(floor);

  const tex=grain(),hook=new Group(),mat={body:new MeshStandardMaterial({roughness:.5}),face:new MeshStandardMaterial({roughness:.55,bumpMap:tex,bumpScale:.6})};scene.add(hook);
  for(const p of M.parts){const o=new Mesh(p.geo,mat[p.slot]);o.castShadow=o.receiveShadow=true;hook.add(o)}
  /* lettering: a strip over the long arm, coloured or pressed in */
  const PX=24,W=arm.right-arm.left+2,H=14.2,cv=document.createElement("canvas"),bv=document.createElement("canvas");cv.width=bv.width=W*PX;cv.height=bv.height=H*PX;
  const ct=new CanvasTexture(cv),bt=new CanvasTexture(bv);ct.colorSpace=SRGBColorSpace;ct.anisotropy=bt.anisotropy=8;
  const strip=new Mesh(new PlaneGeometry(W,H),new MeshStandardMaterial({map:ct,bumpMap:bt,bumpScale:5,roughness:.55,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  strip.position.set((arm.left+arm.right)/2,-arm.mid,M.zmax+.02);strip.receiveShadow=true;strip.visible=false;hook.add(strip);

  let view={yaw:VIEWS.angle[0],pitch:VIEWS.angle[1]},goal=null,sway=!reduced,clock=0,visible=true,last=0,dirty=true;
  const v=new Vector3();
  function frameCam(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;cam.aspect=w/h;cam.updateProjectionMatrix();
    const yaw=view.yaw+(sway&&!goal?Math.sin(clock*.7)*.3:0),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch),tan=Math.tan(cam.fov*Math.PI/360);
    const f=new Vector3(sy*cp,sp,cy*cp);
    /* one distance for every angle, so it turns like an object in your hand */
    const D=1.12*Math.max(M.mm[1]/2/tan+20,M.mm[0]/2/(tan*cam.aspect)+12);
    cam.position.copy(f).multiplyScalar(D);cam.position.y-=2;v.set(0,-2,0);cam.lookAt(v);
  }
  const draw=()=>{frameCam();renderer.render(scene,cam)};
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);draw()}
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(e=>{visible=e[0].isIntersecting}).observe(canvas);
  function tick(t){
    requestAnimationFrame(tick);const dt=Math.min(.05,(t-last)/1000);last=t;if(!visible)return;
    if(goal){const k=reduced?1:1-Math.exp(-dt*7);let d=(goal.yaw-view.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;view.yaw+=d*k;view.pitch+=(goal.pitch-view.pitch)*k;dirty=true;if(Math.abs(d)+Math.abs(goal.pitch-view.pitch)<.002){Object.assign(view,goal);goal=null}}
    else if(sway){clock+=dt;dirty=true}
    if(dirty){dirty=false;draw()}
  }
  /* freeze the gentle sway where it is, so taking hold of the hook never makes it jump */
  const hold=()=>{if(sway){if(!goal)view.yaw+=Math.sin(clock*.7)*.3;sway=false}goal=null};
  /* drag to turn; touch-action pan-y keeps page scrolling on phones */
  let drag=null;
  canvas.addEventListener("pointerdown",e=>{hold();drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointermove",e=>{if(!drag)return;view.yaw-=(e.clientX-drag[0])*.009;if(e.pointerType==="mouse")view.pitch=Math.max(-.6,Math.min(1.1,view.pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY];dirty=true});
  for(const n of["pointerup","pointercancel"])canvas.addEventListener(n,()=>{drag=null});
  canvas.addEventListener("keydown",e=>{const s={ArrowLeft:-.15,ArrowRight:.15}[e.key];if(s){hold();view.yaw+=s;dirty=true;e.preventDefault()}});

  /* items come from the page's own layout, in mm: {cv,x,y,w,h,engraved}; cv is the artwork already in its colour */
  function setFace(items,hookHex){
    const a=cv.getContext("2d"),b=bv.getContext("2d");a.clearRect(0,0,cv.width,cv.height);b.globalCompositeOperation="source-over";b.fillStyle="#fff";b.fillRect(0,0,bv.width,bv.height);
    for(const i of items){
      const r=[(i.x-arm.left+1)*PX,(i.y-arm.mid+H/2)*PX,i.w*PX,i.h*PX];
      if(!i.engraved){a.drawImage(i.cv,...r);continue}
      /* pressed in: hook colour with a darker floor, light catching the lower edge, a sloped edge in the bump, and a margin so that edge can show */
      const e=.14*PX,rim=tint(i.cv,hookHex);for(let k=0;k<12;k++)a.drawImage(rim,r[0]+e*Math.cos(k*TAU/12),r[1]+e*Math.sin(k*TAU/12),r[2],r[3]);
      a.globalAlpha=dark(hookHex)?.5:.3;a.drawImage(tint(i.cv,"#fff"),r[0]+.08*PX,r[1]+.26*PX,r[2],r[3]);a.globalAlpha=1;a.drawImage(tint(i.cv,hookHex,.45),...r);
      b.globalAlpha=.22;const k0=tint(i.cv,"#000");for(const q of[1,.66,.33,0])for(let k=0;k<8;k++)b.drawImage(k0,r[0]+e*q*Math.cos(k*TAU/8),r[1]+e*q*Math.sin(k*TAU/8),r[2],r[3]);b.globalAlpha=1;
    }
    ct.needsUpdate=bt.needsUpdate=true;strip.visible=items.length>0;dirty=true;
  }
  resize();requestAnimationFrame(tick);
  return{
    setColour(c){mat.body.color.set(c);mat.face.color.set(c);dirty=true},
    setFace,
    view(n){hold();goal={yaw:VIEWS[n][0],pitch:VIEWS[n][1]}},
    still(yaw,pitch){sway=false;goal=null;Object.assign(view,{yaw,pitch});draw()}
  };
}
const dark=h=>parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5),16)*.11<70;
/* same shape in one flat colour; shade darkens it */
export function tint(src,hex,shade=0){
  const c=document.createElement("canvas");c.width=src.width;c.height=src.height;const x=c.getContext("2d");x.drawImage(src,0,0);x.globalCompositeOperation="source-in";x.fillStyle=hex;x.fillRect(0,0,c.width,c.height);
  if(shade){x.globalCompositeOperation="source-atop";x.globalAlpha=shade;x.fillStyle="#000";x.fillRect(0,0,c.width,c.height)}return c;
}
