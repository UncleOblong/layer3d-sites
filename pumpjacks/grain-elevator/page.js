/* The grain elevator order page. Prices and options are in config.mjs, the words in index.html, the 3D model in model/. */
import * as C from "./config.mjs";
const $=id=>document.getElementById(id),all=s=>document.querySelectorAll(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>"$"+n.toFixed(2);
const MAIL="layer3dsask@gmail.com",PICK=$("ltext").innerHTML,RED="#b3121f",FIELDS=["t1","nm","co","em","ph","nt"],RADIOS=["ship","lmode"];
const STORE="l3d-elevator1",KEEP="l3dOrder-elevator",NOTE="Drag to turn it · we send a proof first";

function prepLogo(url){        /* drop the white background and trim the edges */
  return new Promise((res,rej)=>{const img=new Image();img.onerror=()=>rej(new Error("not a picture"));img.onload=()=>{
    const W=img.naturalWidth||300,H=img.naturalHeight||300,k=Math.min(1,900/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
    const cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");x.drawImage(img,0,0,w,h);
    const d=x.getImageData(0,0,w,h),p=d.data;let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let i=0;i<w;i++){const o=(y*w+i)*4;if(p[o]>235&&p[o+1]>235&&p[o+2]>235)p[o+3]=0;if(p[o+3]>30){x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
    if(x1<0){res({cv,ar:w/h,blank:true});return}
    x.putImageData(d,0,0);const c2=document.createElement("canvas");c2.width=x1-x0+1;c2.height=y1-y0+1;c2.getContext("2d").drawImage(cv,-x0,-y0);res({cv:c2,ar:c2.width/c2.height})};img.src=url});
}
const loadFont=()=>new Promise((res,rej)=>window.opentype?opentype.load("fonts/Anton-Regular.ttf",(e,f)=>e?rej(e):res(f)):rej(new Error("no opentype")));

export function start({font:getFont=loadFont,model=new URL("./model/elevator.bin",document.baseURI).href,viewer=()=>import("./viewer.js"),photo=s=>`img/${s}.jpg`}={}){
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DEF={t1:"",lmode:"one",ln:2,repeat:false,q:1,ship:"pickup",sk:true,nm:"",co:"",em:"",ph:"",nt:""};
  const S={...DEF};try{const o=JSON.parse(localStorage.getItem(STORE)||"{}");for(const k in DEF)if(typeof o[k]===typeof DEF[k])S[k]=o[k]}catch(e){}
  let logo=null,V=null,font=null,open=true,lastSign="",busy=false;
  $("t1").maxLength=C.MAXTEXT;
  $("looks").innerHTML=Object.entries(C.VIEWS).map(([k,v],i)=>`<button type="button" data-v="${k}" aria-pressed="${!i}">${v[0]}</button>`).join("")+'<button type="button" id="doors"></button>';
  $("photos").innerHTML=C.PHOTOS.map(([f,t])=>`<figure><img src="${photo(f)}" alt="${esc(t)}"><figcaption>${esc(t)}</figcaption></figure>`).join("");
  $("shiphint").textContent="Shipping: "+C.SHIP.map(([m,c],i,a)=>{const from=i?a[i-1][0]+1:1;return`$${c} for ${from===m?m:from+" to "+m}`}).join(", ")+". Larger orders are quoted. There's often room left in the box, so adding another item may cost little or nothing extra to ship. Ask us before you order.";
  const hasLogo=()=>!!logo||S.repeat,taxed=()=>S.sk||S.ship!=="ship";       /* a logo we already have needs no upload */
  const calc=()=>{
    const q=Math.max(1,Math.min(200,S.q|0||1)),p=C.price({q,ship:S.ship==="ship",logo:!!logo,repeat:S.repeat}),pst=taxed()?Math.round(p.goods*C.PST*100)/100:0;
    return{...p,q,pst,text:S.t1.trim().replace(/\s+/g," ").toUpperCase(),total:p.goods+pst+(p.ship||0)};
  };
  const cantPrint=t=>font?[...new Set(t)].filter(c=>c!==" "&&!font.charToGlyphIndex(c)):[];
  const logoText=()=>S.lmode==="one"?"red, like the lettering":S.ln+" colours";
  function sign(c){
    if(!V)return;const text=c.text||(hasLogo()?"":"YOUR TOWN"),k=JSON.stringify([text,logo&&logo.id,S.lmode,!!font]);if(k===lastSign)return;lastSign=k;let tex=null;
    if(logo){
      const w=1024,h=Math.max(1,Math.round(w/logo.ar)),cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");x.drawImage(logo.cv,0,0,w,h);
      if(S.lmode==="one"){const d=x.getImageData(0,0,w,h),p=d.data,n=parseInt(RED.slice(1),16);
        for(let i=0;i<p.length;i+=4){const a=p[i+3]/255*(1-.33*(p[i]+p[i+1]+p[i+2])/255);p[i]=n>>16;p[i+1]=n>>8&255;p[i+2]=n&255;p[i+3]=Math.max(0,Math.min(1,a*2.2-.25))*255}x.putImageData(d,0,0)}
      tex=V.texture(cv);
    }
    V.setSign({font,text,logo:tex,ar:logo?logo.ar:1});
  }
  const details=c=>[["Town sign",c.text||"No name"],["Logo on the sign",hasLogo()?logoText():"None"]];
  function summary(c=calc()){
    const v=s=>s.trim()||"-";
    return[C.TITLE.toUpperCase()+" ORDER","Item: "+C.TITLE+", regular size ("+money(c.each)+" each)","Town sign: "+(c.text||"No name"),
      "Logo: "+(hasLogo()?`${logo?logo.name:"ON FILE, use the one from their earlier order"}, ${logoText()}${S.repeat?" (we already have it, no design charge)":` (new, $${C.SETUP} design)`}`:"None"),
      "Quantity: "+c.q,"Delivery: "+(S.ship==="ship"?"Ship":"Pickup in Estevan"),"Estimated total: "+money(c.total)+(taxed()?" incl. PST":"")+(c.ship===null?" + shipping quote":c.ship?" incl. shipping":""),"",
      "Name: "+v(S.nm),"Company: "+v(S.co),"Email: "+v(S.em),"Phone: "+v(S.ph),"Notes: "+v(S.nt)].join("\n");
  }
  /* Netlify adds a hidden form-name input to detected forms at deploy, so its presence means orders can post */
  const live=C.LIVE,onSite=/netlify\.app$/.test(location.hostname)||!!document.querySelector('form[name="pumpjack-order"] input[name="form-name"]');
  const sendLabel=()=>live&&calc().ship===null?"Send my order":"Order and pay by card";
  function render(){
    const c=calc(),bad=cantPrint(c.text);S.q=c.q;
    for(const n of RADIOS)for(const r of all(`input[name=${n}]`))r.checked=r.value===S[n];
    for(const k of FIELDS)if($(k).value!==S[k])$(k).value=S[k];
    $("repeat").checked=S.repeat;$("sk").checked=taxed();$("sk").disabled=S.ship!=="ship";$("ln").value=S.ln;$("q").value=c.q;
    $("lfields").hidden=!hasLogo();$("lfull").hidden=S.lmode!=="full";$("many").hidden=c.q<2;
    $("c1").textContent=S.t1.length+"/"+C.MAXTEXT;$("badch").hidden=!bad.length;$("badch").textContent=bad.length?`We can't print ${bad.join(" ")} on the sign.`:"";
    $("doors").textContent=open?"Close the doors":"Open the doors";
    $("each").textContent=money(c.each);$("tot").textContent="Total "+money(c.total)+(c.ship===null?" + ship":"");
    $("totnote").textContent=`${c.q} elevator${c.q>1?"s":""}${c.setup?", logo design":""}${taxed()?", PST incl.":""}${S.ship==="ship"?c.ship===null?", shipping quoted":", shipping incl.":", pickup"}`;
    const L=[[`${C.TITLE} × ${c.q} @ ${money(c.each)}`,money(c.each*c.q)]];
    if(c.setup)L.push(["Logo design (one time)",money(c.setup)]);L.push([S.ship==="ship"?"Shipping":"Pickup in Estevan",c.ship===null?"Quote":money(c.ship)]);if(taxed())L.push(["PST 6%",money(c.pst)]);
    $("lines").innerHTML=L.map(r=>`<tr><td>${esc(r[0])}</td><td style="white-space:nowrap">${esc(r[1])}</td></tr>`).join("")+`<tr class="sum"><td>Estimated total</td><td style="white-space:nowrap">${money(c.total)}${c.ship===null?" + ship":""}</td></tr>`+details(c).map(r=>`<tr><td style="color:var(--mute)">${esc(r[0])}</td><td style="color:var(--mute)">${esc(r[1])}</td></tr>`).join("");
    if(live)$("mail").href=`mailto:${MAIL}?subject=${encodeURIComponent(`${C.TITLE} order: ${c.q}${c.text?" - "+c.text:""}`)}&body=${encodeURIComponent(summary(c)+(logo?"\n\n(Please attach your logo file to this email.)":""))}`;
    if(!busy)$("send").textContent=sendLabel();
    sign(c);
    try{localStorage.setItem(STORE,JSON.stringify(S))}catch(e){}
  }
  const goView=k=>{if(V)V.view(k);all("[data-v]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.v===k))};
  document.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b||b.disabled)return;
    if(b.dataset.v)goView(b.dataset.v);
    else if(b.id==="doors"){open=!open;if(V)V.doors(open);render()}
    else if(b.id==="qm"||b.id==="qp"){S.q+=b.id==="qp"?1:-1;render()}
  });
  document.addEventListener("input",e=>{const t=e.target;if(FIELDS.includes(t.id)){S[t.id]=t.value;render()}else if(t.id==="q"&&t.value!==""){S.q=parseInt(t.value)||1;render()}});
  document.addEventListener("change",e=>{const t=e.target;if(t.id==="repeat"||t.id==="sk")S[t.id]=t.checked;else if(RADIOS.includes(t.name))S[t.name]=t.value;else if(t.id==="ln")S.ln=+t.value;else if(t.id!=="q")return;render()});
  let logoN=0;
  $("lf").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
    r.onload=async()=>{try{const o=await prepLogo(r.result);logo={...o,id:++logoN,name:f.name,file:f};$("lthumb").src=r.result;$("lthumb").hidden=$("lclear").hidden=false;
        $("ltext").innerHTML=`<b>${esc(f.name)}</b><br><span class="hint">${o.blank?"This logo is all white, so the preview can't show it. We'll still use it. ":""}Tap to change</span>`;render()}
      catch(x){logo=null;$("lf").value="";$("lthumb").hidden=$("lclear").hidden=true;$("ltext").textContent="That file didn't open as a picture. Try a PNG, JPG or SVG.";render()}};
    r.readAsDataURL(f)};
  $("lclear").onclick=()=>{logo=null;$("lf").value="";$("lthumb").hidden=$("lclear").hidden=true;$("ltext").innerHTML=PICK;render()};
  $("copy").onclick=async()=>{try{await navigator.clipboard.writeText(summary());$("msg").textContent=`Copied. Paste it into an email to ${MAIL} or a Facebook message.`}catch(e){$("msg").textContent="Couldn't copy automatically. Select the order above and copy it by hand."}};
  $("of").onsubmit=e=>e.preventDefault();
  if(!live){$("draft").hidden=$("send").hidden=false;$("mail").hidden=$("copy").hidden=$("send").disabled=true;$("msg").textContent="Ordering is turned off on this draft."}
  else if(onSite){$("send").hidden=false;$("mail").hidden=true;$("msg").textContent="You'll pay securely by card through Square, and Square emails your receipt. If shipping needs a quote, we email you the total first. We also email a proof of your sign before anything prints."}
  else $("msg").innerHTML=`Orders go to <b>${MAIL}</b>. If the email button doesn't open your mail app, copy the details and send them there or through Facebook Messenger.`;

  function thanks(rec,paid){
    const h="style=\"font:800 28px 'Barlow Condensed',sans-serif;margin:0 0 6px\"",end=`<li>${paid?"We'll email a proof of your sign. Once you approve it, we print":"Once it's paid, we print"} and assemble your elevator.</li><li>Then it's ready to pick up in Estevan or we ship it to you.</li>`;
    document.querySelector(".ticket h2").textContent=paid?"Order paid":"Order received";
    document.querySelector(".ticket .tgrid").innerHTML=`<div><h3 ${h}>Thanks, ${esc(rec.name.split(" ")[0])}! ${paid?"Your order is paid.":"Your order is in."}</h3><p style="margin:0 0 12px">Order number <b style="white-space:nowrap">${esc(rec.ref)}</b>. Keep it handy if you get in touch.</p><table><tbody>${paid?rec.rows.replace("Estimated total","Total paid"):rec.rows}</tbody></table></div><div><h3 ${h}>What happens next</h3><ol style="padding-left:20px;margin:0 0 12px;display:grid;gap:8px">${paid?`<li>Square has emailed your receipt to <b>${esc(rec.email)}</b>.</li>`:`<li>We'll email a proof of your sign to <b>${esc(rec.email)}</b>.</li><li>Along with it you'll get a Square payment link for the final price.</li>`}${end}</ol><p class="hint">Questions? Email ${MAIL} and mention your order number.</p></div>`;
    document.querySelector(".ticket").scrollIntoView({block:"start"});
  }
  /* back from Square checkout */
  const paid=new URLSearchParams(location.search).get("paid");
  if(paid){let rec=null;try{rec=JSON.parse(sessionStorage.getItem(KEEP)||"null")}catch(e){}if(rec&&rec.ref===paid){try{sessionStorage.removeItem(KEEP)}catch(e){}setTimeout(()=>thanks(rec,true),300)}try{history.replaceState(null,"",location.pathname)}catch(e){}}
  $("send").onclick=async()=>{
    if(!live||busy)return;const c=calc(),stop=(m,id)=>{$("msg").textContent=m;$(id).focus()};
    if(!c.text&&!hasLogo())return stop("Type the town name for your sign.","t1");
    if(cantPrint(c.text).length)return stop("The sign has a character we can't print. Please change it.","t1");
    if(!S.nm.trim())return stop("Please add your name so we can send your proof.","nm");
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.em.trim()))return stop("Please add a valid email so we can send your proof.","em");
    busy=true;$("send").disabled=true;$("send").textContent="Sending…";
    try{
      const d=new Date(),two=n=>String(n).padStart(2,"0"),ref=`${C.REF}-${two(d.getFullYear()%100)}${two(d.getMonth()+1)}${two(d.getDate())}-${Math.random().toString(36).slice(2,6).toUpperCase()}`,sum=summary(c),fd=new FormData();
      for(const[k,v]of Object.entries({"form-name":"pumpjack-order",order_ref:ref,"bot-field":"",name:S.nm.trim(),company:S.co.trim(),email:S.em.trim(),phone:S.ph.trim(),order:sum,notes:S.nt.trim(),nameplate_text:c.text}))fd.append(k,v);
      if(logo)fd.append("logo",logo.file,logo.name);
      if(c.text&&font)try{const{addPrintFiles}=await import("../print/attach.mjs");await addPrintFiles(fd,ref,{font,text:c.text,product:"grain-elevator",plate:"#FFFFFF",ink:RED,logo:logo?logo.ar:0,logoFile:logo&&logo.file})}catch(e){}
      const r=await fetch("/",{method:"POST",body:fd});if(!r.ok)throw new Error(r.status);
      const rec={ref,rows:$("lines").innerHTML,name:S.nm.trim(),email:S.em.trim()};let url=null;
      /* then hand over to Square checkout; the price is worked out again on the server. A shipping quote goes in unpaid. */
      if(c.ship!==null)try{
        const p=await fetch("/.netlify/functions/checkout-elevator",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ref,name:rec.name,email:rec.email,sub:Math.round((c.goods+c.ship)*100),q:c.q,ship:S.ship,sk:taxed(),logo:!!logo,repeat:S.repeat,summary:sum})}),j=await p.json().catch(()=>({}));
        if(p.ok)url=j.url||null;else console.warn("Checkout unavailable",p.status,j);
      }catch(e){console.warn("Checkout unavailable",e)}
      if(url){try{sessionStorage.setItem(KEEP,JSON.stringify(rec))}catch(e){}location.href=url;return}
      thanks(rec,false);
    }catch(e){busy=false;$("send").disabled=false;$("send").textContent=sendLabel();$("copy").hidden=false;$("msg").textContent=`That didn't go through. Please try again, or use Copy order details and email ${MAIL}.`}
  };
  render();
  getFont().then(f=>{font=f;render()}).catch(()=>{});
  /* the 3D preview loads last; if it can't run, the picture stays up and ordering still works */
  (async()=>{try{
    const views=Object.fromEntries(Object.entries(C.VIEWS).map(([k,v])=>[k,v[1]]));
    V=await(await viewer()).createViewer($("pv"),{url:model,views,start:"angle",reduced:reduce});
    V.doors(open);render();$("vnote").textContent=NOTE;requestAnimationFrame(()=>requestAnimationFrame(()=>$("view").classList.add("on")));
  }catch(e){console.warn("3D preview unavailable",e);$("doors").hidden=true;$("vnote").textContent="Picture only: this browser can't show the 3D preview."}})();
}
