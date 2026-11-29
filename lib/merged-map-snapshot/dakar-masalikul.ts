import type {EditorDocument,EditorObject} from '../dakar-editor-data';
/** Replace the two residential lots across the road from Colobane in Original Dakar. */
export function addMasalikulJinaan(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.objects.some(o=>o.id==='masalikul-jinaan'))return input;
 const homes=['residential-se-felix-faure-4','residential-se-felix-faure-6'];
 if(!homes.every(id=>input.objects.some(o=>o.id===id)))return input;
 const objects=input.objects.filter(o=>{
  if(homes.some(id=>o.id===id||o.id===`garden-city-${id}-compound`||o.id===`garden-city-${id}-path`))return false;
  return !(o.id.startsWith('garden-city-shade-tree-')&&o.position[0]>=40&&o.position[0]<=98&&o.position[2]>=35&&o.position[2]<65);
 });
 const add=(id:string,sourceId:string,position:[number,number,number],assetUrl:string,rotation=0):EditorObject=>({id,sourceId,position,rotation:[0,rotation,0],scale:[1,1,1],assetUrl});
 objects.push(add('masalikul-jinaan','prop:masalikul-jinaan',[74,0,47],'/models/dakar-city/masalikul-jinaan.glb'));
 for(const [i,[x,z]] of [[57,37],[91,37],[57,59],[91,59]].entries())objects.push(add(`masalikul-tree-${i}`,'prop:masalikul-tree',[x,0,z],'/models/dakar-city/senegal-shade-tree-mosque.glb',i*.8));
 return {...input,objects};
}
