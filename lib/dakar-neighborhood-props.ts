import type {EditorObject} from './dakar-editor-data';
/** Blocking parts only: lawns, plaza floors and shade canopies remain traversable. */
export function neighborhoodObstacles(o:EditorObject):{id:string;x:number;z:number;w:number;d:number}[]{
 if(o.sourceId.startsWith('partner:'))return neighborhoodObstacles({...o,sourceId:o.sourceId.slice(8)});
 if(o.sourceId==='prop:masalikul-jinaan')return [{id:o.id+'-building',x:o.position[0]-10.5,z:o.position[2]-11.2,w:21,d:22.4}];
 if(o.sourceId==='prop:masalikul-tree')return [{id:o.id+'-trunk',x:o.position[0]-.45,z:o.position[2]-.45,w:.9,d:.9}];
 if(o.sourceId.startsWith('prop:village:hut-')||o.sourceId==='prop:village:home-tin'||o.sourceId==='prop:village:shop'){const half=2.4*Math.max(o.scale[0],o.scale[2]);return [{id:o.id+'-building',x:o.position[0]-half,z:o.position[2]-half,w:half*2,d:half*2}];}
 if(o.id.startsWith('coast-palm-'))return [{id:o.id+'-trunk',x:o.position[0]-.45,z:o.position[2]-.45,w:.9,d:.9}];
 if(o.sourceId==='prop:almadies-v-billboard')return [{id:o.id+'-base',x:o.position[0]-.65,z:o.position[2]-.5,w:1.3,d:1}];
 if(o.sourceId==='prop:almadies-hotel')return [{id:o.id+'-building',x:o.position[0]-4.65,z:o.position[2]-3.7,w:9.3,d:7.4}];
 if(o.sourceId==='prop:almadies-supermarket')return [{id:o.id+'-building',x:o.position[0]-7,z:o.position[2]-3.7,w:14,d:7.4}];
 if(o.sourceId==='prop:colobane-market')return [{id:o.id+'-building',x:o.position[0]-18.2,z:o.position[2]-6.2,w:36.4,d:12.4}];
 if(o.sourceId==='prop:colobane-stall'){const w=o.assetUrl?5.1:3.8,d=o.assetUrl?3.35:2.5;return [{id:o.id+'-stall',x:o.position[0]-w/2,z:o.position[2]-d/2,w,d}];}
 if(o.sourceId==='prop:yoff-mosque'){const half=6*o.scale[0];return [{id:o.id+'-building',x:o.position[0]-half,z:o.position[2]-half,w:2*half,d:2*half}];}
 if(o.sourceId==='prop:yoff-pirogue')return [{id:o.id+'-hull',x:o.position[0]-3.9,z:o.position[2]-.95,w:7.8,d:1.9}];
 const boxes:number[][]=o.sourceId==='prop:garden-compound'?[[ -8,0,.25,16],[8,0,.25,16],[0,-8,16,.25],[-4.65,8,6.7,.25],[4.65,8,6.7,.25],[-5.6,6.5,2.4,1.1],[5.6,6.5,2.4,1.1]]:o.sourceId==='prop:shade-pergola'?[[-2.2,-1.7,.16,.16],[2.2,-1.7,.16,.16],[-2.2,1.7,.16,.16],[2.2,1.7,.16,.16],[0,-1.35,3.3,.55],[0,1.35,3.3,.55]]:o.sourceId==='prop:market-kiosk'?[[0,0,3,2]]:o.sourceId==='prop:flower-planter'?[[0,0,2.4,1.1]]:o.sourceId==='prop:coastal-tree'||o.sourceId==='prop:fan-palm'?[[0,0,.65,.65]]:[];
 const c=Math.cos(o.rotation[1]),s=Math.sin(o.rotation[1]);return boxes.map(([x,z,w,d],i)=>{const px=o.position[0]+c*x*o.scale[0]+s*z*o.scale[2],pz=o.position[2]-s*x*o.scale[0]+c*z*o.scale[2],ww=Math.abs(c)*w*o.scale[0]+Math.abs(s)*d*o.scale[2],dd=Math.abs(s)*w*o.scale[0]+Math.abs(c)*d*o.scale[2];return{id:o.id+'-'+i,x:px-ww/2,z:pz-dd/2,w:ww,d:dd};});
}
