import * as THREE from 'three';

export type MaterialRole = 'plaster' | 'roof' | 'asphalt' | 'paving' | 'wood' | 'fabric' | 'stone' | 'grass' | 'bark' | 'paint' | 'metal' | 'glass' | 'ceramic';
export type DakarMaterialLibrary = ReturnType<typeof createDakarMaterials>;
const SURFACES: Partial<Record<MaterialRole, {metres:number;normal:number;roughness:number}>> = {
  plaster:{metres:2.2,normal:.36,roughness:.92}, roof:{metres:2,normal:.7,roughness:.9},
  asphalt:{metres:3,normal:.45,roughness:.95}, paving:{metres:2,normal:.5,roughness:.9},
  wood:{metres:2,normal:.28,roughness:.68}, fabric:{metres:.7,normal:.28,roughness:.92}, stone:{metres:2,normal:.45,roughness:.9},
};
/** Shared real CC0 color/normal/roughness maps; map UVs are measured in metres. */
export function createDakarMaterials(options: { surfaces?: MaterialRole[]; grass?: boolean; streamTextures?: boolean } = {}) {
  const loader = new THREE.TextureLoader(), ownedTextures = new Set<THREE.Texture>(), cache = new Map<string, THREE.MeshStandardMaterial>();
  const maps = new Map<MaterialRole, {map:THREE.Texture;normalMap:THREE.Texture;roughnessMap:THREE.Texture}>(), failures: string[] = [];
  let disposed = false;
  const jobs:Promise<void>[]=[];
  const pending = new Set<() => void>();
  const neutral = (normal: boolean) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = normal ? '#8080ff' : '#ffffff'; ctx.fillRect(0, 0, 1, 1);
    return canvas;
  };
  const white = options.streamTextures ? neutral(false) : undefined;
  const flatNormal = options.streamTextures ? neutral(true) : undefined;
  const texture = (url:string,color:boolean) => {
    let map!: THREE.Texture;
    jobs.push(new Promise<void>((resolve,reject)=>{
      pending.add(resolve);
      map=loader.load(url,loaded=>{
        pending.delete(resolve);if(disposed)loaded.dispose();resolve();
      },undefined,()=>{
        pending.delete(resolve);failures.push(url);
        if(disposed||options.streamTextures)resolve();else reject(new Error('Texture failed: '+url));
      });
    }));
    map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    map.wrapS=map.wrapT=THREE.RepeatWrapping; map.anisotropy=8; ownedTextures.add(map);
    if(white&&!map.image){map.image=url.includes('-normal.')?flatNormal:white;map.needsUpdate=true;}
    return map;
  };
  for(const role of options.surfaces ?? Object.keys(SURFACES) as MaterialRole[])maps.set(role,{map:texture(`/materials/dakar/${role}-color.jpg`,true),normalMap:texture(`/materials/dakar/${role}-normal.jpg`,false),roughnessMap:texture(`/materials/dakar/${role}-roughness.jpg`,false)});
  // Original neutral surfaces are reserved for furniture; city materials keep
  // their existing photographic maps. Preload so ready includes these channels.
  const furnitureMaps=new Map<MaterialRole,{map:THREE.Texture;normalMap:THREE.Texture;roughnessMap:THREE.Texture}>();
  for(const role of ['fabric','wood'] as const)furnitureMaps.set(role,{map:texture(`/materials/furniture/${role}-color.png`,true),normalMap:texture(`/materials/furniture/${role}-normal.png`,false),roughnessMap:texture(`/materials/furniture/${role}-roughness.png`,false)});
  const grassMap=options.grass === false ? null : texture('/models/foliage/grass.jpg',true);
  const ready=Promise.all(jobs.map((job)=>job.catch(()=>undefined))).then(()=>undefined);
  // Attach a rejection observer immediately; consumers can still await the original promise.
  void ready.catch(()=>{});
  const material=(role:MaterialRole,color?:string)=>{
    const key=role+':'+(color??'');let mat=cache.get(key);if(mat)return mat;
    const base=new THREE.Color(color??'#ffffff'),hsl={h:0,s:0,l:0};base.getHSL(hsl);
    if(role!=='glass'&&role!=='metal')base.setHSL(hsl.h,Math.min(hsl.s*.62,.35),hsl.l);
    const surface=SURFACES[role];
    if(surface){
      // Photographic albedo carries the material colour; tint is restrained to retain detail.
      base.lerp(new THREE.Color('#ffffff'),role==='plaster'?.28:.73);
      mat=new THREE.MeshStandardMaterial({color:base,...maps.get(role),normalScale:new THREE.Vector2(surface.normal,surface.normal),roughness:surface.roughness,metalness:0});
    }else if(role==='grass')mat=new THREE.MeshStandardMaterial({color:color?base:'#b4b6a0',map:grassMap,roughness:1});
    else if(role==='glass')mat=new THREE.MeshStandardMaterial({color:base.lerp(new THREE.Color('#90a8a9'),.4),roughness:.16,metalness:.24});
    else if(role==='metal')mat=new THREE.MeshStandardMaterial({color:base,roughness:.48,metalness:.65});
    else mat=new THREE.MeshStandardMaterial({color:base,roughness:role==='bark'?.95:.74});
    mat.name=`Dakar ${role} ${color??'natural'}`;mat.userData.materialRole=role;cache.set(key,mat);return mat;
  };
  const furnitureMaterial=(role:MaterialRole,color?:string)=>{
    const surface=furnitureMaps.get(role);
    if(!surface)return material(role,color);
    const key='furniture:'+role+':'+(color??'');let mat=cache.get(key);if(mat)return mat;
    const strength=role==='fabric'?.08:.16;
    mat=new THREE.MeshStandardMaterial({color:color??'#ffffff',...surface,normalScale:new THREE.Vector2(strength,strength),roughness:role==='fabric'?.92:.74,metalness:0});
    mat.name=`Dakar furniture ${role} ${color??'natural'}`;mat.userData.materialRole=role;cache.set(key,mat);return mat;
  };
  const neighborhoodMaterial=(role:string,color:string)=>{const key='neighborhood:'+role+':'+color;let m=cache.get(key);if(m)return m;const original=material(role==='leaf'?'paint':role as MaterialRole,color);m=original.clone();m.color.set(color);m.map=null;m.roughness=.87;if(role==='leaf')m.side=THREE.DoubleSide;m.name=key;m.userData.materialRole=role;cache.set(key,m);return m;};
  return {ready,failures,material,furnitureMaterial,neighborhoodMaterial,dispose(){disposed=true;for(const finish of pending)finish();pending.clear();ownedTextures.forEach(t=>t.dispose());cache.forEach(m=>m.dispose());},get textureCount(){return ownedTextures.size;},get materialCount(){return cache.size;}};
}

