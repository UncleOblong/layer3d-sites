/* Everything Layer3D may want to change for the grain elevator: read by the page AND by the checkout function, so there is one place to edit.
   While LIVE is false nobody can order or pay. Prices are dollars before PST.
   SHIP: [[up to this many, dollars], ...]. Above the last number the order comes in unpaid and shipping is quoted by email. */
export const LIVE=true;
export const PATH="/grain-elevator/",REF="GE",TITLE="Pool grain elevator",PRICE=90,SHIP=[[1,30]];
export const SETUP=40,PST=.06,MAXTEXT=20;
/* real prints: [file in img/, what it shows] */
export const PHOTOS=[["open","Shed doors open"],["closed","Shed doors closed"],["side","From the shed side"],["sign","The signs up close"],["drive","The shed is open right through"]];
/* camera: yaw, pitch, zoom, and for close-ups the spot to look at (mm: right, up, toward you) */
export const VIEWS={angle:["Angle",[.62,.2,1]],front:["Front",[0,.06,1]],sign:["Town sign",[.12,.05,.42,[-25,116,43]]],shed:["Shed",[.5,.22,.48,[32,42,30]]],back:["Back",[2.6,.25,1]]};
export const shipCost=q=>{for(const[m,c]of SHIP)if(q<=m)return c;return null};
/* goods, shipping and design charge before PST. ship is null when it has to be quoted */
export const price=({q,ship,logo,repeat})=>({setup:logo&&!repeat?SETUP:0,ship:ship?shipCost(q):0,each:PRICE,goods:PRICE*q+(logo&&!repeat?SETUP:0)});
