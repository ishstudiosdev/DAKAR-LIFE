import * as T from 'three';

/** Preview-only secondary motion. Colliders follow the animated torso, not the camera. */
export function installBraidMotion(root:T.Object3D){
 let hair:T.Mesh|undefined;root.traverse(o=>{if(o instanceof T.Mesh&&o.name==='MeshyCornrows')hair=o;});
 if(!hair)return ()=>{};
 const mesh=hair;
 const bone=(name:string)=>root.getObjectByName(name)||root.getObjectByName(name.replaceAll('.',''));
 const chest=bone('DEF-spine.003'),head=bone('DEF-spine.006');
 const centers=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 const radii=[new T.Vector3(.19,.23,.145),new T.Vector3(.11,.09,.105),new T.Vector3(.11,.09,.105)];
 const sway={value:new T.Vector2()},cu={value:centers},ru={value:radii};
 for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
  const m=material as T.MeshStandardMaterial;
  // Alpha test avoids blended triangle sorting artifacts along the braid silhouettes.
  m.transparent=false;m.alphaTest=.45;m.depthWrite=true;m.side=T.DoubleSide;
  m.onBeforeCompile=shader=>{
   shader.uniforms.braidSway=sway;shader.uniforms.braidCenters=cu;shader.uniforms.braidRadii=ru;
   shader.vertexShader='uniform vec2 braidSway;\nuniform vec3 braidCenters[3];\nuniform vec3 braidRadii[3];\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    float loose = 1.0-smoothstep(1.24,1.35,position.y);
    transformed.x += braidSway.x*loose*loose;
    transformed.z += braidSway.y*loose*loose;
    if(loose>0.001){
     for(int pass=0;pass<2;pass++)for(int i=0;i<3;i++){
      vec3 delta=transformed-braidCenters[i];
      vec3 q=delta/braidRadii[i];float d=length(q);
      if(d<1.0){
       vec3 outside=braidCenters[i]+(d>.0001?q/d:vec3(0.,0.,1.))*braidRadii[i];
       transformed=mix(transformed,outside,smoothstep(0.0,.35,loose));
      }
     }
    }`);
  };m.customProgramCacheKey=()=> 'vertex-braids-collision-v2';m.needsUpdate=true;
 }
 const inv=new T.Matrix4(),p=new T.Vector3(),previous=new T.Vector3(),velocity=new T.Vector2();let ready=false;
 return (dt:number)=>{
  root.updateMatrixWorld(true);inv.copy(mesh.matrixWorld).invert();
  // Calculate in mesh coordinates so height scaling applies exactly once.
  const origin=new T.Vector3(0,1.27,0);
  if(chest){chest.getWorldPosition(origin);origin.applyMatrix4(inv);}
  centers[0].copy(origin).add(new T.Vector3(0,-.10,0));
  centers[1].copy(origin).add(new T.Vector3(-.15,-.025,0));
  centers[2].copy(origin).add(new T.Vector3(.15,-.025,0));
  const build=(mesh as T.SkinnedMesh).morphTargetDictionary;
  const weights=mesh.morphTargetInfluences;
  const torso=build&&weights?weights[build['Large Torso']]||0:0;
  radii[0].set(.19+torso*.045,.23,.145+torso*.045);
  if(head){head.getWorldPosition(p);p.applyMatrix4(inv);}
  if(!ready){previous.copy(p);ready=true;}
  const step=Math.min(Math.max(dt,.001),1/30);
  const targetX=T.MathUtils.clamp(-(p.x-previous.x)/step*.045,-.018,.018);
  const targetZ=T.MathUtils.clamp(-(p.z-previous.z)/step*.045,-.014,.014);
  velocity.x+=(90*(targetX-sway.value.x)-16*velocity.x)*step;
  velocity.y+=(90*(targetZ-sway.value.y)-16*velocity.y)*step;
  sway.value.addScaledVector(velocity,step);previous.copy(p);
 };
}