function inferRole(mesh:THREE.Mesh,material:THREE.MeshStandardMaterial,defaultRole?:MaterialRole):MaterialRole {
  const name=(mesh.name+' '+material.name).toLowerCase();
  if(/roof|tile|terracotta|hip/.test(name))return 'roof';
  if(/asphalt|road/.test(name))return 'asphalt';
  if(/plaster|wall|facade|cornice|shell/.test(name))return 'plaster';
  if(/wood|timber|plank|floorboard|cabinet|shelf|bench|table|door/.test(name))return 'wood';
  if(/fabric|cloth|linen|upholst|cushion|pillow|blanket|rug|sofa|bed/.test(name))return 'fabric';
  if(/glass|window|mirror|lens/.test(name))return 'glass';
  if(/grass|lawn/.test(name))return 'grass';
  if(/leaf|leaves|flower|foliage|plant|skin|fruit|vegetable/.test(name))return 'paint';
  if(/bark|trunk|branch/.test(name))return 'bark';
  if(/metal|steel|bronze|brass|rail|chrome|lamp/.test(name))return 'metal';
  if(/pav|sidewalk|curb|kerb/.test(name))return 'paving';
  if(/stone|concrete|ceramic|tile|floor/.test(name))return 'stone';
  if(material.metalness>.35)return 'metal';
  return defaultRole??'paint';
}
/** Project at a fixed physical texel density before static material batching. */
export function applyDakarMaterials(root:THREE.Object3D,library:DakarMaterialLibrary,defaultRole?:MaterialRole) {
  root.updateWorldMatrix(true,true);
  const position=new THREE.Vector3(),normal=new THREE.Vector3(),normalMatrix=new THREE.Matrix3();
  root.traverse(o=>{
    if(!(o instanceof THREE.Mesh)||o instanceof THREE.SkinnedMesh||o.userData.dakarTextured)return;
    const original=Array.isArray(o.material)?o.material:[o.material];
    const explicit=o.userData.materialRole as MaterialRole|undefined;
    if(original.some(m=>!(m instanceof THREE.MeshStandardMaterial)||m.map)&&!explicit)return;
    const source=original[0] as THREE.MeshStandardMaterial;
    const role=explicit??source.userData.materialRole as MaterialRole|undefined??inferRole(o,source,defaultRole);
    o.material=original.map(m=>library.material(role,'#'+(m as THREE.MeshStandardMaterial).color.getHexString()));
    if(!Array.isArray(original)||original.length===1)o.material=(o.material as THREE.Material[])[0];
    const metres=SURFACES[role]?.metres??(role==='grass'?3:1);
    if(SURFACES[role]||role==='grass'){
      const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),uv=new Float32Array(p.count*2);
      normalMatrix.getNormalMatrix(o.matrixWorld);
      // A whole triangle uses one projection. Switching projection at individual
      // bevel vertices stretched UVs and made smooth corners look fractured.
      for(let triangle=0;triangle<p.count;triangle+=3){
        normal.set(0,0,0);
        for(let vertex=triangle;vertex<triangle+3;vertex++){normal.x+=n.getX(vertex);normal.y+=n.getY(vertex);normal.z+=n.getZ(vertex);}
        normal.applyMatrix3(normalMatrix).normalize();
        const ax=Math.abs(normal.x),ay=Math.abs(normal.y),az=Math.abs(normal.z);
        for(let i=triangle;i<triangle+3;i++){
        position.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
        if(ay>=ax&&ay>=az){uv[i*2]=position.x/metres;uv[i*2+1]=-position.z/metres;}
        else if(ax>az){uv[i*2]=position.z/metres;uv[i*2+1]=position.y/metres;}
        else{uv[i*2]=position.x/metres;uv[i*2+1]=position.y/metres;}
        }
      }
      geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));o.geometry=geometry;
    }
    o.userData.dakarTextured=true;
  });
}
