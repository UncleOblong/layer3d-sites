/* Turns the customer's name plate text into files Layer3D can print:
   - plate3mf: the finished plate with the lettering in it, two or three colours, one Bambu Studio project file
   - textStl:  the lettering alone, flat on the bed and readable from above, to drop onto anything
   The lettering is laid out like the 3D preview (src/viewer.js, displays/src/viewer.js, grain-elevator/src/viewer.js), then kept inside the plate.
   Needs the globals ClipperLib (clipper.js) and earcut (earcut.min.js). Sizes are mm. Plate sizes come from the real print files. */
const S=1000,BLACK="#1D1D1F";
/* area: [w,h] the preview letters fill. fit: [w,h] they may never leave, centred on cy. raise: how far letters stand up (0 = flat, set into the plate, printed face down) */
export const PRODUCTS={
  "pumpjack-full":{name:"Pumpjack plate, full size",style:"bar",area:[181.6,25.4],fit:[182,23.6],plate:{w:187.325,h:25.4,t:.6}},
  "pumpjack-s64":{name:"Pumpjack plate, 1-64",style:"bar",area:[140,25.4],fit:[142,23.6],plate:{w:146.05,h:25.4,t:.6}},
  "floorhand":{name:"Floorhand name plate",style:"plain",area:[160,12],fit:[167,13.8],cy:.75,raise:.6,
    /* v2 plate: sloped top edge, wide edge up, drops into the 176 mm slot. Same numbers as floorhand-set/source/print_v1/parts.py */
    solid:[[87.45,-9.45,9.45,0],[87.75,-9.75,10.15,.4],[87.75,-9.75,11.25,1.5],[87.75,-9.75,11.25,2.4]],
    border:{w:171.5,h:17,r:1.6,line:1,t:.6}},
  "tricone-6in":{name:"Tricone 6 in name plate",style:"plain",area:[79,11],fit:[80.6,12.4],raise:.8,round:{w:84,h:15,t:3,r:1.8,ch:.6}},
  "tricone-11in":{name:"Tricone 11 in name plate",style:"plain",area:[144.83,20.17],fit:[148,23.6],raise:.8,round:{w:154,h:27.5,t:4,r:3.3,ch:1.1}},
  "grain-elevator":{name:"Grain elevator town strip",style:"strip",area:[59,10.9],fit:[60,9.9],plate:{w:61.7,h:10.9,t:1.2,face:.6}},
  "hook":{name:"Headrest hook lettering",style:"hook",area:[88,10.1],fit:[88,14],raise:.6}
};

/* ---------- 2D ---------- */
const CL=()=>globalThis.ClipperLib;
function op(type,a,b){const L=CL(),c=new L.Clipper(),o=new L.Paths(),F=L.PolyFillType.pftNonZero;c.AddPaths(a,L.PolyType.ptSubject,true);if(b&&b.length)c.AddPaths(b,L.PolyType.ptClip,true);c.Execute(L.ClipType[type],o,F,F);return o}
const union=p=>op("ctUnion",p),minus=(a,b)=>op("ctDifference",a,b);
function grow(p,d){const L=CL(),c=new L.ClipperOffset(2,.01*S),o=new L.Paths();c.AddPaths(p,L.JoinType.jtRound,L.EndType.etClosedPolygon);c.Execute(o,d*S);return o}
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>({X:Math.round(x*S),Y:Math.round(y*S)}));
const areaOf=p=>p.reduce((s,r)=>s+CL().Clipper.Area(r),0)/S/S;
const bounds=p=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const r of p)for(const q of r){x0=Math.min(x0,q.X);x1=Math.max(x1,q.X);y0=Math.min(y0,q.Y);y1=Math.max(y1,q.Y)}return[x0/S,y0/S,x1/S,y1/S]};
const map=(p,f)=>p.map(r=>r.map(q=>{const[x,y]=f(q.X/S,q.Y/S);return{X:Math.round(x*S),Y:Math.round(y*S)}}));

