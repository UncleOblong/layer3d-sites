/* The order page for the desk displays. Each product's folder holds its words (index.html), prices and options (config.mjs) and 3D model. */
const COLORS=[["Black","#1d1d1f"],["White","#efefeb"],["Grey","#8a8e93"],["Silver","#c4c7cb"],["Red","#c8202f"],["Orange","#ec6a12"],["Safety yellow","#f2c300"],["Lime green","#8cd61e"],["Light green","#5fc46a"],["Dark green","#1f6b34"],["Light blue","#5aaee8"],["Dark blue","#1b3f8f"],["Purple","#6b3fa0"],["Pink","#f06aa8"]];
const $=id=>document.getElementById(id),ci=n=>COLORS.findIndex(c=>c[0]===n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const MAIL="layer3dsask@gmail.com",TBS="Price to be set",PICK='<b>Choose a logo file</b><br><span class="hint">PNG, JPG or SVG. A logo on a white or clear background works best.</span>';
const SEND_MSG=`Orders go to <b>${MAIL}</b>. If the email button doesn't open your mail app, copy the details and send them there or through Facebook Messenger.`;

const controls=C=>{let n=0;const many=Object.keys(C.SIZES).length>1;return `
${C.ITEMS?`<div class="card"><h2>${++n}. What would you like?</h2><div class="seg" id="segItem"></div><div id="builds"></div></div>`:`<div class="card" ${many?"":"hidden"}><h2>${many?++n:0}. ${C.CHOICE}</h2><div class="seg" id="segSize"></div></div>`}
<div class="card"><h2>${++n}. Colours</h2>${C.PARTS.map(([k,h,d])=>`<div data-part="${k}"><label class="f">${h}</label><p class="hint" style="margin-top:0">${d}</p><div class="sw" data-sw="${k}"></div><div class="swname" data-nm="${k}"></div></div>`).join("")}</div>
<div class="card" data-plate><h2>${++n}. Name plate</h2><p class="hint">Your text is included in the price. Raised lettering on the plate at the front. Short names print big; long names shrink to fit.</p>
  <div class="seg"><label><input type="radio" name="tmode" value="none"> No text</label><label><input type="radio" name="tmode" value="custom"> Add text</label></div>
  <div id="tfields"><label class="f" for="t1">Your text <span class="hint" id="c1"></span></label><input type="text" id="t1" maxlength="${C.MAXTEXT}" placeholder="e.g. SMITH DRILLING">
  <label class="f">Text colour</label><div class="sw" data-sw="text"></div><div class="swname" data-nm="text"></div></div>
  <label class="f">Plate colour</label><div class="sw" data-sw="plate"></div><div class="swname" data-nm="plate"></div></div>
<div class="card" data-plate><h2>${++n}. Company logo</h2><p class="hint">Upload your logo and we'll fit it on the name plate, in one colour or in its own colours. A new logo has a one-time $${C.SETUP} design charge. After that you can use it again on any of our products at no extra cost. The preview is a rough guide: we'll email you a proof before anything prints.</p>
  <label class="drop"><input type="file" id="lf" accept="image/png,image/jpeg,image/webp,image/svg+xml"><img id="lthumb" alt="" hidden><span id="ltext">${PICK}</span></label>
  <button type="button" class="linkbtn" id="lclear" hidden>Remove logo</button>
  <label class="check"><input type="checkbox" id="repeat"> Layer3D already has my logo from an earlier order, on any product (no $${C.SETUP} charge, no need to upload it again)</label>
  <div id="lfields" hidden><label class="f">Logo colours</label><div class="seg"><label><input type="radio" name="lmode" value="one"> One colour</label><label><input type="radio" name="lmode" value="full"> Its own colours</label></div>
    <div id="lone"><label class="f">Logo colour</label><div class="sw" data-sw="logo"></div><div class="swname" data-nm="logo"></div></div>
    <div id="lfull"><label class="f" for="ln">How many colours are in your logo?</label><select id="ln"><option value="2">2 colours</option><option value="3">3 colours</option><option value="4">4 colours</option></select></div></div></div>
<div class="card"><h2><span id="qn" data-n="${++n}">${n}</span>. Quantity and delivery</h2><label class="f" for="q" id="ql"></label>
  <div class="qty"><button type="button" id="qm" aria-label="One fewer">−</button><input type="number" id="q" min="1" max="200" inputmode="numeric"><button type="button" id="qp" aria-label="One more">+</button></div>
  <label class="f">Delivery</label><div class="seg"><label><input type="radio" name="ship" value="pickup"> Pick up in Estevan</label><label><input type="radio" name="ship" value="ship"> Ship to me</label></div>
  <p class="hint" style="margin-top:8px" id="shiphint"></p>
  <label class="check"><input type="checkbox" id="sk"> Saskatchewan address (6% PST, always added for pickup)</label></div>`};

function prepLogo(url){        /* drop the white background and trim the edges */
  return new Promise((res,rej)=>{const img=new Image();img.onerror=()=>rej(new Error("not a picture"));img.onload=()=>{
    const W=img.naturalWidth||300,H=img.naturalHeight||300,k=Math.min(1,900/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
    const cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");x.drawImage(img,0,0,w,h);
    const d=x.getImageData(0,0,w,h),p=d.data;let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let i=0;i<w;i++){const o=(y*w+i)*4;if(p[o]>235&&p[o+1]>235&&p[o+2]>235)p[o+3]=0;if(p[o+3]>30){x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
    if(x1<0){res({cv:Object.assign(document.createElement("canvas"),{width:w,height:h}),ar:w/h,blank:true});return}
    x.putImageData(d,0,0);const c2=document.createElement("canvas");c2.width=x1-x0+1;c2.height=y1-y0+1;c2.getContext("2d").drawImage(cv,-x0,-y0);res({cv:c2,ar:c2.width/c2.height})};img.src=url});
}
const loadFont=()=>new Promise((res,rej)=>window.opentype?opentype.load("../fonts/bc800.woff",(e,f)=>e?rej(e):res(f)):rej(new Error("no opentype")));
/* the customer's text as outlines, ready to import for printing */
function plateSVG(font,text,colour){
  const p=font.getPath(text,0,0,100),b=p.getBoundingBox(),W=b.x2-b.x1+8,H=b.y2-b.y1+8;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(b.x1-4).toFixed(2)} ${(b.y1-4).toFixed(2)} ${W.toFixed(2)} ${H.toFixed(2)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}">\n<title>${esc(text)}</title>\n<path fill="${colour}" d="${p.toPathData(2)}"/>\n</svg>\n`;
}

const ROOM=" There's often room left in the box, so adding another item may cost little or nothing extra to ship. Ask us before you order.";
const shipText=s=>(s?"Shipping: "+s.map(([m,c],i,a)=>{const from=i?a[i-1][0]+1:1;return `$${c} for ${from===m?m:from+" to "+m}`}).join(", ")+". Larger orders are quoted.":"Shipping is quoted for your address. You'll get the total by email before you pay.")+ROOM;
export function start(C,{font:getFont=loadFont,model=s=>new URL(`./model/${s}.bin`,document.baseURI).href,viewer=()=>import("./viewer.js"),photo=s=>`img/${s}.jpg`}={}){
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,STORE="l3d-"+C.KEY+"1",KEEP="l3dOrder-"+C.KEY,keys=Object.keys(C.SIZES);
  $("controls").innerHTML=controls(C);
  const DEF={size:keys[0],plate:ci(C.PLATE.start),text:ci(C.PLATE.text),logo:ci(C.PLATE.text),tmode:"custom",t1:"",lmode:"one",ln:2,repeat:false,q:1,ship:"pickup",sk:true,nm:"",co:"",em:"",ph:"",nt:"",paused:false};
  for(const[k,,,c]of C.PARTS)DEF[k]=ci(c);
  const S={...DEF};try{const o=JSON.parse(localStorage.getItem(STORE)||"{}");for(const k in DEF)if(typeof o[k]===typeof DEF[k])S[k]=o[k]}catch(e){}
  if(!Object.hasOwn(C.SIZES,S.size))S.size=keys[0];
  const Z=()=>C.SIZES[S.size],plated=()=>Z().plate!==false,parts=()=>C.PARTS.filter(p=>!Z().parts||Z().parts.includes(p[0]));
  const onPlate=()=>plated()&&(!!logo||S.repeat);   /* a logo we already have needs no upload */
  let logo=null,V=null,font=null,lastPlate="";
  const money=n=>n==null?TBS:"$"+n.toFixed(2),taxed=()=>S.sk||S.ship!=="ship",name=k=>COLORS[S[k]][0];
  const opt=(n,k,o,p)=>`<label><input type="radio" name="${n}" value="${k}"><span><b>${o.name}</b><br><span class="hint">${o.note}</span></span><b style="margin-left:auto;white-space:nowrap" data-price="${k}">${p}</b></label>`;
  if(C.ITEMS){$("segItem").innerHTML=Object.entries(C.ITEMS).map(([k,o])=>opt("item",k,o,"")).join("")}
  else $("segSize").innerHTML=keys.map(k=>`<label><input type="radio" name="size" value="${k}"><span><b>${C.SIZES[k].name}</b><br><span class="hint">${C.SIZES[k].note}</span></span><b style="margin-left:auto;white-space:nowrap">${C.SIZES[k].price==null?"TBD":"$"+C.SIZES[k].price}</b></label>`).join("");
  $("looks").innerHTML=Object.entries(C.VIEWS).map(([k,v],i)=>`<button type="button" data-v="${k}" aria-pressed="${!i}">${v[0]}</button>`).join("")+'<button type="button" id="motion"></button>';
  /* assembled or kit for each piece, remembered while the customer looks at other pieces; sizeOf gives the size key for an item */
  const picks=C.ITEMS?{...Object.fromEntries(C.PIECES.map(p=>[p,"built"])),...(Z().pieces||{[Z().item]:Z().build})}:{};
  const sizeOf=item=>item==="set"?"set-"+C.PIECES.map(p=>picks[p]==="kit"?"k":"a").join(""):item+"-"+picks[item];
  let builtFor="";
  function showBuilds(z){
    if(builtFor!==z.item){builtFor=z.item;const B=Object.entries(C.BUILDS);
      $("builds").innerHTML=z.pieces?C.PIECES.map(p=>`<label class="f">${C.ITEMS[p].name}</label><div class="seg">${B.map(([b,d],n)=>`<label><input type="radio" name="b-${p}" value="${b}"> ${d.short}<b style="margin-left:auto">$${C.ITEMS[p].price[n]}</b></label>`).join("")}</div>`).join("")+`<p class="hint" style="margin-top:8px">${C.BUILDS.kit.about}</p>`
        :`<label class="f">Build</label><div class="seg">${B.map(([b,d],n)=>opt("build",b,d,"$"+C.ITEMS[z.item].price[n])).join("")}</div>`}
    for(const r of $("builds").querySelectorAll("input"))r.checked=r.value===(z.pieces?z.pieces[r.name.slice(2)]:z.build);
  }
  const calc=()=>{
    const text=S.tmode==="custom"&&plated()?S.t1.trim():"",q=Math.max(1,Math.min(200,S.q|0||1)),each=C.SIZES[S.size].price,setup=logo&&plated()&&!S.repeat?C.SETUP:0,ship=S.ship==="ship"?C.shipCost(S.size,q):0;
    const goods=each==null?null:each*q+setup,pst=goods==null?null:taxed()?Math.round(goods*C.PST*100)/100:0;
    return{text,q,each,setup,ship,goods,pst,total:goods==null?null:goods+pst+(ship||0)};
  };
  function swatches(el){
    const k=el.dataset.sw,no=k==="text"||k==="logo"?S.plate:-1;
    el.innerHTML=COLORS.map((c,i)=>`<button type="button" data-i="${i}" aria-label="${c[0]}" aria-pressed="${S[k]===i}" ${i===no?'disabled title="Same as the plate"':""} style="background:${c[1]}${i===no?";opacity:.25;cursor:not-allowed":""}"></button>`).join("");
  }
  function plate(c){
    if(!V)return;const text=c.text||(S.tmode==="custom"&&!onPlate()?"YOUR COMPANY":""),k=JSON.stringify([text,S.text,logo&&logo.id,S.lmode,S.logo,!!font]);if(k===lastPlate)return;lastPlate=k;let tex=null;
    if(logo){
      const w=1024,h=Math.max(1,Math.round(w/logo.ar)),cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");x.drawImage(logo.cv,0,0,w,h);
      if(S.lmode==="one"){const d=x.getImageData(0,0,w,h),p=d.data,n=parseInt(COLORS[S.logo][1].slice(1),16);
        for(let i=0;i<p.length;i+=4){const a=p[i+3]/255*(1-.33*(p[i]+p[i+1]+p[i+2])/255);p[i]=n>>16;p[i+1]=n>>8&255;p[i+2]=n&255;p[i+3]=Math.max(0,Math.min(1,a*2.2-.25))*255}x.putImageData(d,0,0)}
      tex=V.texture(cv);
    }
    V.setPlate({font,text,colour:COLORS[S.text][1],logo:tex,ar:logo?logo.ar:1});
  }
  const details=c=>[...parts().map(([k,h])=>[h,name(k)]),...!plated()?[]:[["Plate colour",name("plate")],["Name plate text",c.text?`${c.text} (${name("text")})`:"None"],["Logo",onPlate()?S.lmode==="one"?name("logo"):S.ln+" colours":"None"]]];
  function summary(c=calc()){
    const v=s=>s.trim()||"-";
    return[C.TITLE.toUpperCase()+" ORDER",(C.CHOICE||"Item")+": "+(Z().label||Z().name)+" ("+money(c.each)+(c.each==null?"":" each")+")",...details(c).filter(r=>r[0]!=="Logo").map(r=>r.join(": ")),
      ...!plated()?[]:["Logo: "+(onPlate()?`${logo?logo.name:"ON FILE, use the one from their earlier order"}, ${S.lmode==="one"?name("logo"):S.ln+" colours"}${S.repeat?" (we already have it, no design charge)":` (new, $${C.SETUP} design)`}`:"None")],
      "Quantity: "+c.q,"Delivery: "+(S.ship==="ship"?"Ship":"Pickup in Estevan"),"Estimated total: "+money(c.total)+(c.total!=null&&taxed()?" incl. PST":"")+(c.ship===null?" + shipping quote":c.ship&&c.total!=null?" incl. shipping":""),"",
      "Name: "+v(S.nm),"Company: "+v(S.co),"Email: "+v(S.em),"Phone: "+v(S.ph),"Notes: "+v(S.nt)].join("\n");
  }
  /* Netlify adds a hidden form-name input to detected forms at deploy, so its presence means orders can post */
  const live=C.open(),onSite=/netlify\.app$/.test(location.hostname)||!!document.querySelector('form[name="pumpjack-order"] input[name="form-name"]');
  const sendLabel=()=>live&&calc().ship===null?"Send my order":"Order and pay by card";
  let busy=false,shown=C.ITEMS?null:"";
  let photos=null;
  const showPhotos=l=>{if(l===photos)return;photos=l;$("photos").innerHTML=(l||[]).map(([f,t])=>`<figure><img src="${photo(f)}" alt="${esc(t)}"><figcaption>${esc(t)}</figcaption></figure>`).join("");$("photos").hidden=$("photonote").hidden=!l};
  const goView=k=>{if(V)V.view(k);document.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.v===k))};
  function render(){
    for(const k of["text","logo"])if(S[k]===S.plate)S[k]=S.plate===1?0:1;
    const c=calc(),z=C.SIZES[S.size];S.q=c.q;
    document.querySelectorAll("[data-sw]").forEach(swatches);document.querySelectorAll("[data-nm]").forEach(e=>{e.textContent=name(e.dataset.nm)});
    for(const n of["tmode","ship","lmode","size"])for(const r of document.querySelectorAll(`input[name=${n}]`))r.checked=r.value===S[n];
    if(C.ITEMS){for(const r of document.querySelectorAll("input[name=item]")){r.checked=r.value===z.item;document.querySelector(`[data-price="${r.value}"]`).textContent="$"+C.SIZES[sizeOf(r.value)].price}showBuilds(z);$("inc").innerHTML=z.inc.map(t=>`<li>${esc(t)}</li>`).join("")}
    document.querySelectorAll("[data-part]").forEach(e=>{e.hidden=!parts().some(p=>p[0]===e.dataset.part)});document.querySelectorAll("[data-plate]").forEach(e=>{e.hidden=!plated()});$("qn").textContent=$("qn").dataset.n-(plated()?0:2);
    showPhotos(z.photos||C.PHOTOS);
    const one=z.one||C.ONE,many=z.many||C.MANY,vs=z.views||Object.keys(C.VIEWS);$("ql").textContent=`How many ${many}?`;document.querySelectorAll("[data-v]").forEach(e=>{e.hidden=!vs.includes(e.dataset.v)});if(shown!==(z.model||"")){shown=z.model||"";goView(vs[0])}
    $("motion").hidden=z.spin===false;
    $("repeat").checked=S.repeat;$("sk").checked=taxed();$("sk").disabled=S.ship!=="ship";$("ln").value=S.ln;
    $("tfields").hidden=S.tmode!=="custom";$("lfields").hidden=!onPlate();$("lone").hidden=S.lmode!=="one";$("lfull").hidden=S.lmode!=="full";
    for(const k of["t1","nm","co","em","ph","nt"])if($(k).value!==S[k])$(k).value=S[k];
    $("q").value=c.q;$("shiphint").textContent=shipText(z.ship);$("c1").textContent=S.t1.length+"/"+C.MAXTEXT;
    $("motion").textContent=reduce?"Motion off":(S.paused?"Spin the ":"Stop the ")+C.SPIN.label;$("motion").disabled=reduce;
    $("each").textContent=money(c.each);$("eachnote").textContent=`per ${one} · ${z.how||(keys.length>1?z.name:z.note)}`;
    $("tot").textContent=c.total==null?"":"Total "+money(c.total)+(c.ship===null?" + ship":"");
    $("totnote").textContent=c.total==null?"":`${c.q} ${c.q>1?many:one}${c.setup?", logo design":""}${taxed()?", PST incl.":""}${S.ship==="ship"?c.ship===null?", shipping quoted":", shipping incl.":", pickup"}`;
    const chips=parts().map(([k,,,,n])=>name(k)+" "+n);if(c.text)chips.push(name("text")+" text");if(onPlate())chips.push(S.lmode==="one"?name("logo")+" logo":S.ln+"-colour logo");
    $("chips").innerHTML=chips.map(t=>`<span class="chip">${esc(t)}</span>`).join("");
    const L=[[`${z.label||(keys.length>1?C.TITLE+", "+z.name:C.TITLE)} × ${c.q}${c.each==null?"":" @ "+money(c.each)}`,c.each==null?TBS:money(c.each*c.q)]];
    if(c.setup)L.push(["Logo design (one time)",money(c.setup)]);L.push([S.ship==="ship"?"Shipping":"Pickup in Estevan",c.ship===null?"Quote":money(c.ship)]);if(taxed())L.push(["PST 6%",c.pst==null?"Added at checkout":money(c.pst)]);
    $("lines").innerHTML=L.map(r=>`<tr><td>${esc(r[0])}</td><td style="white-space:nowrap">${esc(r[1])}</td></tr>`).join("")+`<tr class="sum"><td>Estimated total</td><td style="white-space:nowrap">${money(c.total)}${c.total!=null&&c.ship===null?" + ship":""}</td></tr>`+details(c).map(r=>`<tr><td style="color:var(--mute)">${esc(r[0])}</td><td style="color:var(--mute)">${esc(r[1])}</td></tr>`).join("");
    if(live)$("mail").href=`mailto:${MAIL}?subject=${encodeURIComponent(`${C.TITLE} order: ${c.q} × ${z.label||z.name}${c.text?" - "+c.text:""}`)}&body=${encodeURIComponent(summary(c)+(logo?"\n\n(Please attach your logo file to this email.)":""))}`;
    if(!busy)$("send").textContent=sendLabel();
    if(V){const col={plate:COLORS[S.plate][1]};for(const[k]of C.PARTS)col[k]=COLORS[S[k]][1];V.setColours(col);V.setSize(z.model||S.size).then(()=>{$("vnote").textContent=NOTE},()=>{$("vnote").textContent="That size didn't load. Check your connection and pick it again."});plate(c);V.run(!S.paused)}
    try{localStorage.setItem(STORE,JSON.stringify(S))}catch(e){}
  }
  const NOTE="Drag to turn it · we send a proof first";   /* same words as the pumpjack page */
  document.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b||b.disabled)return;const sw=b.closest("[data-sw]");
    if(sw){S[sw.dataset.sw]=+b.dataset.i;render();sw.querySelector(`[data-i="${b.dataset.i}"]`).focus()}
    else if(b.dataset.v){if(V)goView(b.dataset.v)}
    else if(b.id==="motion"){S.paused=!S.paused;render()}
    else if(b.id==="qm"||b.id==="qp"){S.q+=b.id==="qp"?1:-1;render()}
  });
  document.addEventListener("input",e=>{const t=e.target;if(["t1","nm","co","em","ph","nt"].includes(t.id)){S[t.id]=t.value;render()}else if(t.id==="q"&&t.value!==""){S.q=parseInt(t.value)||1;render()}});
  document.addEventListener("change",e=>{const t=e.target;
    if(t.id==="repeat"||t.id==="sk")S[t.id]=t.checked;else if(["tmode","lmode","ship","size"].includes(t.name))S[t.name]=t.value;else if(t.name==="item")S.size=sizeOf(t.value);else if(t.name==="build"||t.name.startsWith("b-")){const i=Z().item;picks[i==="set"?t.name.slice(2):i]=t.value;S.size=sizeOf(i)}else if(t.id==="ln")S.ln=+t.value;else if(t.id!=="q")return;render()});
  let logoN=0;
  $("lf").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
    r.onload=async()=>{try{const o=await prepLogo(r.result);logo={...o,id:++logoN,name:f.name,file:f};$("lthumb").src=r.result;$("lthumb").hidden=$("lclear").hidden=false;
        $("ltext").innerHTML=`<b>${esc(f.name)}</b><br><span class="hint">${o.blank?"This logo is all white, so the preview can't show it. We'll still use it. ":""}Tap to change</span>`;render()}
      catch(x){$("lf").value="";$("ltext").textContent="That file didn't open as a picture. Try a PNG, JPG or SVG."}};
    r.readAsDataURL(f)};
  $("lclear").onclick=()=>{logo=null;$("lf").value="";$("lthumb").hidden=$("lclear").hidden=true;$("ltext").innerHTML=PICK;render()};
  $("copy").onclick=async()=>{try{await navigator.clipboard.writeText(summary());$("msg").textContent=`Copied. Paste it into an email to ${MAIL} or a Facebook message.`}catch(e){$("msg").textContent="Couldn't copy automatically. Select the order above and copy it by hand."}};
  $("of").onsubmit=e=>e.preventDefault();
  if(!live){$("draft").hidden=$("send").hidden=false;$("mail").hidden=$("copy").hidden=$("send").disabled=true;const set=Object.values(C.SIZES).every(s=>s.price>0);$("draft").textContent=set?"Draft page: ordering is turned off.":"Draft page: prices aren't set and ordering is turned off.";$("msg").textContent=set?"Ordering is turned off on this draft.":"Ordering is turned off until the prices are set."}
  else if(onSite){$("send").hidden=false;$("mail").hidden=true;$("msg").textContent="You'll pay securely by card through Square, and Square emails your receipt. If shipping needs a quote, we email you the total first. We also email a proof of your design before anything prints."}
  else $("msg").innerHTML=SEND_MSG;

  function thanks(rec,paid){
    const h="style=\"font:800 28px 'Barlow Condensed',sans-serif;margin:0 0 6px\"",end=`<li>${paid?"We'll email a proof of your design. Once you approve it, we print":"Once it's paid, we print"}${rec.kit?"":" and assemble"} your ${esc(rec.one||C.ONE)}.</li><li>Then it's ready to pick up in Estevan or we ship it to you.</li>`;
    document.querySelector(".ticket h2").textContent=paid?"Order paid":"Order received";
    document.querySelector(".ticket .tgrid").innerHTML=`<div><h3 ${h}>Thanks, ${esc(rec.name.split(" ")[0])}! ${paid?"Your order is paid.":"Your order is in."}</h3><p style="margin:0 0 12px">Order number <b style="white-space:nowrap">${esc(rec.ref)}</b>. Keep it handy if you get in touch.</p><table><tbody>${paid?rec.rows.replace("Estimated total","Total paid"):rec.rows}</tbody></table></div><div><h3 ${h}>What happens next</h3><ol style="padding-left:20px;margin:0 0 12px;display:grid;gap:8px">${paid?`<li>Square has emailed your receipt to <b>${esc(rec.email)}</b>.</li>`:`<li>We'll email a proof of your design to <b>${esc(rec.email)}</b>.</li><li>Along with it you'll get a Square payment link for the final price.</li>`}${end}</ol><p class="hint">Questions? Email ${MAIL} and mention your order number.</p></div>`;
    document.querySelector(".ticket").scrollIntoView({block:"start"});
  }
  /* back from Square checkout */
  const paid=new URLSearchParams(location.search).get("paid");
  if(paid){let rec=null;try{rec=JSON.parse(sessionStorage.getItem(KEEP)||"null")}catch(e){}if(rec&&rec.ref===paid){try{sessionStorage.removeItem(KEEP)}catch(e){}setTimeout(()=>thanks(rec,true),300)}try{history.replaceState(null,"",location.pathname)}catch(e){}}
  $("send").onclick=async()=>{
    if(!live||busy)return;const c=calc(),stop=(m,id)=>{$("msg").textContent=m;$(id).focus()};
    if(!S.nm.trim())return stop("Please add your name so we can send your proof.","nm");
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.em.trim()))return stop("Please add a valid email so we can send your proof.","em");
    if(plated()&&S.tmode==="custom"&&!c.text&&!onPlate())return stop("Type your name plate text, or pick No text.","t1");
    busy=true;$("send").disabled=true;$("send").textContent="Sending…";
    try{
      const d=new Date(),two=n=>String(n).padStart(2,"0"),ref=`${C.REF}-${two(d.getFullYear()%100)}${two(d.getMonth()+1)}${two(d.getDate())}-${Math.random().toString(36).slice(2,6).toUpperCase()}`,sum=summary(c),fd=new FormData();
      for(const[k,v]of Object.entries({"form-name":"pumpjack-order",order_ref:ref,"bot-field":"",name:S.nm.trim(),company:S.co.trim(),email:S.em.trim(),phone:S.ph.trim(),order:sum,notes:S.nt.trim(),nameplate_text:c.text}))fd.append(k,v);
      if(c.text&&font)fd.append("nameplate_svg",new File([plateSVG(font,c.text,COLORS[S.text][1])],(c.text.replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"name")+"-plate.svg",{type:"image/svg+xml"}));
      if(logo&&plated())fd.append("logo",logo.file,logo.name);
      if(c.text&&font)try{const{addPrintFiles}=await import("../print/attach.mjs");await addPrintFiles(fd,ref,{font,text:c.text,product:C.KEY==="tricone"?"tricone-"+S.size:C.KEY,plate:COLORS[S.plate][1],ink:COLORS[S.text][1],logo:logo?logo.ar:0,logoFile:logo&&logo.file})}catch(e){}
      const r=await fetch("/",{method:"POST",body:fd});if(!r.ok)throw new Error(r.status);
      const rec={ref,rows:$("lines").innerHTML,name:S.nm.trim(),email:S.em.trim(),kit:!!Z().kit,one:Z().one||C.ONE};let url=null;
      /* then hand over to Square checkout; the price is worked out again on the server. A shipping quote goes in unpaid. */
      if(c.ship!==null)try{
        const p=await fetch("/.netlify/functions/checkout-displays",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({product:C.KEY,ref,name:rec.name,email:rec.email,sub:Math.round((c.goods+c.ship)*100),size:S.size,q:c.q,ship:S.ship,sk:taxed(),logo:!!logo&&plated(),repeat:S.repeat,summary:sum})}),j=await p.json().catch(()=>({}));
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
    const views=Object.fromEntries(Object.entries(C.VIEWS).map(([k,v])=>[k,v[1]])),v=await(await viewer()).createViewer($("pv"),{url:model,views,start:Object.keys(views)[0],speed:C.SPIN.speed,reduced:reduce});
    await v.setSize(C.SIZES[S.size].model||S.size);V=v;render();requestAnimationFrame(()=>requestAnimationFrame(()=>$("view").classList.add("on")));
  }catch(e){console.warn("3D preview unavailable",e);$("vnote").textContent="Picture only: this browser can't show the 3D preview."}})();
}
