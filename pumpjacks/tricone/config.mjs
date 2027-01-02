/* Everything Layer3D may want to change for the tricone bit: read by the page AND by the checkout function, so there is one place to edit.
   price: dollars each, before PST. null = not set yet. While a price is null, or LIVE is false, nobody can order or pay.
   ship: [[up to this many, dollars], ...]. null = a shipped order comes in unpaid and shipping is quoted by email. */
export const LIVE=true;
export const KEY="tricone",PATH="/tricone/",REF="TB",TITLE="Tricone bit",ONE="bit",MANY="bits";
export const CHOICE="Size";
export const SIZES={
  "6in":{name:"6 in desk size",label:"Tricone bit, 6 in",note:"6 in tall on a 5 in square stand",price:84,ship:[[1,35]]},
  "11in":{name:"11 in large",label:"Tricone bit, 11 in",note:"11 in tall on a 9 in square stand",price:233,ship:[[1,35]]}
};
/* real prints: [file in img/, what it shows] */
export const PHOTOS=[["bit-1","The 6 in size on its stand"],["bit-2","The 6 in size lifted out of its stand, with the threaded pin showing"]];
export const SETUP=40,PST=.06,MAXTEXT=24;
export const PARTS=[["body","Bit colour","The legs and shank.","Red","bit"],["cones","Cone colour","The three spinning cones and their buttons.","Black","cones"],["stand","Stand colour","The square stand and collar.","Black","stand"]];
export const PLATE={start:"Red",text:"White"};
export const VIEWS={angle:["Angle",[.46,.36,1]],front:["Front",[0,.12,1]],cones:["Cones",[.5,.85,.62,[0,.74,0]]],back:["Back",[3.6,.3,1]]};
export const SPIN={speed:.9,label:"cones"};
export const shipCost=(size,q)=>{for(const[m,c]of SIZES[size].ship||[])if(q<=m)return c;return null};
export const open=()=>LIVE&&Object.values(SIZES).every(s=>s.price>0);
