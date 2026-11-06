import type {EditorObject} from './dakar-editor-data';
/** Blocking parts only: lawns, plaza floors and shade canopies remain traversable. */
export function neighborhoodObstacles(o:EditorObject):{id:string;x:number;z:number;w:number;d:number}[]{
 if(o.sourceId.startsWith('partner:'))return neighborhoodObstacles({...o,sourceId:o.sourceId.slice(8)});
 if(o.sourceId==='prop:almadies-v-billboard')return [{id:o.id+'-base',x:o.position[0]-.65,z:o.position[2]-.5,w:1.3,d:1}];
 if(o.sourceId==='prop:almadies-hotel')return [{id:o.id+'-building',x:o.position[0]-4.65,z:o.position[2]-3.7,w:9.3,d:7.4}];
 if(o.sourceId==='prop:almadies-supermarket')return [{id:o.id+'-building',x:o.position[0]-7,z:o.position[2]-3.7,w:14,d:7.4}];
 if(o.sourceId==='prop:colobane-market')return [{id:o.id+'-building',x:o.position[0]-18.2,z:o.position[2]-6.2,w:36.4,d:12.4}];
 if(o.sourceId==='prop:colobane-stall')return [{id:o.id+'-stall',x:o.position[0]-1.9,z:o.position[2]-1.25,w:3.8,d:2.5}];
 if(o.sourceId==='prop:yoff-mosque')return [{id:o.id+'-building',x:o.position[0]-3.7,z:o.position[2]-6.2,w:7.4,d:12.4}];
 if(o.sourceId==='prop:yoff-pirogue')return [{id:o.id+'-hull',x:o.position[0]-3.9,z:o.position[2]-.95,w:7.8,d:1.9}];
 const boxes:number[][]=o.sourceId==='prop:garden-compound'?[[ -8,0,.25,16],[8,0,.25,16],[0,-8,16,.25],[-4.65,8,6.7,.25],[4.65,8,6.7,.25],[-5.6,6.5,2.4,1.1],[5.6,6.5,2.4,1.1]]:o.sourceId==='prop:shade-pergola'?[[-2.2,-1.7,.16,.16],[2.2,-1.7,.16,.16],[-2.2,1.7,.16,.16],[2.2,1.7,.16,.16],[0,-1.35,3.3,.55],[0,1.35,3.3,.55]]:o.sourceId==='prop:market-kiosk'?[[0,0,3,2]]:o.sourceId==='prop:flower-planter'?[[0,0,2.4,1.1]]:o.sourceId==='prop:coastal-tree'||o.sourceId==='prop:fan-palm'?[[0,0,.65,.65]]:[];
 const c=Math.cos(o.rotation[1]),s=Math.sin(o.rotation[1]);return boxes.map(([x,z,w,d],i)=>{const px=o.position[0]+c*x*o.scale[0]+s*z*o.scale[2],pz=o.position[2]-s*x*o.scale[0]+c*z*o.scale[2],ww=Math.abs(c)*w*o.scale[0]+Math.abs(s)*d*o.scale[2],dd=Math.abs(s)*w*o.scale[0]+Math.abs(c)*d*o.scale[2];return{id:o.id+'-'+i,x:px-ww/2,z:pz-dd/2,w:ww,d:dd};});
}
