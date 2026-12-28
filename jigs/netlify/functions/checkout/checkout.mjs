/* Layer3D jigs checkout: rebuilds the ordered part from its settings with the SAME geometry core the page uses (lib/),
   prices it with lib/price.js and lib/shipping.js, then opens a Square payment link (see _common.mjs).
   The page's own total is only checked, never trusted. Products: 'cope' (pipe cope tool), 'three-cope' (three-cope jig). */
import {json,money,readBody,clean,paymentLink,health} from "./_common.mjs";
import Module from "manifold-3d";
import CopeGen from "../../../lib/copegen.js";
import MultiCopeGen from "../../../lib/multicope.js";
import L3DPrice from "../../../lib/price.js";
import L3DShip from "../../../lib/shipping.js";

const IN=25.4;
let M=null;
const engine=async()=>{if(!M){M=await Module();M.setup()}return M};
const num=(v,lo,hi,d)=>{const n=+v;return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):d};
const pick=(v,ok,d)=>ok.includes(v)?v:d;
const str=(v,n,d)=>{const s=clean(v,n);return s||d};

// Customers choose only these; everything else (fit, magnets, logo, engraving) stays at Kody's defaults in DEF.
const PRODUCTS={
  cope:{
    name:"Pipe cope marking tool (custom)",
    params(q){const D=CopeGen.DEF;return{
      bOD:num(q.bOD,0.25*IN,11*IN,D.bOD),bWall:num(q.bWall,0,2*IN,D.bWall),hOD:num(q.hOD,0.25*IN,40*IN,D.hOD),
      angle:num(q.angle,5,90,D.angle),ref:pick(q.ref,["id","od"],D.ref),
      labB:str(q.labB,12,D.labB),noteB:clean(q.noteB,12),labH:str(q.labH,12,D.labH),noteH:clean(q.noteH,12),labA:str(q.labA,10,D.labA)}},
    build(m,p){const r=CopeGen.generate(m,p);return{r,blocked:r.fit&&r.fit.H2D===false?"too big":null}}
  },
  "three-cope":{
    name:"Three-cope pipe marking jig (custom)",
    params(q){const D=MultiCopeGen.DEF;return{
      pOD:num(q.pOD,0.25*IN,11*IN,D.pOD),pWall:num(q.pWall,0,2*IN,D.pWall),qOD:num(q.qOD,0.25*IN,40*IN,D.qOD),
      bOD:num(q.bOD,0.25*IN,11*IN,D.bOD),bWall:num(q.bWall,0,2*IN,D.bWall),
      copeB:num(q.copeB,15,90,D.copeB),outlet:num(q.outlet,15,90,D.outlet),
      copeRef:pick(q.copeRef,["id","od"],D.copeRef),holeRef:pick(q.holeRef,["id","od"],D.holeRef),
      gapLow:num(q.gapLow,3,203,D.gapLow),gapHigh:num(q.gapHigh,3,203,D.gapHigh),
      line1:str(q.line1,40,D.line1),line2:str(q.line2,40,D.line2)}},
    build(m,p){const r=MultiCopeGen.generate(m,p);return{r,blocked:r.tooTall?"too long":null}}
  }
};
const BACK={cope:"/cope/","three-cope":"/three-cope/"};

export default async req=>{
  if(req.method==="GET")return health();
  const b=await readBody(req);if(!b)return json({error:"bad request"},400);
  const P=PRODUCTS[b.product];if(!P)return json({error:"bad request",message:"unknown product"},400);
  const q=Math.max(1,Math.min(50,parseInt(b.qty)||1));
  const ship=b.ship!=="pickup",sk=!!b.sk||!ship; // pickup is in Estevan, so always PST
  const params=P.params(b.params&&typeof b.params==="object"?b.params:{});
  let built;
  try{built=P.build(await engine(),params)}catch(e){console.error("build",e);return json({error:"build",message:"this combination can't be built"},409)}
  if(built.blocked)return json({error:built.blocked,message:"this one is too big to print, please contact us for a custom quote"},409);
  const d=built.r.dims;
  let shipC=0;
  if(ship){const s=L3DShip.estimate([d.x,d.y,d.z],q);if(s.quote)return json({error:"shipping quote",message:"this one needs a shipping quote, please contact us or choose pickup"},409);shipC=s.cents}
  const t=L3DPrice.orderCents({grams:built.r.grams,[b.product==="cope"?"copeOD":"threeOD"]:(b.product==="cope"?params.bOD:params.pOD)/IN,qty:q,shipCents:shipC,sk});
  // the page shows its own total: if ours is different, stop so nobody pays a price they didn't see
  if(b.total!=null&&b.total!==""&&Math.abs((+b.total)-t.total)>2)return json({error:"price",total:t.total,message:"price changed"},409);
  const items=[{name:P.name,quantity:String(q),base_price_money:money(t.each),note:clean(b.summary,1900)}];
  if(ship)items.push({name:"Shipping (Canada Post flat rate)",quantity:"1",base_price_money:money(shipC),noTax:true});
  const res=await paymentLink(req,{ref:clean(b.ref,40),email:b.email,items,sk,ship,note:clean(b.name,80),back:BACK[b.product]});
  if(res.status!==200)return res;
  const out=await res.json();
  return json({...out,total:t.total});
};
