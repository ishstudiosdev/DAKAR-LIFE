import * as THREE from "three";
import {prepareFacialCustomization,applyFacialCustomization} from './facial-customization';
import type {FacialFeatures} from './facial-features';
import { loadModularTop, loadModularPants, loadModularShoes, coveredTopTriangles, triangleKey, attachModularTop, INDIGO_TOP, DAKAR_PANTS, outfitTop, outfitPants, outfitShoes } from "./modular-top";

type HairData = { regions: Record<string, number[][]>; position: number[]; normal: number[]; scalpPosition: number[]; scalpNormal: number[]; scalpUv: number[]; scalpColor: number[] };
let dataPromise: Promise<HairData> | undefined;
type HeadMesh = { position: number[]; normal: number[]; name?: string; bindPosition?: number[]; weights?: Record<string,number>[]; border?: boolean[]; normalAnchor?: number[]; normalBlend?: number[] };
type HeadData = { ears: HeadMesh[]; skull: HeadMesh; retouch: number[][]; skinBody: number[][]; skin: number[]; hairPosition: number[] };
let headPromise: Promise<HeadData> | undefined;
const key = (x: number, y: number, z: number) => [x,y,z].map(v => Math.floor(v / .04)).join(",");

/** Split only known accessory triangles; eye and face vertices stay untouched. */
export async function preparePlayerCustomization(model: THREE.Group) {
  const data: HairData = await (dataPromise ??= fetch("/avatars/customization/cornrows-source.json?v=2").then(r => { if (!r.ok) throw new Error("Hair asset unavailable"); return r.json() as Promise<HairData>; }));
  const repaired = await (headPromise ??= fetch("/avatars/customization/head-rebuild.json?v=2").then(r => { if (!r.ok) throw new Error("Head asset unavailable"); return r.json() as Promise<HeadData>; }));
  const cleanup = new Map(repaired.retouch.map(p => [key(p[0],p[1],p[2]),p[3]]));
  const [top,pants,shoes]=await Promise.all([loadModularTop(),loadModularPants(),loadModularShoes()]);
  const covered=coveredTopTriangles(top);
  const coveredPants=coveredTopTriangles(pants);
  const bodyCells=new Map<string,number[][]>();
  for(const [index,p] of repaired.skinBody.entries()) {
    const id=key(p[0],p[1],p[2]);const cell=bodyCells.get(id) ?? [];
    cell.push([...p,index]);bodyCells.set(id,cell);
  }
  const skinUniform={value:new THREE.Color().setRGB(...repaired.skin as [number,number,number])};
  model.userData.playerSkinUniform=skinUniform;
  const regions = Object.entries(data.regions).map(([name, points]) => {
    const cells = new Map<string, number[][]>();
    for(const p of points) { const k=key(p[0],p[1],p[2]); const cell=cells.get(k) ?? []; cell.push(p); cells.set(k,cell); }
    return {name,cells};
  });
  model.traverse(o => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    const geometry = o.geometry;
    const positions = geometry.getAttribute("position");
    const original = Array.isArray(o.material) ? o.material[0] : o.material;
    const materials = [original, ...regions.map(() => original.clone())];
    const weights = new Float32Array(positions.count);
    const eligible = new Float32Array(positions.count);
    const bodyIndices=new Int32Array(positions.count).fill(-1);
    for(let i=0;i<positions.count;i++) weights[i]=cleanup.get(key(positions.getX(i),positions.getY(i),positions.getZ(i))) ?? 0;
    for(let i=0;i<positions.count;i++) {
      const x=positions.getX(i), y=positions.getY(i), z=positions.getZ(i);
      const cx=Math.floor(x/.04),cy=Math.floor(y/.04),cz=Math.floor(z/.04);
      outer:for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++) {
        const match=bodyCells.get(`${cx+a},${cy+b},${cz+c}`)?.find(p=>(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2<.001**2);
        if(match) {
          eligible[i]=1;bodyIndices[i]=match[3];break outer;
        }
      }
    }
    geometry.setAttribute("headCleanup",new THREE.BufferAttribute(weights,1));
    geometry.setAttribute("skinEligible",new THREE.BufferAttribute(eligible,1));
    geometry.setAttribute('sourceBodyIndex',new THREE.Int32BufferAttribute(bodyIndices,1));
    original.onBeforeCompile = (shader: {vertexShader: string; fragmentShader: string; uniforms: Record<string,unknown>}) => {
      shader.uniforms.playerSkinTone=skinUniform;
      shader.vertexShader = "attribute float headCleanup; attribute float skinEligible; varying float vHeadCleanup; varying float vSkinEligible;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvHeadCleanup = headCleanup; vSkinEligible = skinEligible;");
      // The atlas contains clothes and skin together. Its warm skin chroma is
      // the mask, restricted to the source body mesh (never eyes/accessories).
      // Replace baked light on skin, but retain lip paint and every garment.
      shader.fragmentShader = "uniform vec3 playerSkinTone; varying float vHeadCleanup; varying float vSkinEligible;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
float warmSkin = smoothstep(1.85, 2.25, diffuseColor.r / max(diffuseColor.g, 0.001)) * (1.0-smoothstep(0.78,0.95,diffuseColor.b/max(diffuseColor.g,0.001)));
float skinCoverage = max(vHeadCleanup, vSkinEligible * warmSkin);
diffuseColor.rgb = mix(diffuseColor.rgb, playerSkinTone, skinCoverage);`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>","vec3 cleanHeadNormal = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, cleanHeadNormal, skinCoverage));");
      shader.fragmentShader = shader.fragmentShader.replace("#include <lights_phong_fragment>","#include <lights_phong_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(0.025), skinCoverage);\nmaterial.specularShininess = mix(material.specularShininess, 8.0, skinCoverage);\nmaterial.specularStrength = mix(material.specularStrength, 1.0, skinCoverage);");
    };
    original.customProgramCacheKey = () => "full-body-skin-v2";
    original.needsUpdate = true;
    const coveredIndex=materials.length;
    const coveredMaterial=original.clone();
    coveredMaterial.onBeforeCompile=original.onBeforeCompile;
    coveredMaterial.customProgramCacheKey=original.customProgramCacheKey;
    materials.push(coveredMaterial);
    const pantsIndex=materials.length;
    const pantsMaterial=original.clone();pantsMaterial.onBeforeCompile=original.onBeforeCompile;pantsMaterial.customProgramCacheKey=original.customProgramCacheKey;
    materials.push(pantsMaterial);
    const shoesIndex=materials.length;
    const shoesMaterial=original.clone();shoesMaterial.onBeforeCompile=original.onBeforeCompile;shoesMaterial.customProgramCacheKey=original.customProgramCacheKey;
    materials.push(shoesMaterial);
    geometry.clearGroups();
    const counts: Record<string, number> = {};
    let last = -1, start = 0;
    const count = geometry.index?.count ?? positions.count;
    for (let i=0;i<count;i+=3) {
      const ids = [0,1,2].map(j => geometry.index ? geometry.index.getX(i+j) : i+j);
      const region = regions.findIndex(r => ids.every(id => {
        const x=positions.getX(id), y=positions.getY(id), z=positions.getZ(id);
        const cx=Math.floor(x/.04), cy=Math.floor(y/.04), cz=Math.floor(z/.04);
        for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) for(let c=-1;c<=1;c++) {
          const cell=r.cells.get(`${cx+a},${cy+b},${cz+c}`);
          if(cell?.some(p => (p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2 < .04**2)) return true;
        }
        return false;
      }));
      const isCovered=covered.has(triangleKey(ids.map(id=>bodyIndices[id])));
      const isPants=coveredPants.has(triangleKey(ids.map(id=>bodyIndices[id])));
      if(isCovered && isPants) throw new Error('Top/pants coverage overlaps');
      // Only the imported sole/upper islands are below 13 cm and outside the
      // body vertex map. Never hide the actual ankle or toes with the shoes.
      const isShoes=ids.every(id=>bodyIndices[id]<0 && positions.getY(id)<13);
      const material = isShoes ? shoesIndex : isPants ? pantsIndex : isCovered ? coveredIndex : region+1;
      if(isShoes) counts.modularShoes=(counts.modularShoes ?? 0)+1;
      if(isPants) counts.modularPants=(counts.modularPants ?? 0)+1;
      if(isCovered) counts.modularTop=(counts.modularTop ?? 0)+1;
      if (region >= 0) counts[regions[region].name] = (counts[regions[region].name] ?? 0)+1;
      if (material !== last) { if (last >= 0) geometry.addGroup(start,i-start,last); start=i;last=material; }
    }
    geometry.addGroup(start,count-start,last);
    o.material = materials;
    o.userData.customizationRegions = regions.map(r => r.name);
    o.userData.customizationCounts = counts;
    o.userData.coveredTopMaterialIndex=coveredIndex;
    o.userData.coveredPantsMaterialIndex=pantsIndex;
    o.userData.coveredShoesMaterialIndex=shoesIndex;
    if(counts.modularTop!==top.expectedCoveredTriangles) throw new Error(`Top coverage mismatch: ${counts.modularTop}/${top.expectedCoveredTriangles}`);
    if(counts.modularPants!==pants.expectedCoveredTriangles) throw new Error(`Pants coverage mismatch: ${counts.modularPants}/${pants.expectedCoveredTriangles}`);
  });
  const head = model.getObjectByName("mixamorigHead");
  if (!head) throw new Error("Player head bone missing");
  let skinMaterial: THREE.Material | undefined;
  let sourceMesh: THREE.SkinnedMesh | undefined;
  model.traverse(o => { if (o instanceof THREE.SkinnedMesh) { sourceMesh=o; skinMaterial = Array.isArray(o.material) ? o.material[0] : o.material; } });
  if(sourceMesh) attachModularTop(sourceMesh,top);
  if(sourceMesh) attachModularTop(sourceMesh,pants);
  if(sourceMesh) for(const variant of Object.values(shoes.variants)) attachModularTop(sourceMesh,variant);
  for (const scalp of [false,true]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(scalp ? repaired.skull.bindPosition ?? repaired.skull.position : repaired.hairPosition,3));
    geometry.setAttribute("normal",new THREE.Float32BufferAttribute(scalp ? repaired.skull.normal : data.normal,3));
    if (scalp) geometry.setAttribute("uv",new THREE.Float32BufferAttribute(data.scalpUv,2));
    const material = scalp && skinMaterial ? skinMaterial.clone() : new THREE.MeshStandardMaterial({color:0x100b08,roughness:.82,side:THREE.DoubleSide});
    if (scalp) {
      const skin = material as THREE.MeshPhongMaterial;
      skin.map = null; skin.normalMap = null; skin.specularMap = null;
      skin.color.setRGB(repaired.skin[0],repaired.skin[1],repaired.skin[2]); skin.vertexColors = false;
      skin.specular.setRGB(.025,.025,.025); skin.shininess = 8;
    }
    material.side = THREE.DoubleSide;
    let mesh: THREE.Mesh;
    if (scalp && sourceMesh && repaired.skull.weights) {
      const source=sourceMesh;
      // Blender and FBX have different split normals. Match the actual imported
      // border normals, not recalculated authoring normals, to avoid a cap line.
      if(repaired.skull.normalAnchor && repaired.skull.normalBlend) {
        const sourcePositions=source.geometry.getAttribute("position");
        const sourceNormals=source.geometry.getAttribute("normal");
        const normals=geometry.getAttribute("normal");
        const cache=new Map<string,THREE.Vector3>();
        for(let i=0;i<normals.count;i++) {
          const blend=repaired.skull.normalBlend[i];
          if(!blend) continue;
          const anchor=new THREE.Vector3().fromArray(repaired.skull.normalAnchor,i*3);
          const id=anchor.toArray().join(",");
          let normal=cache.get(id);
          if(!normal) {
            normal=new THREE.Vector3();
            for(let j=0;j<sourcePositions.count;j++) {
              const p=new THREE.Vector3().fromBufferAttribute(sourcePositions,j);
              if(p.distanceToSquared(anchor)<1e-7) normal.add(new THREE.Vector3().fromBufferAttribute(sourceNormals,j));
            }
            if(normal.lengthSq()<.001) throw new Error("Skull border normal has no source match");
            normal.normalize();cache.set(id,normal);
          }
          const n=new THREE.Vector3().fromBufferAttribute(normals,i).lerp(normal,blend).normalize();
          normals.setXYZ(i,n.x,n.y,n.z);
        }
      }
      const boneIndices=new Map(source.skeleton.bones.map((bone,index)=>[bone.name,index]));
      const indices: number[]=[], weights: number[]=[];
      for(const influences of repaired.skull.weights) {
        const entries=Object.entries(influences);
        if(entries.length>4) throw new Error("Skull exceeds four skin influences");
        for(let i=0;i<4;i++) {
          const entry=entries[i];
          const index=entry ? boneIndices.get(entry[0].replace(/:/g,"")) : 0;
          if(index===undefined) throw new Error(`Skull bone missing: ${entry?.[0]}`);
          indices.push(index);weights.push(entry?.[1] ?? 0);
        }
      }
      geometry.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(indices,4));
      geometry.setAttribute("skinWeight",new THREE.Float32BufferAttribute(weights,4));
      const skinned=new THREE.SkinnedMesh(geometry,material);
      skinned.position.copy(source.position);skinned.quaternion.copy(source.quaternion);skinned.scale.copy(source.scale);
      skinned.bindMode=source.bindMode;
      skinned.bind(source.skeleton,source.bindMatrix);
      source.parent!.add(skinned);
      mesh=skinned;
    } else {
      mesh=new THREE.Mesh(geometry,material);
      head.add(mesh);
    }
    mesh.name = scalp ? "reference-scalp" : "reference-cornrows";
    mesh.castShadow = true;
  }
  for(const ear of repaired.ears) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(ear.position,3));
    geometry.setAttribute("normal",new THREE.Float32BufferAttribute(ear.normal,3));
    const material = new THREE.MeshPhongMaterial({color:new THREE.Color().setRGB(repaired.skin[0],repaired.skin[1],repaired.skin[2]),specular:new THREE.Color().setRGB(.025,.025,.025),shininess:8,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geometry,material);mesh.name=ear.name ?? "repaired-ear";mesh.castShadow=true;head.add(mesh);
  }
  if(sourceMesh) prepareFacialCustomization(model,sourceMesh);
}

export function applyPlayerCustomization(model: THREE.Group, hairStyle?: string, accessory?: string, skinTone?: string, outfit?: string, facialFeatures?:Partial<FacialFeatures>) {
  applyFacialCustomization(model,facialFeatures);
  const uniform=model.userData.playerSkinUniform as {value:THREE.Color} | undefined;
  if(uniform && skinTone && /^#[0-9a-f]{6}$/i.test(skinTone)) uniform.value.set(skinTone);
  const braided = hairStyle === "braids";
  const indigo=outfitTop(outfit)===INDIGO_TOP;
  const printed=outfitPants(outfit)===DAKAR_PANTS;
  const shoes=outfitShoes(outfit);
  model.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    if(o.userData.modularTop) o.visible=indigo;
    if(o.userData.modularPants) o.visible=printed;
    if(o.userData.modularShoes) o.visible=o.userData.modularShoes===shoes;
    if(o.userData.shoeSkin && uniform) (o.material as THREE.MeshPhongMaterial).color.copy(uniform.value);
    if(Array.isArray(o.material) && typeof o.userData.coveredTopMaterialIndex==="number") o.material[o.userData.coveredTopMaterialIndex].visible=!indigo;
    if(Array.isArray(o.material) && typeof o.userData.coveredPantsMaterialIndex==='number') o.material[o.userData.coveredPantsMaterialIndex].visible=!printed;
    if(Array.isArray(o.material) && typeof o.userData.coveredShoesMaterialIndex==='number') o.material[o.userData.coveredShoesMaterialIndex].visible=shoes==='original';
    if (o.name === "reference-cornrows") o.visible = braided;
    if (o.name === "reference-scalp") o.visible = true;
    if(uniform && (o.name==="reference-scalp" || o.name.startsWith("HeadReference_Ear_"))) {
      (o.material as THREE.MeshPhongMaterial).color.copy(uniform.value);
    }
    const regions = o.userData.customizationRegions as string[] | undefined;
    if (!regions || !Array.isArray(o.material)) return;
    regions.forEach((r,i) => { o.material[i+1].visible = r === "hair" ? !braided && hairStyle !== "bald" : r === "glasses" ? accessory === "glasses" : accessory === "original"; });
  });
}
