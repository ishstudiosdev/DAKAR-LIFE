import sourceProfile from './dakar-yoff-source-profile.json';

/** Yoff shoreline dimensions and elevation, in city metres. */
export const YOFF_SHORE = {minX:-156,maxX:-108,minZ:-66,maxZ:-18,flatX:-140,deepX:-156,depth:.62} as const;

/** Western coastline, with tapered transitions into the wider Yoff beach. */
export function dakarCoastEdge(z:number):number {
  if(z>=-66&&z<=-18)return -156;
  const distance=z< -66?-66-z:z+18;
  const t=Math.min(1,Math.max(0,distance/10)),smooth=t*t*(3-2*t);
  return -156+32*smooth+smooth*(1.5*Math.sin(z*.12)+.8*Math.sin(z*.31));
}

export function dakarCoastHeight(x:number,z:number):number {
  if(z>=-66&&z<=-18)return yoffShoreHeight(x,z);
  if(z< -72||z>72||x> -108||x<dakarCoastEdge(z))return 0;
  const edge=dakarCoastEdge(z),t=Math.max(0,Math.min(1,(edge+12-x)/12));
  const endFade=Math.max(0,Math.min(1,(z+72)/5,(72-z)/5));
  const variation=.09*(1-t)*endFade*Math.sin(z*.28+x*.32)*Math.sin(z*.12);
  const base=-.62*t*t*(3-2*t)+variation;
  const nearYoff=Math.max(0,1-(z< -66?-66-z:z+18)/5);
  const neighbor=yoffShoreHeight(x,z< -66?-66:-18);
  return base*(1-nearYoff)+neighbor*nearYoff;
}

/** Gently vary the shoreline without introducing cliffs at either end. */
export function yoffShoreOffset(z:number):number {
  const fade=Math.max(0,Math.min(1,(z-YOFF_SHORE.minZ)/5,(YOFF_SHORE.maxZ-z)/5));
  return fade*(.8*Math.sin((z+42)*.16)+.3*Math.sin((z+42)*.37));
}

/** Height relative to the city's regular walking surface. */
export function yoffShoreHeight(x:number,z:number):number {
  if(z<YOFF_SHORE.minZ||z>YOFF_SHORE.maxZ||x<YOFF_SHORE.minX)return 0;
  const t=Math.min(1,Math.max(0,(YOFF_SHORE.flatX+yoffShoreOffset(z)-x)/(YOFF_SHORE.flatX-YOFF_SHORE.deepX)));
  // Blend the sampled Meshy descent with a smooth grade so the exported
  // terrain remains walkable and joins the existing beach without a seam.
  const profile=sourceProfile.profile, at=t*(profile.length-1), i=Math.floor(at), f=at-i;
  const sampled=profile[i]+((profile[Math.min(i+1,profile.length-1)]-profile[i])*f);
  const smooth=t*t*(3-2*t);
  const slope=-YOFF_SHORE.depth*(.65*sampled+.35*smooth);
  // Small rolling swells are limited to the coastal strip so the boats,
  // mosque and street connection stay on their existing level ground.
  const strip=Math.max(0,1-Math.abs(x+145)/7);
  if(t===0&&strip===0)return 0;
  const ends=Math.max(0,Math.min(1,(z-YOFF_SHORE.minZ)/5,(YOFF_SHORE.maxZ-z)/5));
  const bumps=.22*strip*strip*ends*(.7*Math.sin((x+145)*.75+z*.35)+.3*Math.sin(z*.8-x*.4));
  return slope+bumps;
}
