import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
export async function GET(request:Request){
 const host=new URL(request.url).hostname;
 if(!['localhost','127.0.0.1','[::1]'].includes(host))return new Response('Local evaluation only',{status:403});
 const asset=new URL(request.url).searchParams.get('asset');
 const animations=new Set(['idle','shopIdle','walk','fatouWalk','run','victory','victoryAlt','standUp','pickGround','pickStanding','yawn','sit','sitTalk','sitMale','sitFemale','sleep','drink','sitDrink','uprock','hipHopAlt','samba','hipHop','salsa','maraschino','femaleDance','cheer','clap','wave','dance','talk','phoneFemale','phoneMale','phonePace','argue','thankfulFemale','laugh','point','boxing','tablet']);
 const fittingAssets:Record<string,string>={'wax-study':'outfit-wax-small.glb','jilbab-study':'outfit-jilbab-fitting.glb','shopkeeper-a-study':'outfit-shopkeeper-a-small.glb','shopkeeper-b-study':'outfit-shopkeeper-b-small.glb','beige-study':'outfit-beige-small.glb','sunflower-study':'outfit-sunflower-small.glb','burgundy-study':'outfit-burgundy-small.glb','leopard-study':'outfit-leopard-small.glb','jumpsuit-study':'outfit-jumpsuit-small.glb','navy-outfit-study':'outfit-navy-small.glb','navy-strap-candidate':'outfit-navy-projected-strap-test.glb','navy-neckline-candidate':'outfit-navy-neckline-high-test.glb','navy-skin-candidate':'outfit-navy-moderate-skin-test.glb','navy-dark-skin-candidate':'outfit-navy-dark-small.glb','navy-morph-host':'outfit-navy-morph-host.glb','navy-morph-garment':'outfit-navy-neckline-morph-study.glb'};
 fittingAssets['jumpsuit-motion-candidate']='outfit-jumpsuit-motion-small.glb';
 fittingAssets['jilbab-face-candidate']='outfit-jilbab-rear-hood-test.glb';
 fittingAssets['leopard-motion-candidate']='outfit-leopard-clearance-test.glb';
 fittingAssets['sunflower-motion-candidate']='outfit-sunflower-bodyweights-test.glb';
 fittingAssets['burgundy-motion-candidate']='outfit-burgundy-motion-small.glb';
 fittingAssets['beige-motion-candidate']='outfit-beige-bodyweights-test.glb';
 fittingAssets['wax-neutral-candidate']='outfit-wax-neutral-fitting-test.glb';
 if(asset&&fittingAssets[asset]){
  const directory=path.join(process.cwd(),'.local-data/vertex-pack');
  const reduced=fittingAssets[asset];
  const original=asset==='navy-dark-skin-candidate'?'outfit-navy-dark-direct-test.glb':asset==='jumpsuit-motion-candidate'?'outfit-jumpsuit-ankle-shin-test.glb':asset==='burgundy-motion-candidate'?'outfit-burgundy-bodyweights-test.glb':reduced.replace(/-small\.glb$/,'-fitting.glb');
  let selected=reduced;
  if(original!==reduced){
   // A regenerated fitting must not be silently hidden by an older reduced copy.
   try { const [small, source]=await Promise.all([stat(path.join(directory,reduced)),stat(path.join(directory,original))]); if(source.mtimeMs>small.mtimeMs) selected=original; }
   catch { /* The read below and fallback handle missing optional files. */ }
  }
  try{return new Response(await readFile(path.join(directory,selected)),{headers:{'Content-Type':'model/gltf-binary','Cache-Control':'no-store'}});}
  catch{
   // Reduced previews are optional build outputs; retain the original local
   // fitting as a fallback when a reduction has not yet been generated.
   const fallback=original;
   if(fallback!==fittingAssets[asset])try{return new Response(await readFile(path.join(process.cwd(),'.local-data/vertex-pack',fallback)),{headers:{'Content-Type':'model/gltf-binary','Cache-Control':'no-store'}});}catch{}
   return new Response('Local model unavailable',{status:404});
  }
 }
 const file=asset==='beige-study'?'outfit-beige-fitting.glb':asset==='sunflower-study'?'outfit-sunflower-fitting.glb':asset==='burgundy-study'?'outfit-burgundy-fitting.glb':asset==='leopard-study'?'outfit-leopard-fitting.glb':asset==='jumpsuit-study'?'outfit-jumpsuit-fitting.glb':asset==='navy-outfit-study'?'outfit-navy-fitting.glb':asset==='straight-study'?'meshy-straight-fitting.glb':asset==='short-afro-study'?'meshy-short-afro-fitting.glb':asset==='afro-study'?'meshy-rope-fitting-study.glb':asset==='dress-study'?'meshy-senegal-fitted-study.glb':asset==='npc-marieme'?'npc-marieme.glb':asset==='npc-fatou'?'npc-fatou.glb':asset==='marieme'?'marieme-review.glb':asset==='fatou'?'fatou-review.glb':asset&&/^skin-(Body|Head)-[0-4]$/.test(asset)?asset+'.png':asset&&/^gym-(?:(?:sleeveless-)?(?:teal|indigo|purple)|study)-Body-[0-4]$/.test(asset)?asset+'.png':asset&&animations.has(asset)?asset+'.json':asset===null?'female-rigged.glb':null;
 if(!file)return new Response('Unknown asset',{status:404});
 try{return new Response(await readFile(path.join(process.cwd(),'.local-data/vertex-pack',file)),{headers:{'Content-Type':file.endsWith('.png')?'image/png':file.endsWith('.json')?'application/json':'model/gltf-binary','Cache-Control':'no-store'}});}
 catch{return new Response('Local model unavailable',{status:404});}
}





