/** Other open game tabs must adopt a saved appearance before their needs timer
 * writes its older snapshot. Keep economy, inventory and progress out of this
 * narrow synchronization channel. */
export const APPEARANCE_KEYS=['gender','skinTone','hairStyle','hairColor','facialHair','eyeShape','faceShape','facialFeatures','bodyBuild','accessory','height','outfit','outfitColor'] as const;
export function appearanceStoragePatch(current:object,incoming:unknown):Record<string,unknown>|null {
  if(!incoming||typeof incoming!=='object'||Array.isArray(incoming))return null;
  const a=current as Record<string,unknown>,b=incoming as Record<string,unknown>,patch:Record<string,unknown>={};
  for(const key of APPEARANCE_KEYS){
    if(!Object.hasOwn(b,key))continue;
    if(key==='facialFeatures'){
      if(!b[key]||typeof b[key]!=='object'||Array.isArray(b[key]))continue;
    }else if(typeof b[key]!=='string')continue;
    if(JSON.stringify(a[key])!==JSON.stringify(b[key]))patch[key]=b[key];
  }
  return Object.keys(patch).length?patch:null;
}
