import * as T from 'three';
import type {AvatarAnimationId} from './world-3d-animation-catalog';

const clips=new Map<AvatarAnimationId,Promise<T.AnimationClip>>();
export function loadVertexAnimation(id:AvatarAnimationId){let cached=clips.get(id);if(!cached){cached=fetch('/api/vertex-preview?asset='+id).then(r=>{if(!r.ok)throw Error('Vertex animation unavailable: '+id);return r.json();}).then(json=>T.AnimationClip.parse(json)).catch(e=>{clips.delete(id);throw e;});clips.set(id,cached);}return cached;}
let shopIdle:Promise<T.AnimationClip>|undefined;
export function loadVertexShopIdle(){return shopIdle??=fetch('/api/vertex-preview?asset=shopIdle').then(r=>{if(!r.ok)throw Error('Shop idle unavailable');return r.json();}).then(json=>T.AnimationClip.parse(json)).catch(error=>{shopIdle=undefined;throw error;});}
let fatouWalk:Promise<T.AnimationClip>|undefined;
export function loadFatouAnimation(id:AvatarAnimationId){if(id!=='walk')return loadVertexAnimation(id);return fatouWalk??=(fetch('/api/vertex-preview?asset=fatouWalk').then(r=>{if(!r.ok)throw Error('Fatou walking animation unavailable');return r.json();}).then(json=>T.AnimationClip.parse(json)).catch(e=>{fatouWalk=undefined;throw e;}));}
