import {json,money,readBody,clean,paymentLink,health} from "./_common.mjs";
import * as C from "../../../grain-elevator/config.mjs";
/* The price always comes from config.mjs, never from the browser */
export default async req=>{
  if(req.method==="GET")return health();
  const b=await readBody(req);if(!b)return json({error:"bad request"},400);
  if(!C.LIVE)return json({error:"not open"},409);
  const q=Math.max(1,Math.min(200,parseInt(b.q)||1)),ship=b.ship==="ship",p=C.price({q,ship,logo:!!b.logo,repeat:!!b.repeat});
  if(p.ship===null)return json({error:"shipping quote"},409);
  /* goods + shipping before PST, in cents: if the page showed something else (an old tab, say), don't take the payment */
  if(b.sub!==Math.round((p.goods+p.ship)*100))return json({error:"price changed"},409);
  const items=[{name:C.TITLE,quantity:String(q),base_price_money:money(p.each*100),note:clean(b.summary,1900)}];
  if(p.setup)items.push({name:"Logo design (one time)",quantity:"1",base_price_money:money(p.setup*100)});
  if(ship)items.push({name:"Shipping",quantity:"1",base_price_money:money(p.ship*100),noTax:true});
  return paymentLink(req,{ref:clean(b.ref,40),email:b.email,items,sk:!!b.sk||!ship/* pickup is in Estevan, so always PST */,ship,note:clean(b.name,80),path:C.PATH});
};
