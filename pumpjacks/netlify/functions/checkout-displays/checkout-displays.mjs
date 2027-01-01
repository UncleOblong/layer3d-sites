import {json,money,readBody,clean,paymentLink,health} from "./_common.mjs";
import * as floorhand from "../../../floorhand/config.mjs";
import * as tricone from "../../../tricone/config.mjs";
const PRODUCTS={floorhand,tricone},own=(o,k)=>typeof k==="string"&&Object.hasOwn(o,k);
/* The price always comes from the product's config.mjs, never from the browser */
export default async req=>{
  if(req.method==="GET")return health();
  const b=await readBody(req);if(!b||!own(PRODUCTS,b.product))return json({error:"bad request"},400);
  const C=PRODUCTS[b.product];
  if(!C.open())return json({error:"not open"},409);
  if(!own(C.SIZES,b.size))return json({error:"bad request"},400);
  const q=Math.max(1,Math.min(200,parseInt(b.q)||1)),ship=b.ship==="ship",shipC=ship?C.shipCost(b.size,q):0;
  if(shipC===null)return json({error:"shipping quote"},409);
  const size=C.SIZES[b.size],setup=b.logo&&!b.repeat&&size.plate!==false?C.SETUP:0;
  /* goods + shipping before PST, in cents: if the page showed something else (an old tab, say), don't take the payment */
  if(b.sub!==Math.round((size.price*q+setup+shipC)*100))return json({error:"price changed"},409);
  const items=[{name:size.label?size.label:Object.keys(C.SIZES).length>1?`${C.TITLE}, ${size.name}`:C.TITLE,quantity:String(q),base_price_money:money(size.price*100),note:clean(b.summary,1900)}];
  if(setup)items.push({name:"Logo design (one time)",quantity:"1",base_price_money:money(C.SETUP*100)});
  if(ship)items.push({name:"Shipping",quantity:"1",base_price_money:money(shipC*100),noTax:true});
  return paymentLink(req,{ref:clean(b.ref,40),email:b.email,items,sk:!!b.sk||!ship/* pickup is in Estevan, so always PST */,ship,note:clean(b.name,80),path:C.PATH});
};
