/* Everything Layer3D may want to change for the pumpjack page: read by the page AND by the checkout function, so there is one place to edit.
   PRICES: dollars per pumpjack, before PST. A build with no price (null) isn't offered for that size.
   While LIVE is off the page shows a draft banner and nobody can order or pay. */
export const LIVE=true;
export const PRICES={
  full:{motor:105,text:95,flat:85},
  s64:{motor:90,text:80,flat:70}
};
export const SIZES={full:"Full desk size",s64:"1/64 scale"};
export const BUILDS={motor:"Assembled with motor",text:"Assembled, no motor",flat:"Flat pack kit with motor"};
/* shipping: [up to this many, dollars]; above the last line the order comes in unpaid and shipping is quoted */
export const SETUP=40,PST=.06,TIERS={full:[[1,30],[2,35],[3,40]],s64:[[1,25],[2,30],[4,35]]};
/* biggest lettering area on the flat side of the base, mm: 7.375 x 1 in plate (name kept to 7.15 in), 5.75 in plate on the small one */
export const PLATES={full:[181.6,25.4],s64:[140,25.4]};
export const builds=s=>Object.keys(BUILDS).filter(b=>PRICES[s]?.[b]>0);
export const shipCost=(s,q)=>{for(const[m,c]of TIERS[s])if(q<=m)return c;return null};
export const open=()=>LIVE&&Object.keys(SIZES).every(s=>builds(s).length);
