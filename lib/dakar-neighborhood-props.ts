import type {EditorObject} from './dakar-editor-data';
/** Blocking parts only: lawns, plaza floors and shade canopies remain traversable. */
export function neighborhoodObstacles(o:EditorObject):{id:string;x:number;z:number;w:number;d:number}[]{
 if(/^(partner|merged):/.test(o.sourceId))return neighborhoodObstacles({...o,sourceId:o.sourceId.replace(/^(partner|merged):/,'')});
 const boxes:number[][]=o.sourceId==='prop:garden-compound'?[[ -8,0,.25,16],[8,0,.25,16],[0,-8,16,.25],[-4.65,8,6.7,.25],[4.65,8,6.7,.25],[-5.6,6.5,2.4,1.1],[5.6,6.5,2.4,1.1]]:o.sourceId==='prop:shade-pergola'?[[-2.2,-1.7,.16,.16],[2.2,-1.7,.16,.16],[-2.2,1.7,.16,.16],[2.2,1.7,.16,.16],[0,-1.35,3.3,.55],[0,1.35,3.3,.55]]:o.sourceId==='prop:market-kiosk'?[[0,0,3,2]]:o.sourceId==='prop:flower-planter'?[[0,0,2.4,1.1]]:o.sourceId==='prop:coastal-tree'||o.sourceId==='prop:fan-palm'?[[0,0,.65,.65]]:[];
 const c=Math.cos(o.rotation[1]),s=Math.sin(o.rotation[1]);return boxes.map(([x,z,w,d],i)=>{const px=o.position[0]+c*x*o.scale[0]+s*z*o.scale[2],pz=o.position[2]-s*x*o.scale[0]+c*z*o.scale[2],ww=Math.abs(c)*w*o.scale[0]+Math.abs(s)*d*o.scale[2],dd=Math.abs(s)*w*o.scale[0]+Math.abs(c)*d*o.scale[2];return{id:o.id+'-'+i,x:px-ww/2,z:pz-dd/2,w:ww,d:dd};});
}
