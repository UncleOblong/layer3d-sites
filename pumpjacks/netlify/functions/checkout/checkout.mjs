import {json,money,readBody,clean,paymentLink,health} from "./_common.mjs";
/* Prices in cents, kept in step with the page */
const BUILDS={motor:["Desk pumpjack, assembled with motor",12500],text:["Desk pumpjack, assembled (no motor)",11500],flat:["Desk pumpjack, flat pack",8500]};
const SETUP=4000, TIERS=[[1,3000],[2,3500],[5,4000]];
export default async req=>{
  if(req.method==="GET")return health();
  const b=await readBody(req);if(!b)return json({error:"bad request"},400);
  const q=Math.max(1,Math.min(200,parseInt(b.q)||1));
  const [name,price]=BUILDS[b.build]||BUILDS.motor;
  const ship=b.ship==="ship";
  let shipC=0;if(ship){shipC=null;for(const[m,c]of TIERS)if(q<=m){shipC=c;break}}
  if(shipC===null)return json({error:"shipping quote"},409);
  const items=[{name,quantity:String(q),base_price_money:money(price),note:clean(b.summary,1900)}];
  if(b.logo&&!b.repeat)items.push({name:"Logo design (one time)",quantity:"1",base_price_money:money(SETUP)});
  if(ship)items.push({name:"Shipping",quantity:"1",base_price_money:money(shipC),noTax:true});
  return paymentLink(req,{ref:clean(b.ref,40),email:b.email,items,sk:!!b.sk||!ship/* pickup is in Estevan, so always PST */,ship,note:clean(b.name,80)});
};
