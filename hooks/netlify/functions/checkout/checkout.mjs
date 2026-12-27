import {json,money,readBody,clean,paymentLink,health} from "./_common.mjs";
/* Prices in cents, kept in step with the page */
const BASE=1060,TEXT=50,LOGO=100,COLOUR=50,SETUP=4000,TIERS=[[12,2500],[21,3000],[40,3500],[70,4000]];
export default async req=>{
  if(req.method==="GET")return health();
  const b=await readBody(req);if(!b)return json({error:"bad request"},400);
  const q=Math.max(1,Math.min(500,parseInt(b.q)||1));
  const hook=parseInt(b.hook)||0,tc=parseInt(b.tc)||0,lc=parseInt(b.lc)||0,ln=Math.max(2,Math.min(4,parseInt(b.ln)||2));
  const hasText=!!b.text,hasLogo=!!b.logo,full=b.lmode==="full";
  const set=new Set();
  if(hasText&&tc!==hook)set.add(tc);
  if(hasLogo&&!full&&lc!==hook)set.add(lc);
  const colours=set.size+(hasLogo&&full?ln:0);
  const logoCols=hasLogo?(full?ln:(lc!==hook?1:0)):0;
  const extra=Math.max(0,colours-(logoCols>0?1:0));
  const each=BASE+(hasText?TEXT:0)+(hasLogo?LOGO:0)+extra*COLOUR;
  const ship=b.ship==="ship";
  let shipC=0;if(ship){shipC=null;for(const[m,c]of TIERS)if(q<=m){shipC=c;break}}
  if(shipC===null)return json({error:"shipping quote"},409);
  const items=[{name:"Headrest hook (custom)",quantity:String(q),base_price_money:money(each),note:clean(b.summary,1900)}];
  if(hasLogo&&!b.repeat)items.push({name:"Logo design (one time)",quantity:"1",base_price_money:money(SETUP)});
  if(ship)items.push({name:"Shipping",quantity:"1",base_price_money:money(shipC),noTax:true});
  return paymentLink(req,{ref:clean(b.ref,40),email:b.email,items,sk:!!b.sk||!ship/* pickup is in Estevan, so always PST */,ship,note:clean(b.name,80)});
};
