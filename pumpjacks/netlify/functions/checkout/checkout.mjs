import {json,money,readBody,clean,paymentLink,health} from "./_common.mjs";
import {PRICES,SIZES,BUILDS,SETUP,builds,shipCost,open} from "../../../config.mjs";
/* The price always comes from config.mjs, never from the browser */
export default async req=>{
  if(req.method==="GET")return health();
  const b=await readBody(req);if(!b)return json({error:"bad request"},400);
  if(!open())return json({error:"not open"},409);
  const own=(o,k)=>typeof k==="string"&&Object.hasOwn(o,k);
  if(!own(SIZES,b.size)||!builds(b.size).includes(b.build))return json({error:"bad request"},400);
  const q=Math.max(1,Math.min(200,parseInt(b.q)||1)),ship=b.ship==="ship",shipC=ship?shipCost(b.size,q):0;
  if(shipC===null)return json({error:"shipping quote"},409);
  /* goods + shipping before PST, in cents: if the page showed something else (an old tab, say), don't take the payment */
  const setup=b.logo&&!b.repeat?SETUP:0,sub=Math.round((PRICES[b.size][b.build]*q+setup+shipC)*100);
  if(b.sub!==sub)return json({error:"price changed"},409);
  const items=[{name:`Curved beam pumpjack, ${SIZES[b.size]}, ${BUILDS[b.build].toLowerCase()}`,quantity:String(q),base_price_money:money(PRICES[b.size][b.build]*100),note:clean(b.summary,1900)}];
  if(setup)items.push({name:"Logo design (one time)",quantity:"1",base_price_money:money(SETUP*100)});
  if(ship)items.push({name:"Shipping",quantity:"1",base_price_money:money(shipC*100),noTax:true});
  return paymentLink(req,{ref:clean(b.ref,40),email:b.email,items,sk:!!b.sk||!ship/* pickup is in Estevan, so always PST */,ship,note:clean(b.name,80)});
};
