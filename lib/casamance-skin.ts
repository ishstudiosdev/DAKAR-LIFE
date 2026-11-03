/** Atlas-aware skin masks. Spatial garment exclusions are hard boundaries;
 * photograph highlight/shadow transitions use smooth weights to avoid spots. */
export const PILOT_TONES=['Original','#493025','#694332','#976748','#bf926b'] as const;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export function casamanceSkinMask(name:string,x:number,y:number,r:number,g:number,b:number){
 if(name.toLowerCase().includes('hair'))return 0;
 if(name.startsWith('face')){
  if((y<.10&&x<.30)||(x<.14&&y>.75)||(x>.88&&y>.68))return 0;
  const lip=((x-.5)/.145)**2+((y-.305)/.06)**2;
  let mask=lip<1?clamp((lip-.65)/.35):1;
  if(y>.66&&y<.77&&x>.2&&x<.8)mask=Math.min(mask,clamp((r-40)/45));
  return mask;
 }
 if(name.startsWith('scalp'))return clamp((r-g-8)/15);
 // Both body atlases place hands and arms in the same four vertical charts.
 if(y>.46&&(x<.12||(x>.4&&x<.61)||x>.89))return 1;
 // Never recolor trousers and footwear, regardless of their pixel hue.
 if(y<.47)return 0;
 const warm=clamp((r-g-5)/12)*clamp((g-b-2)/9);
 if(name==='sports fit female'){
  if(y>.7&&y<.82)return warm; // bare midriff
  if(y>.84)return warm; // neck/chest between straps
  return 0;
 }
 if(name==='tank top black'||name==='joggers bpants')return y>.93?warm:0;
 return 0;
}
export function recolorCasamancePixels(pixels:Uint8ClampedArray,width:number,height:number,name:string,tone:string){
 if(!PILOT_TONES.includes(tone as typeof PILOT_TONES[number])||tone==='Original')return;
 const rgb=[1,3,5].map(i=>parseInt(tone.slice(i,i+2),16));
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],x=(i/4%width)/width,y=Math.floor(i/4/width)/height;
  const mask=casamanceSkinMask(name,x,y,r,g,b);if(!mask)continue;
  const luminance=(.2126*r+.7152*g+.0722*b)/79;
  for(let c=0;c<3;c++)pixels[i+c]=Math.min(255,Math.round(pixels[i+c]*(1-mask)+rgb[c]*luminance*mask));
 }
}
