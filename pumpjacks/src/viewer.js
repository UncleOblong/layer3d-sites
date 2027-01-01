/* 3D preview for the pumpjack page. Shows the real parts (model/*.bin, exported from the print files) and runs the real linkage.
   Built into ../viewer.js with: npx esbuild viewer.js --bundle --format=esm --minify --outfile=../viewer.js   (needs three + opentype from npm) */
import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,BufferGeometry,BufferAttribute,MeshStandardMaterial,MeshBasicMaterial,DirectionalLight,HemisphereLight,PMREMGenerator,
  PlaneGeometry,ShadowMaterial,CylinderGeometry,ShapePath,ExtrudeGeometry,CanvasTexture,SRGBColorSpace,NeutralToneMapping,PCFShadowMap,Vector3,Color} from "three";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";

const TAU=Math.PI*2,ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const VIEWS={front:[0,.05,1],angle:[.5,.16,1],gear:[-.34,.2,.58,1],back:[Math.PI+.45,.16,1]};

async function loadModel(url){
  let b=url;                                   /* a link, or the file itself in the one-page preview */
  if(typeof url==="string"){const r=await fetch(url);if(!r.ok)throw new Error("model "+r.status);b=await r.arrayBuffer()}
  const n=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
  for(const p of m.parts){
    const q=new Int16Array(b,o+p.p,p.nv*3),v=new Float32Array(q.length);for(let i=0;i<q.length;i++)v[i]=q[i]/100;
    const g=new BufferGeometry();g.setAttribute("position",new BufferAttribute(v,3));g.setAttribute("normal",new BufferAttribute(new Int8Array(b,o+p.n,p.nv*3),3,true));
    g.setIndex(new BufferAttribute(new Uint32Array(b,o+p.i,p.ni),1));p.geo=g;
  }
  return m;
}
export async function createViewer(canvas,{url,plates,reduced=false}){
  const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=.8;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;
  const scene=new Scene(),cam=new PerspectiveCamera(24,1,50,3000);
  const pm=new PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.6;
  scene.add(new HemisphereLight(0xffffff,0x8a8f95,.3));
  const key=new DirectionalLight(0xffffff,2.1);key.position.set(-150,330,300);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.35;key.shadow.radius=5;
  Object.assign(key.shadow.camera,{left:-230,right:230,top:230,bottom:-230,near:50,far:900});key.target.position.set(-40,60,20);scene.add(key,key.target);
  const rim=new DirectionalLight(0xffffff,1.6);rim.position.set(220,190,-240);scene.add(rim);
  const floor=new Mesh(new PlaneGeometry(1600,1600),new ShadowMaterial({opacity:.3}));floor.rotation.x=-Math.PI/2;floor.position.y=-27.1;floor.receiveShadow=true;scene.add(floor);
  const std=()=>new MeshStandardMaterial({roughness:.55,metalness:0});
  const mat={frame:std(),accent:std(),base:std(),black:std(),text:std(),band:new MeshStandardMaterial({color:0x26221e,roughness:.85})};
  mat.black.color.set("#1d1d1f");
  const G={static:new Group(),beam:new Group(),crank:new Group(),pitman:new Group(),plate:new Group(),band:new Group()};scene.add(...Object.values(G));
  const strands=[];for(let i=0;i<30;i++){const m=new Mesh(new CylinderGeometry(.5,.5,1,8),mat.band);m.castShadow=true;G.band.add(m);strands.push(m)}
  const cache={};let M=null,want=null,phi=1.2,view={yaw:.42,pitch:.15,zoom:1},goal=null,running=!reduced,visible=true,last=0,dirty=true,plate=null;

  function pose(){
    if(!M)return;
    const P=M.pivot,C=M.crank,pin=[C[0]+M.r*Math.cos(phi),C[1]+M.r*Math.sin(phi)];
    const R=Math.hypot(M.tail0[0]-P[0],M.tail0[1]-P[1]),dx=P[0]-pin[0],dy=P[1]-pin[1],d=Math.hypot(dx,dy);
    const a=(M.arm*M.arm-R*R+d*d)/(2*d),h=Math.sqrt(Math.max(0,M.arm*M.arm-a*a)),x=pin[0]+a*dx/d,y=pin[1]+a*dy/d;
    const T=[x-h*dy/d,y+h*dx/d];                                      /* crossbar joint, on the upper left of the pin to pivot line */
    const th=ang(P,T)-ang(P,M.tail0);
    const turn=(g,at,r,to=at)=>{g.rotation.z=r;const c=Math.cos(r),s=Math.sin(r);g.position.set(to[0]-at[0]*c+at[1]*s,to[1]-at[0]*s-at[1]*c,0)};
    turn(G.beam,P,th);turn(G.crank,C,phi-ang(C,M.pin0));turn(G.pitman,M.pin0,ang(pin,T)-ang(M.pin0,M.tail0),pin);
    /* band: anchored near the top of the head, down the face groove, then straight to the wellhead */
    let t=th+M.th0;while(t>Math.PI)t-=TAU;while(t<-Math.PI)t+=TAU;
    const r=M.band.r-.7,hi=t+.27,lo=t-.755,off=Math.max(lo,Math.min(hi,0)),pts=[];
    for(let i=0;i<=13;i++){const k=hi+(off-hi)*i/13;pts.push([P[0]+r*Math.cos(k),P[1]+r*Math.sin(k)])}
    pts.push([M.band.x,M.band.y0-6]);
    for(let s=0;s<2;s++)for(let i=0;i<14;i++){const A=pts[i],B=pts[i+1],m=strands[s*14+i],L=Math.hypot(B[0]-A[0],B[1]-A[1]);m.visible=L>.01;m.position.set((A[0]+B[0])/2,(A[1]+B[1])/2,M.band.z+(s?.8:-.8));m.scale.y=L+.3;m.rotation.z=ang(A,B)-Math.PI/2}
    strands[28].visible=strands[29].visible=false;
  }
  const v=new Vector3();
  function frameCam(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;cam.aspect=w/h;cam.updateProjectionMatrix();if(!M)return;
    const B=M.base,H=M.mm.height,c=new Vector3((B.x0+B.x1)/2,-27+H*.465,(B.z0+B.z1)/2),tan=Math.tan(cam.fov*Math.PI/360),cy=Math.cos(view.yaw),sy=Math.sin(view.yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch);
    const f=new Vector3(sy*cp,sp,cy*cp),rt=new Vector3(cy,0,-sy),up=new Vector3().crossVectors(f,rt);let D=0;
    /* frame the full size and the small one the same way, so the size difference shows */
    const K=REF||M,E=K.base,HH=K.mm.height,mid=new Vector3((E.x0+E.x1)/2,-27+HH*.465,(E.z0+E.z1)/2);
    for(const X of[E.x0,E.x1])for(const Y of[-27,HH-27])for(const Z of[E.z0-12,E.z1+12]){v.set(X,Y,Z).sub(mid);const z=v.dot(f);D=Math.max(D,z+Math.abs(v.dot(up))/tan,z+Math.abs(v.dot(rt))/(tan*cam.aspect))}
    if(M!==K)c.y=-27+HH*.465*.93;
    if(view.zoom!==1){const g=new Vector3(M.crank[0]+2,M.crank[1]+14,(B.z0+B.z1)/2);c.lerp(g,Math.min(1,(1-view.zoom)/.42))}
    D*=1.05*view.zoom;cam.position.copy(c).addScaledVector(f,D);cam.lookAt(c);
  }
  let REF=null;
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);dirty=true}
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting});io.observe(canvas);
  function tick(t){
    requestAnimationFrame(tick);const dt=Math.min(.05,(t-last)/1000);last=t;if(!visible||!M)return;
    if(goal){const k=reduced?1:1-Math.exp(-dt*7);let d=(goal.yaw-view.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;view.yaw+=d*k;view.pitch+=(goal.pitch-view.pitch)*k;view.zoom+=(goal.zoom-view.zoom)*k;dirty=true;if(Math.abs(d)+Math.abs(goal.pitch-view.pitch)+Math.abs(goal.zoom-view.zoom)<.002){Object.assign(view,goal);goal=null}}
    if(running){phi-=dt*1.5;dirty=true}
    if(dirty){dirty=false;pose();frameCam();renderer.render(scene,cam)}
  }
  /* drag to turn; touch-action pan-y keeps page scrolling on phones */
  let drag=null;
  canvas.addEventListener("pointerdown",e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);goal=null});
  canvas.addEventListener("pointermove",e=>{if(!drag)return;view.yaw-=(e.clientX-drag[0])*.009;if(e.pointerType==="mouse")view.pitch=Math.max(-.02,Math.min(1.1,view.pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY];dirty=true});
  for(const n of["pointerup","pointercancel"])canvas.addEventListener(n,()=>{drag=null});
  canvas.addEventListener("keydown",e=>{const s={ArrowLeft:-.15,ArrowRight:.15}[e.key];if(s){view.yaw+=s;goal=null;dirty=true;e.preventDefault()}});

  function put(m){
    for(const k of["static","beam","crank","pitman"])G[k].clear();
    for(const p of m.parts){const o=new Mesh(p.geo,mat[p.slot]);o.castShadow=o.receiveShadow=true;G[p.group].add(o)}
    M=m;layPlate();dirty=true;
  }
  /* raised, underlined lettering + logo on the flat side of the base */
  function layPlate(){
    G.plate.traverse(o=>{if(o.isMesh)o.geometry.dispose()});G.plate.clear();if(!M||!plate){dirty=true;return}
    const {font,text,colour,logo,ar}=plate,B=M.base,pw=plates[M.size][0],cx=(B.x0+B.x1)/2,cy=-13.6,z=B.z1;
    let size=0,tw=0,shapes=null,bx=0;
    if(text&&font){
      size=26;const path=font.getPath(text,0,0,size),sp=new ShapePath(),bb=path.getBoundingBox();
      for(const c of path.commands){if(c.type==="M")sp.moveTo(c.x,-c.y);else if(c.type==="L")sp.lineTo(c.x,-c.y);else if(c.type==="C")sp.bezierCurveTo(c.x1,-c.y1,c.x2,-c.y2,c.x,-c.y);else if(c.type==="Q")sp.quadraticCurveTo(c.x1,-c.y1,c.x,-c.y)}
      /* TrueType outlines run clockwise outside with y up, which is what ShapePath expects for solids */
      shapes=sp.toShapes();const s2=shapes.length?shapes:null;shapes=s2;tw=bb.x2-bb.x1;bx=bb.x1;
    }
    let lh=logo?21:0,lw=lh*(ar||1);const cap=tw?pw*.45:pw;if(lw>cap){lw=cap;lh=lw/ar}
    const gap=tw&&logo?5:0,room=pw-lw-gap;let sy=1,sx=1;if(tw>room){sy=Math.max(.7,room/tw);sx=room/tw}
    const W=lw+gap+tw*sx;let x=cx-W/2;
    if(logo){const m=new Mesh(new PlaneGeometry(lw,lh),new MeshStandardMaterial({map:logo,transparent:true,roughness:.55,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(x+lw/2,cy,z+.25);G.plate.add(m);x+=lw+gap}
    if(shapes){
      mat.text.color.set(colour);const g=new Group(),t=new Mesh(new ExtrudeGeometry(shapes,{depth:1.2,bevelEnabled:false,curveSegments:6}),mat.text);t.position.x=-bx;
      const u=new Mesh(barGeo(tw+size*.12,size*.13),mat.text);u.position.x=-size*.06;g.add(t,u);g.scale.set(sx,sy,1);
      const capH=size*.7,low=-size*.12;g.position.set(x,cy-(capH+low)/2*sy,z-.2);for(const o of[t,u]){o.castShadow=o.receiveShadow=true}G.plate.add(g);
    }
    dirty=true;
  }
  function barGeo(w,h){const p=new ShapePath();p.moveTo(0,.2);p.lineTo(0,-h+.2);p.lineTo(w,-h+.2);p.lineTo(w,.2);p.lineTo(0,.2);let s=p.toShapes();return new ExtrudeGeometry(s,{depth:1.2,bevelEnabled:false})}
  resize();requestAnimationFrame(tick);
  return{
    async setSize(s){want=s;if(!cache.full&&s!=="full")REF=await(cache.full=loadModel(url("full")));cache[s]=cache[s]||loadModel(url(s));const m=await cache[s];if(m.size==="full")REF=m;if(want===s&&M!==m)put(m);return m},
    setColours(c){mat.frame.color.set(c.frame);mat.accent.color.set(c.accent);mat.base.color.set(c.base);dirty=true},
    setPlate(p){plate=p;layPlate()},
    texture(cv){const t=new CanvasTexture(cv);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t},
    run(on){running=on&&!reduced;dirty=true},
    view(n){const V=VIEWS[n];goal=n==="gear"?{yaw:V[0],pitch:V[1],zoom:V[2]}:{yaw:V[0],pitch:V[1],zoom:1}},
    still(p,yaw,pitch,zoom=1){running=false;goal=null;phi=p;Object.assign(view,{yaw,pitch,zoom});pose();frameCam();renderer.render(scene,cam)}
  };
}
