/* 3D preview for the floorhand and tricone pages. Shows the real parts (model/*.bin, from the print files).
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
export async function createViewer(canvas,{url,views,start,speed=.5,reduced=false}){
  const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=.85;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;
  const scene=new Scene(),cam=new PerspectiveCamera(24,1,20,4000);
  const pm=new PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.65;
  scene.add(new HemisphereLight(0xffffff,0x8a8f95,.35));
  const key=new DirectionalLight(0xffffff,2.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.35;key.shadow.radius=5;scene.add(key,key.target);
  const rim=new DirectionalLight(0xffffff,1.6);rim.position.set(220,190,-240);scene.add(rim);
  const floor=new Mesh(new PlaneGeometry(3000,3000),new ShadowMaterial({opacity:.3}));floor.rotation.x=-Math.PI/2;floor.position.y=-.1;floor.receiveShadow=true;scene.add(floor);
  const mat={},M_=n=>mat[n]||(mat[n]=new MeshStandardMaterial({roughness:.55,metalness:0}));
  M_("black").color.set("#1d1d1f");M_("border").color.set("#1d1d1f");Object.assign(M_("metal"),{roughness:.4,metalness:.25}).color.set("#8f9398");
  const root=new Group(),plateG=new Group();scene.add(root,plateG);
  const cache={};let M=null,want=null,G={},turn=.3,view={yaw:0,pitch:.3,zoom:1,mix:0},spot=new Vector3(),goal=null,running=!reduced,visible=true,last=0,dirty=true,plate=null;
  const set=n=>{const v=views[n];return{yaw:v[0],pitch:v[1],zoom:v[2],mix:v[3]?1:0,at:v[3]}};
  const ax=new Vector3(),v=new Vector3();
  function pose(){for(const k in M.groups){const g=M.groups[k],o=G[k];if(!o)continue;ax.fromArray(g.axis);o.quaternion.setFromAxisAngle(ax,turn);v.fromArray(g.at).applyQuaternion(o.quaternion);o.position.fromArray(g.at).sub(v)}}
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
    if(running){turn=(turn+dt*speed)%TAU;dirty=true}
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
    look(views[now][3]);layPlate();dirty=true;
  }
  /* raised lettering + logo on the name plate */
  function layPlate(){
    plateG.traverse(o=>{if(o.isMesh)o.geometry.dispose()});plateG.clear();dirty=true;if(!M||!M.plate||!plate)return;
    const{font,text,colour,logo,ar}=plate,P=M.plate,H=P.h,[cx,cy,z]=P.at;let tw=0,shapes=null,bx=0,cap=0;
    const size=H*.9/.7;
    if(text&&font){
      const path=font.getPath(text,0,0,size),sp=new ShapePath(),bb=path.getBoundingBox();
      for(const c of path.commands){if(c.type==="M")sp.moveTo(c.x,-c.y);else if(c.type==="L")sp.lineTo(c.x,-c.y);else if(c.type==="C")sp.bezierCurveTo(c.x1,-c.y1,c.x2,-c.y2,c.x,-c.y);else if(c.type==="Q")sp.quadraticCurveTo(c.x1,-c.y1,c.x,-c.y)}
      shapes=sp.toShapes();if(!shapes.length)shapes=null;tw=shapes?bb.x2-bb.x1:0;bx=bb.x1;cap=size*.7;
    }
    let lh=logo?H:0,lw=lh*(ar||1);const most=tw?P.w*.45:P.w;if(lw>most){lw=most;lh=lw/ar}
    const gap=tw&&logo?H*.25:0,room=P.w-lw-gap;
    const k=tw?Math.min(1,room/tw/.82):1,sx=tw?Math.min(k,room/tw):1,W=lw+gap+tw*sx;let x=cx-W/2;   /* squeeze a little, then shrink */
    if(logo){const m=new Mesh(new PlaneGeometry(lw,lh),new MeshStandardMaterial({map:logo,transparent:true,roughness:.55,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(x+lw/2,cy,z+.25);plateG.add(m);x+=lw+gap}
    if(shapes){M_("text").color.set(colour);const t=new Mesh(new ExtrudeGeometry(shapes,{depth:.8,bevelEnabled:false,curveSegments:6}),mat.text);t.scale.set(sx,k,1);t.position.set(x-bx*sx,cy-cap*k/2,z-.1);t.castShadow=t.receiveShadow=true;plateG.add(t)}
  }
  Object.assign(view,set(start));resize();requestAnimationFrame(tick);
  return{
    async setSize(s){want=s;cache[s]=cache[s]||loadModel(url(s));let m;try{m=await cache[s]}catch(e){delete cache[s];throw e}if(want===s&&M!==m)put(m);return m},
    setColours(c){for(const k in c)M_(k).color.set(c[k]);dirty=true},
    setPlate(p){plate=p;layPlate()},
    texture(cv){const t=new CanvasTexture(cv);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t},
    run(on){running=on&&!reduced;dirty=true},
    view(n){now=n;goal=set(n);if(M&&goal.at)look(goal.at)}
  };
}
