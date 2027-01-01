/* Adds the print files for a customer's name plate text to an order. Everything loads only when an order is sent.
   An order never waits long or fails because of this: on any trouble it goes out with the typed text alone, as before. */
const HERE=new URL("./",import.meta.url),tag=f=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=new URL(f,HERE).href;s.onload=res;s.onerror=()=>rej(new Error(f));document.head.append(s)});
let kit=null;
const load=()=>kit||(kit=Promise.all([import("./print.mjs"),tag("clipper.js"),tag("earcut.min.js")]).then(r=>r[0]).catch(e=>{kit=null;throw e}));
const settings=n=>fetch(new URL(`settings-${n}.json`,HERE)).then(r=>{if(!r.ok)throw new Error("settings");return r.json()});
/* o: {font, text, product (a key of PRODUCTS in print.mjs), plate, ink (colours), logo (width/height when a logo shares the plate), logoFile} */
export async function addPrintFiles(fd,ref,o){
  const make=async()=>{
    const P=await load(),base=ref+"_"+(o.text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"").slice(0,40)||"text"),out=[];
    const s=P.textStl(o.font,o.text,o.product,{logo:o.logo||0});if(!s)return out;
    out.push(["text_stl",new File([s.blob],base+"_letters.stl",{type:"model/stl"})]);
    if(o.plate){const r=await P.plate3mf(o.font,o.text,o.product,{plate:o.plate,ink:o.ink,logo:o.logo||0},settings);out.push(["plate_3mf",new File([r.blob],base+"_plate.3mf",{type:"model/3mf"})])}
    return out;
  };
  try{
    const files=await Promise.race([make(),new Promise((_,rej)=>setTimeout(()=>rej(new Error("slow")),8000))]);
    let size=o.logoFile?o.logoFile.size:0;
    for(const[k,f]of files)if((size+=f.size)<7.5e6)fd.append(k,f,f.name);      /* Netlify takes 8 MB an order, and the logo matters most */
  }catch(e){console.warn("No print files with this order",e)}
}
