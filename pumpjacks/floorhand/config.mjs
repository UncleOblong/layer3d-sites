/* Everything Layer3D may want to change for the floorhand set: read by the page AND by the checkout function, so there is one place to edit.
   price: dollars each, before PST. null = not set yet. While a price is null, or LIVE is false, nobody can order or pay.
   ship: [[up to this many, dollars], ...]. null = a shipped order comes in unpaid and shipping is quoted by email. */
export const LIVE=true;
export const KEY="floorhand",PATH="/floorhand/",REF="FS",TITLE="Floorhand set",ONE="set",MANY="sets";
/* What can be ordered. price and ship are [assembled, kit]. The whole set has no price of its own: each piece in it is assembled or a kit, and the
   piece prices add up. Its shipping goes by how the stand comes. Two or more are quoted.
   parts: which colours apply. plate: has a name plate, so text and logo apply. views: which camera buttons show. photos: [file in img/, what it shows]. */
export const ITEMS={
  set:{name:"Whole set",note:"Stand, tongs and elevator",label:"Floorhand set",one:"set",many:"sets",ship:[[[1,35]],[[1,30]]],parts:["tools","base"],plate:true,spin:true,views:["angle","tongs","slips","elevator","back"],
    inc:["Tongs latched on the pipe, with jaws that open","Centre-latch elevator that swings open","Hinged three-piece slips, set in the bowl around the pipe","Rotary table that turns by hand","Your name or logo on the front plate","10 in wide, 7 1/2 in deep and 7 1/2 in tall"],photos:[["set-1","The whole set on a table"],["set-2","The set from the front, with the name plate"]]},
  stand:{name:"Display stand",note:"Rig floor, rotary table, slips and pipe, no tongs or elevator",label:"Floorhand display stand",one:"stand",many:"stands",price:[90,70],ship:[[[1,35]],[[1,30]]],parts:["tools","base"],plate:true,spin:true,views:["angle","slips","back"],
    inc:["Rotary table that turns by hand","Hinged three-piece slips, set in the bowl around the pipe","Post and floor space for the tongs and elevator, sold separately","Your name or logo on the front plate","10 in wide and 7 1/2 in deep"],photos:[["stand-1","The display stand with the slips and pipe"]]},
  tongs:{name:"Rig tongs",note:"1/8 scale, on their own",label:"Rig tongs, 1/8 scale",one:"set of tongs",many:"sets of tongs",price:[36,20],ship:[[[1,25]],[[1,25]]],parts:["tools"],plate:false,spin:false,views:["angle","top","back"],
    inc:["Jaws and latch that open and close","Black die inserts and hex pins","About 9 in long and 4 1/2 in tall","No stand or name plate"],photos:[["tongs-1","Tongs with the jaws closed"],["tongs-2","Tongs with the jaws open"]]},
  elevator:{name:"Drill pipe elevator",note:"1/8 scale, on its own",label:"Drill pipe elevator, 1/8 scale",one:"elevator",many:"elevators",price:[28,15],ship:[[[1,25]],[[1,25]]],parts:["tools"],plate:false,spin:false,views:["angle","top","back"],
    inc:["Centre latch, swings open on its hinge pin","Black latch, bushings and bolts","About 3 1/2 in wide, 4 in long and 1 3/4 in tall","No stand or name plate"],photos:[["elevator-1","Elevator swung open"],["elevator-2","Elevator from above, partly open"]]}
};
export const BUILDS={built:{name:"Assembled",short:"Assembled",note:"Ready to set on your desk"},kit:{name:"Kit, not assembled",short:"Kit",about:"A kit is printed parts you glue together yourself. Glue isn't included.",note:"Printed parts you glue together yourself. Glue isn't included."}};
export const PIECES=["stand","tongs","elevator"];
export const SIZES={};
/* set-aka = stand assembled, tongs kit, elevator assembled */
for(const c of["aaa","aak","aka","akk","kaa","kak","kka","kkk"]){
  const kit=PIECES.map((p,i)=>+(c[i]==="k")),n=kit[0]+kit[1]+kit[2],mixed=n>0&&n<3,i=ITEMS.set;
  SIZES["set-"+c]={...i,item:"set",model:"set",pieces:Object.fromEntries(PIECES.map((p,j)=>[p,kit[j]?"kit":"built"])),price:PIECES.reduce((t,p,j)=>t+ITEMS[p].price[kit[j]],0),ship:i.ship[kit[0]],
    how:mixed?"Part kit":n?"Kit, not assembled":"Assembled",kit:n>0,label:i.label+", "+(mixed?PIECES.map((p,j)=>p+" "+(kit[j]?"kit":"assembled")).join(", "):n?"kit, not assembled":"assembled")};
}
for(const k of PIECES)Object.entries(BUILDS).forEach(([b,d],n)=>{const i=ITEMS[k];SIZES[k+"-"+b]={...i,item:k,model:k,build:b,price:i.price[n],ship:i.ship[n],how:d.name,kit:b==="kit",label:i.label+", "+(n?"kit, not assembled":"assembled")}});
export const SETUP=40,PST=.06,MAXTEXT=32;
/* colours the buyer picks: [part, heading, what it covers, starting colour, short name] */
export const PARTS=[["tools","Tool colour","Tongs, elevator and slips. Red is the classic look.","Red","tools"],["base","Floor colour","Rig floor, turning table and lever post.","Black","floor"]];
export const PLATE={start:"Silver",text:"Black"};
/* camera: yaw, pitch, zoom, and for close-ups the spot to look at (mm: right, up, toward you) */
export const VIEWS={angle:["Angle",[-.42,.42,1]],tongs:["Tongs",[.3,.5,.55,[20,92,10]]],slips:["Slips",[-.1,.3,.36,[46,52,8]]],elevator:["Elevator",[-.25,.42,.42,[-75,48,14]]],top:["Top",[-.3,1.1,1]],back:["Back",[2.75,.35,1]]};
export const SPIN={speed:.35,label:"table"};
export const shipCost=(size,q)=>{for(const[m,c]of SIZES[size].ship||[])if(q<=m)return c;return null};
export const open=()=>LIVE&&Object.values(SIZES).every(s=>s.price>0);
