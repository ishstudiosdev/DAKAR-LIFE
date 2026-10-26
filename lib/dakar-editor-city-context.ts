import type {EditorDocument} from './dakar-editor-data';
import first from './generated/topo-city-templates.json';
import second from './generated/topo-city-0e170d-templates.json';
/** Compact large maps without dropping editable IDs or current transforms. */
export function codexCityContext(doc:EditorDocument){
 if(doc.cityId!=='topoexport'&&doc.cityId!=='topoexport-0e170d')return doc;
 const data=doc.cityId==='topoexport'?first:second,prefix=doc.cityId==='topoexport'?'topo:building:':'topo2:building:';
 const names=new Map(data.buildings.filter(b=>b.businessId).map(b=>[prefix+b.key,{name:b.name,businessId:b.businessId,height:b.height}]));
 const {objects,...rest}=doc;
 return {...rest,businesses:objects.filter(o=>names.has(o.sourceId)).map(o=>({id:o.id,sourceId:o.sourceId,...names.get(o.sourceId)})),objectRowFields:['id','sourceId','position','rotation','scale','color','hidden','assetUrl','textureUrl','textureRepeat','textureRotation','textureFlipY'],objectRows:objects.map(o=>[o.id,o.sourceId,o.position,o.rotation,o.scale,o.color??null,o.hidden??false,o.assetUrl??null,o.textureUrl??null,o.textureRepeat??null,o.textureRotation??null,o.textureFlipY??null]),note:'objectRows encode existing objects using objectRowFields. Return changed upserts as full objects in the result schema. Business names refer to these mapped building IDs. Preserve city identity.'};
}
