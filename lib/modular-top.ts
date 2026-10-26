import * as THREE from "three";

export const INDIGO_TOP = "indigo-tank";
export const DAKAR_PANTS = "dakar-print";
export const SHOE_STYLES = ['original','everyday-sneakers','leather-sandals'] as const;
export type ShoeStyle = typeof SHOE_STYLES[number];
// Keep the existing persisted/network outfit field; no incompatible DB columns.
export const outfitTop=(outfit?:string)=>outfit?.split('|')[0] || 'streetwear';
export const outfitPants=(outfit?:string)=>outfit?.split('|')[1]===DAKAR_PANTS ? DAKAR_PANTS : 'original';
export const outfitShoes=(outfit?:string):ShoeStyle=>SHOE_STYLES.find(id=>id===outfit?.split('|')[2]) ?? 'original';
export const combineOutfit=(top:string,pants:string,shoes:ShoeStyle=outfitShoes(top))=>outfitTop(top)+(shoes!=='original' ? `|${pants===DAKAR_PANTS ? DAKAR_PANTS : 'original'}|${shoes}` : pants===DAKAR_PANTS ? `|${DAKAR_PANTS}` : '');
type Panel = {position:number[];normal:number[];weights:Record<string,number>[];uv?:number[];sourceVertex?:number[];color?:number[];skin?:boolean;roughness?:number;name?:string};
export type ModularTopData = {id:string;coveredPolygons:number[][];expectedCoveredTriangles:number;panels:Panel[]};
let pending:Promise<ModularTopData> | undefined;
let pantsPending:Promise<ModularTopData> | undefined;
let shoesPending:Promise<{variants:Record<string,ModularTopData>}> | undefined;
export function loadModularShoes() {
  return shoesPending ??= fetch('/avatars/customization/shoes.json?v=1').then(r=>{
    if(!r.ok) throw new Error('Modular shoes unavailable');return r.json() as Promise<{variants:Record<string,ModularTopData>}>;
  }).catch(error=>{shoesPending=undefined;throw error;});
}
export function loadModularPants():Promise<ModularTopData> {
  return pantsPending ??= fetch('/avatars/customization/dakar-pants.json?v=1').then(r=>{
    if(!r.ok) throw new Error('Modular pants unavailable');return r.json() as Promise<ModularTopData>;
  }).catch(error=>{pantsPending=undefined;throw error;});
}
export function loadModularTop():Promise<ModularTopData> {
  return pending ??= fetch("/avatars/customization/indigo-top.json?v=1").then(r=>{
    if(!r.ok) throw new Error("Modular top unavailable");
    return r.json() as Promise<ModularTopData>;
  }).catch(error=>{pending=undefined;throw error;});
}
export const triangleKey=(ids:number[])=>ids.slice().sort((a,b)=>a-b).join(",");

/** Accept either diagonal of a source quad: FBX and Blender triangulate differently. */
export function coveredTopTriangles(data:ModularTopData):Set<string> {
  const keys=new Set<string>();
  for(const polygon of data.coveredPolygons) {
    for(let a=0;a<polygon.length-2;a++)for(let b=a+1;b<polygon.length-1;b++)for(let c=b+1;c<polygon.length;c++) {
      keys.add(triangleKey([polygon[a],polygon[b],polygon[c]]));
    }
  }
  return keys;
}

/** Each panel reuses the player's bind matrix and bone weights, not a rigid torso attachment. */
export function attachModularTop(source:THREE.SkinnedMesh,data:ModularTopData) {
  const pants=data.id===DAKAR_PANTS;
  const shoes=data.id==='everyday-sneakers' || data.id==='leather-sandals';
  const boneIds=new Map(source.skeleton.bones.map((bone,index)=>[bone.name,index]));
  const sourceVertices=new Map<number,number>();
  const bodyIds=source.geometry.getAttribute('sourceBodyIndex');
  if(bodyIds)for(let i=0;i<bodyIds.count;i++)if(bodyIds.getX(i)>=0 && !sourceVertices.has(bodyIds.getX(i)))sourceVertices.set(bodyIds.getX(i),i);
  data.panels.forEach((panel,index)=>{
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(panel.position,3));
    geometry.setAttribute("normal",new THREE.Float32BufferAttribute(panel.normal,3));
    if(panel.uv) geometry.setAttribute('uv',new THREE.Float32BufferAttribute(panel.uv,2));
    const indices:number[]=[],weights:number[]=[];
    for(const [vertex,influences] of panel.weights.entries()) {
      const sourceId=panel.sourceVertex ? sourceVertices.get(panel.sourceVertex[vertex]) : undefined;
      if(sourceId!==undefined) {
        const si=source.geometry.getAttribute('skinIndex'),sw=source.geometry.getAttribute('skinWeight');
        for(let k=0;k<4;k++){indices.push(si.getComponent(sourceId,k));weights.push(sw.getComponent(sourceId,k));}
        continue;
      }
      const entries=Object.entries(influences);
      if(entries.length>4) throw new Error("Garment exceeds four influences");
      for(let i=0;i<4;i++) {
        const entry=entries[i];const bone=entry ? boneIds.get(entry[0].replace(/:/g,"")) : 0;
        if(bone===undefined) throw new Error(`Garment bone missing: ${entry?.[0]}`);
        indices.push(bone);weights.push(entry?.[1] ?? 0);
      }
    }
    geometry.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(indices,4));
    geometry.setAttribute("skinWeight",new THREE.Float32BufferAttribute(weights,4));
    const material=panel.skin
      ? new THREE.MeshPhongMaterial({color:0x8b512f,specular:0x060606,shininess:8,side:THREE.DoubleSide})
      : new THREE.MeshStandardMaterial({color:panel.color ? new THREE.Color().setRGB(panel.color[0],panel.color[1],panel.color[2],THREE.SRGBColorSpace) : index===0 ? 0x264061 : 0xba965c,roughness:panel.roughness ?? (index===0 ? .88 : .75),metalness:0,side:THREE.DoubleSide});
    if(pants && index===0) {
      material.color.set(0xffffff);
      const texture=new THREE.TextureLoader().load('/avatars/customization/dakar-pants-print.png');
      texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.anisotropy=4;material.map=texture;
    }
    const mesh=new THREE.SkinnedMesh(geometry,material);
    mesh.name=shoes ? panel.name ?? `shoe-${data.id}-${index}` : pants ? (index===0 ? 'modular-dakar-pants' : 'modular-dakar-pants-trim') : (index===0 ? "modular-indigo-top" : "modular-indigo-trim");
    if(shoes) {mesh.userData.modularShoes=data.id;mesh.userData.shoeSkin=!!panel.skin;}
    else mesh.userData[pants ? 'modularPants' : 'modularTop']=true;
    mesh.visible=false;mesh.castShadow=true;mesh.receiveShadow=true;
    // A small garment's bind-pose sphere is not a safe culling bound when the
    // character lies down. Let the enclosing character determine visibility.
    mesh.frustumCulled=false;
    mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);
    mesh.bindMode=source.bindMode;mesh.bind(source.skeleton,source.bindMatrix);
    source.parent!.add(mesh);
  });
}