/* an opentype path as rings, y up */
function rings(path){
  const out=[];let r=null,x=0,y=0;const N=10,put=(a,b)=>{r.push({X:Math.round(a*S),Y:Math.round(-b*S)});x=a;y=b};
  for(const c of path.commands){
    if(c.type==="M"){r=[];out.push(r);put(c.x,c.y)}
    else if(c.type==="L")put(c.x,c.y);
    else if(c.type==="Q"){const a=x,b=y;for(let i=1;i<=N;i++){const t=i/N,u=1-t;put(u*u*a+2*u*t*c.x1+t*t*c.x,u*u*b+2*u*t*c.y1+t*t*c.y)}}
    else if(c.type==="C"){const a=x,b=y;for(let i=1;i<=N;i++){const t=i/N,u=1-t;put(u*u*u*a+3*u*u*t*c.x1+3*u*t*t*c.x2+t*t*t*c.x,u*u*u*b+3*u*u*t*c.y1+3*u*t*t*c.y2+t*t*t*c.y)}}
  }
  return out.filter(r=>r.length>2);
}
/* letters narrower than a print line, or gaps that would close up */
function thin(p,w){const o=grow(grow(p,-w/2),w/2+.01);return minus(p,o).filter(r=>Math.abs(CL().Clipper.Area(r))/S/S>.04).length}

/* the lettering where it belongs on the plate, centre of the plate at 0,0. logo: width/height of a logo that shares the plate, to leave its room free */
export function layout(font,text,key,logo=0){
  const P=PRODUCTS[key],[aw,ah]=P.area,cy0=P.cy||0;let p=[],sx=1,sy=1,lw=0,lh=0,gap=0;
  if(P.style==="strip"){
    let x=0;for(const ch of text){if(ch===" "){x+=30;continue}const g=font.charToGlyph(ch).getPath(x,0,100),b=g.getBoundingBox();if(b.x2<=b.x1)continue;p.push(...rings(g));x=b.x2+6}
  }else p=rings(font.getPath(text,0,0,P.style==="bar"?26:P.style==="hook"?14:ah*.9/.7));
  if(!p.length)return null;
  p=union(p);let[x0,y0,x1,y1]=bounds(p),tw=x1-x0;
  if(logo){lh=P.style==="bar"?21:P.style==="strip"?ah*.88:ah;lw=lh*logo;const most=aw*(P.style==="strip"?.4:.45);if(lw>most){lw=most;lh=lw/logo}gap=P.style==="bar"?5:P.style==="strip"?2:P.style==="hook"?2.5:ah*.25}
  const room=aw-lw-gap;let cap;
  if(P.style==="bar"){                                    /* underline, like the pumpjack preview */
    const z=26;p=union([...p,rect(x0-z*.06,-z*.13+.2,x0+tw+z*.06,.2)]);x0-=z*.06;tw+=z*.12;
    if(tw>room){sx=room/tw;sy=Math.max(.7,sx)}cap=[-z*.13+.2,z*.7];
  }else if(P.style==="strip"){
    sy=8.2/(y1-y0);let f=Math.min(1,room/(tw*sy));if(f<.8){sy*=f/.8;f=.8}sx=sy*f;cap=[y0,y1];
  }else if(P.style==="hook"){sx=sy=Math.max(.72,Math.min(1,room/tw));if(tw*sx>room)sx=room/tw;cap=[0,9.8]}
  else{sy=Math.min(1,room/tw/.82);sx=Math.min(sy,room/tw);cap=[0,ah*.9]}
  const left=-(lw+gap+tw*sx)/2+lw+gap,mid=(cap[0]+cap[1])/2;
  p=map(p,(x,y)=>[left+(x-x0)*sx,cy0+(y-mid)*sy]);
  /* tails and accents can reach past the plate: slide the line to the middle, then shrink it, until everything is inside */
  const[fw,fh]=P.fit;let b=bounds(p);
  if(b[3]>cy0+fh/2||b[1]<cy0-fh/2){
    const k=Math.min(1,fh/(b[3]-b[1])),bx=(b[0]+b[2])/2,by=(b[1]+b[3])/2;p=map(p,(x,y)=>[bx+(x-bx)*k,cy0+(y-by)*k]);b=bounds(p);
  }
  if(b[2]-b[0]>fw){const k=fw/(b[2]-b[0]),bx=(b[0]+b[2])/2;p=map(p,(x,y)=>[bx+(x-bx)*k,y])}
  /* a 0.4 mm nozzle needs strokes of about 0.45: fatten thin ones a little if that helps */
  let fat=0;for(const d of[.05,.1,.15]){if(!thin(p,.45))break;const q=grow(p,d);p=q;fat=d}
  p=CL().Clipper.CleanPolygons(union(p),3);b=bounds(p);
  return{paths:p,box:b,w:b[2]-b[0],h:b[3]-b[1],fat,thin:thin(p,.42)};
}

