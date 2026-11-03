import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

/** The 40 m plaza is an editor object so it only appears on the Dakar map. */
export async function createRenaissancePark(): Promise<THREE.Group> {
  const root=new THREE.Group();root.name='Renaissance gathering plaza';
  const stone=new THREE.MeshStandardMaterial({color:'#d8c7a4',roughness:.92});
  const trim=new THREE.MeshStandardMaterial({color:'#ad9674',roughness:.9});
  const wood=new THREE.MeshStandardMaterial({color:'#795438',roughness:.9});
  const metal=new THREE.MeshStandardMaterial({color:'#414c45',roughness:.8});
  const loader=new GLTFLoader();
  const [monument,treeAsset,flowerAsset]=await Promise.all([loader.loadAsync('/models/dakar-city/renaissance-meshy.glb'),loader.loadAsync('/models/dakar-city/senegal-shade-tree.glb'),loader.loadAsync('/models/dakar-city/circular-flower-bed.glb')]);
  flowerAsset.scene.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(!(material instanceof THREE.MeshStandardMaterial))continue;
      // Lift the texture gently in shadow and enrich the flowers without changing the source asset.
      material.emissive.set('#ffffff');material.emissiveMap=material.map;material.emissiveIntensity=.2;material.roughness=.8;material.metalness=0;
      material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float flowerLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = clamp(mix(vec3(flowerLuma), diffuseColor.rgb, 1.45) * 1.18, 0.0, 1.0);`);};
      material.customProgramCacheKey=()=> 'renaissance-flower-vibrance-v2';material.needsUpdate=true;
    }
  });
  const flowerBounds=new THREE.Box3().setFromObject(flowerAsset.scene),flowerSize=flowerBounds.getSize(new THREE.Vector3()),flowerCenter=flowerBounds.getCenter(new THREE.Vector3());
  if(!flowerSize.x||!flowerSize.y||!flowerSize.z)throw new Error('Flower bed has invalid dimensions');
  const flowerScale=4.4/Math.max(flowerSize.x,flowerSize.z);
  const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh);return mesh;};
  add(new THREE.CylinderGeometry(20,20,.12,96),stone,0,.2,0);
  for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(7.2-i*.7,7.2-i*.7,.22,96),i%2?stone:trim,0,.32+i*.22,0);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=Math.cos(a)*16,z=Math.sin(a)*16;
    const flower=flowerAsset.scene.clone(true);flower.scale.setScalar(flowerScale);
    flower.position.set(-flowerCenter.x*flowerScale,.26-flowerBounds.min.y*flowerScale,-flowerCenter.z*flowerScale);
    flower.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.userData.preventStaticBake=true;}});
    const planter=new THREE.Group();planter.name='Circular flower bed';planter.position.set(x,0,z);planter.rotation.y=a;planter.add(flower);root.add(planter);
    if(i%2===0){const bx=x+Math.cos(a)*3,bz=z+Math.sin(a)*3;
      const bench=new THREE.Group();bench.position.set(bx,.45,bz);bench.rotation.y=-a;root.add(bench);
      for(const [y,z0,h] of [[.24,0,.14],[.68,-.27,.55]] as const){const part=new THREE.Mesh(new THREE.BoxGeometry(2.2,h,.14+(y===.24?.45:0)),wood);part.position.set(0,y,z0);bench.add(part);}
      for(const side of [-.82,.82]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.5,.45),metal);leg.position.set(side,0,0);bench.add(leg);}
    }
  }
  // Soft local fill keeps the plaza inviting without making the whole city brighter.
  for(const [x,z] of [[-12,-12],[12,-12],[-12,12],[12,12]]){const light=new THREE.PointLight('#fff0cf',18,24,2);light.position.set(x,6,z);root.add(light);}
  // Mark four curbside bays without implying that vehicle purchasing or parking is implemented.
  for(const x of [-29,29])for(const z of [-5,5]){
    const bay=add(new THREE.BoxGeometry(4,.025,8),new THREE.MeshStandardMaterial({color:'#a8a59a',roughness:1}),x,.16,z);
    bay.name='Parking bay';
    for(const side of [-1,1])add(new THREE.BoxGeometry(.09,.03,8),stone,x+side*1.85,.18,z);
  }
  const model=monument.scene;
  const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  if(!size.x||!size.y||!size.z)throw new Error('Monument model has invalid dimensions');
  const scale=Math.min(7/size.x,11/size.y,7/size.z);model.scale.setScalar(scale);model.position.set(-center.x*scale,1.2-box.min.y*scale,-center.z*scale);
  model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.userData.preventStaticBake=true;}});
  root.add(model);
  const trees=Array.from({length:8},()=>treeAsset.scene.clone(true));
  for(const [i,tree] of trees.entries()){
    const bounds=new THREE.Box3().setFromObject(tree),dims=bounds.getSize(new THREE.Vector3()),middle=bounds.getCenter(new THREE.Vector3());
    if(!dims.x||!dims.y||!dims.z)throw new Error('Shade tree has invalid dimensions');
    const factor=Math.min(5/dims.x,4.5/dims.y,5/dims.z);
    tree.scale.setScalar(factor);tree.position.set(-middle.x*factor,.53-bounds.min.y*factor,-middle.z*factor);
    tree.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.userData.preventStaticBake=true;}});
    const pivot=new THREE.Group();pivot.name='Senegal shade tree';const a=i*Math.PI/4;pivot.position.set(Math.cos(a)*16,0,Math.sin(a)*16);pivot.rotation.y=i*.73;pivot.add(tree);root.add(pivot);
  }
  return root;
}
