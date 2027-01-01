/* Copy of ../checkout/_common.mjs; the only change is that Square returns buyers to the page they ordered from (path). Env vars set in Netlify: SQUARE_ACCESS_TOKEN (required),
   SQUARE_LOCATION_ID (default Layer3D Estevan), SQUARE_PST_TAX_ID (default Saskatchewan PST), SQUARE_ENV=sandbox for testing. */
import {randomUUID} from "node:crypto";
const LOC=process.env.SQUARE_LOCATION_ID||"L24AGQBW9RBHA";
const PST=process.env.SQUARE_PST_TAX_ID||"OGHSATTL3Y53BLOX2F4XO2HM";
const API=process.env.SQUARE_ENV==="sandbox"?"https://connect.squareupsandbox.com":"https://connect.squareup.com";
export const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json"}});
export const money=c=>({amount:Math.round(c),currency:"CAD"});
export async function readBody(req){
  if(req.method!=="POST")return null;
  try{const b=await req.json();return b&&typeof b==="object"?b:null}catch(e){return null}
}
export const clean=(v,n=200)=>String(v??"").replace(/[\u0000-\u001f]+/g," ").trim().slice(0,n);
export async function paymentLink(req,{ref,email,items,sk,ship,note,path}){
  const token=process.env.SQUARE_ACCESS_TOKEN;
  if(!token)return json({error:"not configured"},503);
  const origin=new URL(req.url).origin;
  /* PST goes on the goods only: separately listed shipping from Saskatchewan isn't taxable (Sask. IN 2023-04), so shipping lines carry noTax */
  const line_items=items.map(({noTax,...i})=>sk&&!noTax?{...i,applied_taxes:[{tax_uid:"pst"}]}:i);
  const order={location_id:LOC,reference_id:clean(ref,40),line_items};
  if(sk)order.taxes=[{uid:"pst",catalog_object_id:PST,scope:"LINE_ITEM"}];
  const body={idempotency_key:randomUUID(),order,payment_note:clean(ref+" "+note,500),
    checkout_options:{redirect_url:origin+path+"?paid="+encodeURIComponent(clean(ref,40)),ask_for_shipping_address:!!ship,merchant_support_email:"layer3dsask@gmail.com"}};
  if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email||""))body.pre_populated_data={buyer_email:clean(email,254)};
  const r=await fetch(API+"/v2/online-checkout/payment-links",{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.payment_link?.url){
    const detail=(d.errors||[]).map(e=>[e.category,e.code,e.field].filter(Boolean).join(":"));
    console.error("square error",r.status,JSON.stringify(d.errors||d));
    return json({error:"square",status:r.status,detail},502);
  }
  return json({url:d.payment_link.url});
}
/* GET health check: shows whether the function is deployed and the key is set, without revealing it */
export const health=()=>json({ok:true,configured:!!process.env.SQUARE_ACCESS_TOKEN,env:process.env.SQUARE_ENV==="sandbox"?"sandbox":"production"});