/* ---------- solids ---------- */
/* earcut, anticlockwise. It skips points that lie in a line, which would leave seams (letters share a baseline), so it gets to see them nudged by a hair.
   Triangles that come out flat hand their middle point to the neighbour instead */
function triangles(flat,holes){
  const raw=globalThis.earcut(flat.map((v,i)=>v+(i*7919%101-50)*2e-7),holes,2),X=i=>flat[2*i],Y=i=>flat[2*i+1],cr=([p,q,r])=>(X(q)-X(p))*(Y(r)-Y(p))-(Y(q)-Y(p))*(X(r)-X(p)),T=[];
  for(let i=0;i<raw.length;i+=3)T.push([raw[i],raw[i+1],raw[i+2]]);
  if(T.reduce((s,t)=>s+cr(t),0)<0)for(const t of T)t.reverse();
  const stuck=new Set();
  for(let guard=0;guard<400;guard++){
    const i=T.findIndex(t=>!stuck.has(t)&&Math.abs(cr(t))<1e-9);if(i<0)break;
    const t=T[i],len=(a,b)=>Math.hypot(X(a)-X(b),Y(a)-Y(b)),k=[0,1,2].sort((m,n)=>len(t[n],t[(n+1)%3])-len(t[m],t[(m+1)%3]))[0],a=t[k],b=t[(k+1)%3],c=t[(k+2)%3];
    const j=T.findIndex((u,n)=>n!==i&&[0,1,2].some(m=>u[m]===b&&u[(m+1)%3]===a));
    if(j<0){stuck.add(t);continue}
    const d=T[j].find(v=>v!==a&&v!==b);T[i]=[b,c,d];T[j]=[c,a,d];
  }
  return T;
}
function extrude(paths,z0,z1){
  const L=CL(),V=[],T=[],c=new L.Clipper(),t=new L.PolyTree(),F=L.PolyFillType.pftNonZero;c.StrictlySimple=true;c.AddPaths(paths,L.PolyType.ptSubject,true);c.Execute(L.ClipType.ctUnion,t,F,F);
  for(const ex of L.JS.PolyTreeToExPolygons(t)){
    if(Math.abs(L.Clipper.Area(ex.outer))/S/S<.002)continue;
    const flat=[],holes=[];let n=0;[ex.outer,...ex.holes.filter(h=>h.length>2)].forEach((r,i)=>{if(i)holes.push(n);for(const q of r){flat.push(q.X/S,q.Y/S);n++}});
    const b=V.length,up=b+n;for(const z of[z0,z1])for(let i=0;i<n;i++)V.push([flat[2*i],flat[2*i+1],z]);
    const E=new Map();
    for(const[p,q,r]of triangles(flat,holes)){
      T.push([up+p,up+q,up+r],[b+p,b+r,b+q]);for(const[u,w]of[[p,q],[q,r],[r,p]]){const k=u<w?u+","+w:w+","+u,e=E.get(k);if(e)e.n++;else E.set(k,{u,w,n:1})}}
    for(const e of E.values())if(e.n===1)T.push([b+e.u,b+e.w,up+e.w],[b+e.u,up+e.w,up+e.u]);
  }
  return{v:V,t:T};
}
/* stacked outlines with the same number of corners (convex, anticlockwise) */
function loft(levels){
  const V=levels.flat(),T=[],n=levels[0].length,top=(levels.length-1)*n;
  for(let l=0;l<levels.length-1;l++)for(let i=0;i<n;i++){const a=l*n+i,b=l*n+(i+1)%n;T.push([a,b,b+n],[a,b+n,a+n])}
  for(let i=1;i<n-1;i++)T.push([0,i+1,i],[top,top+i,top+i+1]);
  return{v:V,t:T};
}
const rounded=(w,h,r,z,N=8)=>{const o=[];[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([a,b,k])=>{for(let i=0;i<=N;i++){const t=(k+i/N)*Math.PI/2;o.push([a*(w/2-r)+r*Math.cos(t),b*(h/2-r)+r*Math.sin(t),z])}});return o};
const ring=b=>{const f=(w,h,r)=>rounded(w,h,r,0).map(([x,y])=>({X:Math.round(x*S),Y:Math.round(y*S)}));return minus([f(b.w,b.h,b.r)],[f(b.w-2*b.line,b.h-2*b.line,Math.max(.2,b.r-.4))])};

