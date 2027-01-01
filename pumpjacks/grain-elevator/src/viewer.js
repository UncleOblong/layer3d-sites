/* 3D preview for the grain elevator page. Shows the real parts (model/elevator.bin, from the print files), with the customer's town on the sign.
   Built into ../viewer.js with: npx esbuild viewer.js --bundle --format=esm --minify --outfile=../viewer.js   (needs three from npm) */
import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,BufferGeometry,BufferAttribute,MeshStandardMaterial,DirectionalLight,HemisphereLight,PMREMGenerator,
  PlaneGeometry,ShadowMaterial,ShapePath,ExtrudeGeometry,CanvasTexture,SRGBColorSpace,NeutralToneMapping,PCFShadowMap,Vector3} from "three";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
const TAU=Math.PI*2;
async function loadModel(b){                     /* a link, or the file itself in the one-page preview */
  if(typeof b==="string"){const r=await fetch(b);if(!r.ok)throw new Error("model "+r.status);b=await r.arrayBuffer()}
  const n=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
  for(const p of m.parts){
    const q=new Int16Array(b,o+p.p,p.nv*3),v=new Float32Array(q.length);for(let i=0;i<q.length;i++)v[i]=q[i]/100;
    const g=new BufferGeometry();g.setAttribute("position",new BufferAttribute(v,3));g.setAttribute("normal",new BufferAttribute(new Int8Array(b,o+p.n,p.nv*3),3,true));
    g.setIndex(new BufferAttribute(new Uint32Array(b,o+p.i,p.ni),1));p.geo=g;
  }
  return m;
}
function letters(font,text,maxW){
  const shapes=[];let x=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const ch of text){
    if(ch===" "){x+=30;continue}
    const path=font.charToGlyph(ch).getPath(x,0,100),bb=path.getBoundingBox(),sp=new ShapePath();if(bb.x2<=bb.x1)continue;
    for(const c of path.commands){if(c.type==="M")sp.moveTo(c.x,-c.y);else if(c.type==="L")sp.lineTo(c.x,-c.y);else if(c.type==="C")sp.bezierCurveTo(c.x1,-c.y1,c.x2,-c.y2,c.x,-c.y);else if(c.type==="Q")sp.quadraticCurveTo(c.x1,-c.y1,c.x,-c.y)}
    shapes.push(...sp.toShapes());x0=Math.min(x0,bb.x1);x1=Math.max(x1,bb.x2);y0=Math.min(y0,-bb.y2);y1=Math.max(y1,-bb.y1);x=bb.x2+6;
  }
  if(!shapes.length)return{shapes,w:0,sx:1,sy:1,x0:0,y0:0,y1:0};
  let sy=8.2/(y1-y0),f=Math.min(1,maxW/((x1-x0)*sy));if(f<.8){sy*=f/.8;f=.8}        /* squeeze to 80%, then shrink */
  return{shapes,x0,y0,y1,sx:sy*f,sy,w:(x1-x0)*sy*f};
}
export async function createViewer(canvas,{url,views,start,reduced=false}){
  const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=.85;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;
  const scene=new Scene(),cam=new PerspectiveCamera(24,1,20,4000);
  const pm=new PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.65;
  scene.add(new HemisphereLight(0xffffff,0x8a8f95,.35));
  const key=new DirectionalLight(0xffffff,1.7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.35;key.shadow.radius=5;scene.add(key,key.target);
  const rim=new DirectionalLight(0xffffff,1.6);rim.position.set(220,190,-240);scene.add(rim);
  const floor=new Mesh(new PlaneGeometry(3000,3000),new ShadowMaterial({opacity:.3}));floor.rotation.x=-Math.PI/2;floor.position.y=-.1;floor.receiveShadow=true;scene.add(floor);
  const mat={},M_=n=>mat[n]||(mat[n]=new MeshStandardMaterial({roughness:.55,metalness:0}));
  for(const[n,c]of[["white","#f4f2ec"],["groove","#b9b6ae"],["tan","#d3ad78"],["red","#b3121f"],["yellow","#f2d500"]])M_(n).color.set(c);
  const root=new Group(),plateG=new Group();scene.add(root,plateG);
  const OPEN=1.75;let M=null,G={},doors=OPEN,swing=OPEN,view={yaw:0,pitch:.3,zoom:1,mix:0},spot=new Vector3(),goal=null,visible=true,last=0,dirty=true,sign=null;
  const set=n=>{const v=views[n];return{yaw:v[0],pitch:v[1],zoom:v[2],mix:v[3]?1:0,at:v[3]}};
  const ax=new Vector3(),v=new Vector3();
  function pose(){for(const k in M.groups){const g=M.groups[k],o=G[k];if(!o)continue;ax.fromArray(g.axis);o.quaternion.setFromAxisAngle(ax,doors*g.sign);v.fromArray(g.at).applyQuaternion(o.quaternion);o.position.fromArray(g.at).sub(v)}}
  function look(a){if(a)spot.set(a[0],a[1]<=1?a[1]*M.box[1][1]:a[1],a[2])}      /* a height of 1 or less is a share of the model's height */
  function frameCam(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;cam.aspect=w/h;cam.updateProjectionMatrix();
    const[a,b]=M.box,c=new Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),tan=Math.tan(cam.fov*Math.PI/360),cy=Math.cos(view.yaw),sy=Math.sin(view.yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch);
    const f=new Vector3(sy*cp,sp,cy*cp),rt=new Vector3(cy,0,-sy),up=new Vector3().crossVectors(f,rt);let D=0;
    for(const X of[a[0],b[0]])for(const Y of[a[1],b[1]])for(const Z of[a[2],b[2]]){v.set(X,Y,Z).sub(c);const z=v.dot(f);D=Math.max(D,z+Math.abs(v.dot(up))/tan,z+Math.abs(v.dot(rt))/(tan*cam.aspect))}
    c.lerp(spot,view.mix);D*=1.04*view.zoom;cam.position.copy(c).addScaledVector(f,D);cam.lookAt(c);
  }
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);dirty=true}
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting});io.observe(canvas);
  function tick(t){
    requestAnimationFrame(tick);const dt=Math.min(.05,(t-last)/1000);last=t;if(!visible||!M)return;
    if(goal){const k=reduced?1:1-Math.exp(-dt*7);let d=(goal.yaw-view.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;view.yaw+=d*k;let e=Math.abs(d);for(const n of["pitch","zoom","mix"]){const g=goal[n]-view[n];view[n]+=g*k;e+=Math.abs(g)}dirty=true;if(e<.002)goal=null}
    if(doors!==swing){const d=swing-doors,k=dt*2.2;doors=reduced||Math.abs(d)<k?swing:doors+Math.sign(d)*k;dirty=true}
    if(dirty){dirty=false;pose();frameCam();renderer.render(scene,cam)}
  }
  /* drag to turn; touch-action pan-y keeps page scrolling on phones */
  let drag=null;
  canvas.addEventListener("pointerdown",e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);goal=null});
  canvas.addEventListener("pointermove",e=>{if(!drag)return;view.yaw-=(e.clientX-drag[0])*.009;if(e.pointerType==="mouse")view.pitch=Math.max(-.02,Math.min(1.3,view.pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY];dirty=true});
  for(const n of["pointerup","pointercancel"])canvas.addEventListener(n,()=>{drag=null});
  canvas.addEventListener("keydown",e=>{const s={ArrowLeft:-.15,ArrowRight:.15}[e.key];if(s){view.yaw+=s;goal=null;dirty=true;e.preventDefault()}});
  let now=start;
  function put(m){
    root.clear();G={};M=m;
    for(const p of m.parts){const g=G[p.group]||(G[p.group]=new Group(),root.add(G[p.group]),G[p.group]),o=new Mesh(p.geo,M_(p.slot));o.castShadow=o.receiveShadow=true;g.add(o)}
    const s=Math.max(...m.box[1].map((x,i)=>x-m.box[0][i]))/250;key.position.set(-190*s,330*s,270*s);key.target.position.set(0,50*s,0);
    Object.assign(key.shadow.camera,{left:-230*s,right:230*s,top:230*s,bottom:-230*s,near:50*s,far:900*s});key.shadow.camera.updateProjectionMatrix();
    look(views[now][3]);laySign();dirty=true;
  }
  /* the name in the sign strip, laid out the same way the print files do it (source/build.py: strip + text_poly) */
  function laySign(){
    plateG.traverse(o=>{if(o.isMesh)o.geometry.dispose()});plateG.clear();dirty=true;if(!M||!sign)return;
    const{font,text,logo,ar}=sign,{w,h,at:[cx,cy,z]}=M.strip;let lw=0,lh=0;
    if(logo){lh=h*.88;lw=lh*ar;const most=text?w*.4:w-3;if(lw>most){lw=most;lh=lw/ar}}
    let t=null,tw=0;if(text&&font){t=letters(font,text,w-2.7-(lw?lw+2:0));tw=t.w}
    let x=cx-(lw+tw+(lw&&tw?2:0))/2;
    if(lw){const m=new Mesh(new PlaneGeometry(lw,lh),new MeshStandardMaterial({map:logo,transparent:true,roughness:.55,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(x+lw/2,cy,z+.08);plateG.add(m);x+=lw+2}
    if(t){const m=new Mesh(new ExtrudeGeometry(t.shapes,{depth:.12,bevelEnabled:false,curveSegments:8}),M_("red"));m.scale.set(t.sx,t.sy,1);m.position.set(x-t.x0*t.sx,cy-(t.y0+t.y1)/2*t.sy,z-.04);m.receiveShadow=true;plateG.add(m)}
  }
  Object.assign(view,set(start));resize();requestAnimationFrame(tick);
  put(await loadModel(url));
  return{
    setSign(p){sign=p;laySign()},
    texture(cv){const t=new CanvasTexture(cv);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t},
    doors(open){swing=open?OPEN:0;dirty=true},
    view(n){goal=set(n);if(goal.at)look(goal.at);now=n}
  };
}