/* the coloured bodies of the finished plate, as printed */
export function bodies(font,text,key,{plate,ink,logo=0}){
  const P=PRODUCTS[key],L=layout(font,text,key,logo);if(!L)return null;const out=[];
  if(P.plate){                                            /* flat plate, letters set in, printed face down so the face is mirrored on the bed */
    const{w,h,t,face=t}=P.plate,box=[rect(-w/2,-h/2,w/2,h/2)],flip=p=>map(p,(x,y)=>[-x,y]).map(r=>r.reverse()),txt=flip(L.paths);
    out.push({name:"Plate",colour:plate,mesh:extrude(minus(box,txt),0,face)},{name:"Text",colour:ink,mesh:extrude(txt,0,face)});
    if(face<t)out.push({name:"Plate back",colour:plate,mesh:extrude(box,face,t)});
  }else{
    let top=0;
    if(P.solid){top=2.4;out.push({name:"Plate",colour:plate,mesh:loft(P.solid.map(([x,y0,y1,z])=>[[-x,y0,z],[x,y0,z],[x,y1,z],[-x,y1,z]]))})}
    if(P.round){const{w,h,t,r,ch}=P.round;top=t;out.push({name:"Plate",colour:plate,mesh:loft([rounded(w,h,r,0),rounded(w,h,r,t-ch),rounded(w-2*ch,h-2*ch,r-ch,t)])})}
    if(P.border)out.push({name:"Raised border",colour:BLACK,mesh:extrude(map(ring(P.border),(x,y)=>[x,y+P.cy]),top,top+P.border.t)});
    out.push({name:"Text",colour:ink,mesh:extrude(L.paths,top,top+P.raise)});
  }
  return{bodies:out,layout:L};
}

/* ---------- files ---------- */
const enc=s=>new TextEncoder().encode(s),x=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])).replace(/[\u0000-\u001f]/g," ");
const TAB=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[n]=c>>>0}return t})();
const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=TAB[(c^u[i])&255]^c>>>8;return~c>>>0};
async function pack(files){       /* zip, squeezed where the browser can */
  const out=[],cds=[];let off=0;
  for(const[name,text]of files){
    const n=enc(name),raw=enc(text);let d=raw,m=0;
    try{d=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());m=8}catch(e){d=raw}
    const c=crc(raw),h=new DataView(new ArrayBuffer(30)),e=new DataView(new ArrayBuffer(46));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(8,m,true);h.setUint16(12,0x21,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,raw.length,true);h.setUint16(26,n.length,true);
    e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(10,m,true);e.setUint16(14,0x21,true);e.setUint32(16,c,true);e.setUint32(20,d.length,true);e.setUint32(24,raw.length,true);e.setUint16(28,n.length,true);e.setUint32(42,off,true);
    out.push(new Uint8Array(h.buffer),n,d);cds.push(new Uint8Array(e.buffer),n);off+=30+n.length+d.length;
  }
  const size=cds.reduce((s,c)=>s+c.length,0),z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,true);z.setUint16(8,files.length,true);z.setUint16(10,files.length,true);z.setUint32(12,size,true);z.setUint32(16,off,true);
  return new Blob([...out,...cds,new Uint8Array(z.buffer)],{type:"model/3mf"});
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* settings: n => the saved H2D print settings for n filaments (settings-2.json, settings-3.json) */
export async function plate3mf(font,text,key,opts,settings){
  const B=bodies(font,text,key,opts);if(!B)return null;
  const up=h=>h.toUpperCase(),cols=[...new Set(B.bodies.map(b=>up(b.colour)))];if(cols.length<2)cols.push(cols[0]==="#FFFFFF"?BLACK:"#FFFFFF");
  const ps={...await settings(cols.length)},n=cols.length,M=[],g=(a,b)=>[.3,.59,.11].map((w,i)=>w*(rgb(b)[i]-rgb(a)[i]));
  for(let k=0;k<2;k++)for(const a of cols)for(const b of cols)M.push(a===b?"0":String(Math.floor(Math.min(600,150+.6*g(a,b).reduce((s,v)=>s+Math.abs(v),0)+Math.max(0,g(a,b).reduce((s,v)=>s+v,0))))));
  ps.filament_colour=ps.filament_multi_colour=cols;ps.flush_volumes_matrix=M;
  const id=()=>crypto.randomUUID(),I="1 0 0 0 1 0 0 0 1",name=x(`${PRODUCTS[key].name} - ${text}`).replace(/["&;]/g," ");
  const zs=B.bodies.flatMap(b=>b.mesh.v.map(v=>v[2])),mz=Math.max(...zs)/2,f=v=>+v.toFixed(4);
  const head=`<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p">\n`;
  const rel=(t,i)=>`<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n <Relationship Target="${t}" Id="${i}" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n</Relationships>`;
  const slot=b=>cols.indexOf(up(b.colour))+1,meta=(k,v)=>`<metadata key="${k}" value="${v}"/>`;
  const files=[
    ["[Content_Types].xml",`<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n</Types>`],
    ["_rels/.rels",rel("/3D/3dmodel.model","rel-1")],
    ["3D/3dmodel.model",head+` <metadata name="Application">BambuStudio-${ps.version}</metadata>\n <metadata name="BambuStudio:3mfVersion">1</metadata>\n <metadata name="Title">${name}</metadata>\n <resources>\n  <object id="1001" p:UUID="${id()}" type="model"><components>${B.bodies.map((b,i)=>`<component p:path="/3D/Objects/object_1.model" objectid="${i+1}" p:UUID="${id()}" transform="${I} 0 0 0"/>`).join("")}</components></object>\n </resources>\n <build p:UUID="${id()}">\n  <item objectid="1001" p:UUID="${id()}" transform="${I} 175 160 ${f(mz)}" printable="1"/>\n </build>\n</model>\n`],
    ["3D/_rels/3dmodel.model.rels",rel("/3D/Objects/object_1.model","rel-1")],
    ["3D/Objects/object_1.model",head+` <metadata name="BambuStudio:3mfVersion">1</metadata>\n <resources>\n${B.bodies.map((b,i)=>`<object id="${i+1}" p:UUID="${id()}" type="model"><mesh><vertices>${b.mesh.v.map(v=>`<vertex x="${f(v[0])}" y="${f(v[1])}" z="${f(v[2]-mz)}"/>`).join("")}</vertices><triangles>${b.mesh.t.map(t=>`<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join("")}</triangles></mesh></object>\n`).join("")} </resources>\n <build/>\n</model>\n`],
    ["Metadata/project_settings.config",JSON.stringify(ps,null,1)],
    ["Metadata/model_settings.config",`<?xml version="1.0" encoding="UTF-8"?>\n<config>\n <object id="1001">${meta("name",name)}${meta("extruder",1)}${meta("layer_height",.2)}${meta("enable_support",0)}\n${B.bodies.map((b,i)=>`  <part id="${i+1}" subtype="normal_part">${meta("name",b.name)}${meta("matrix","1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1")}${meta("extruder",slot(b))}</part>\n`).join("")} </object>\n <plate>${meta("plater_id",1)}${meta("plater_name","Name plate")}${meta("locked","false")}${meta("filament_map_mode","Auto For Flush")}${meta("filament_maps",cols.map(()=>1).join(" "))}<model_instance>${meta("object_id",1001)}${meta("instance_id",0)}${meta("identify_id",101)}</model_instance></plate>\n</config>\n`]
  ];
  return{blob:await pack(files),...B,colours:cols};
}
/* the letters alone, thickness t, sitting on the bed */
export function textStl(font,text,key,{logo=0,t}={}){
  const P=PRODUCTS[key],L=layout(font,text,key,logo);if(!L)return null;const m=extrude(L.paths,0,t||P.raise||P.plate.face||P.plate.t),d=new DataView(new ArrayBuffer(84+50*m.t.length));
  d.setUint32(80,m.t.length,true);
  m.t.forEach((t,i)=>{const[a,b,c]=t.map(k=>m.v[k]),u=b.map((v,j)=>v-a[j]),w=c.map((v,j)=>v-a[j]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;let o=84+50*i;for(const q of[n.map(v=>v/l),a,b,c])for(const v of q){d.setFloat32(o,v,true);o+=4}});
  return{blob:new Blob([d.buffer],{type:"model/stl"}),mesh:m,layout:L};
}
