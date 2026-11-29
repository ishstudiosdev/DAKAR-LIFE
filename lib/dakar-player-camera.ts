import * as THREE from 'three';

export type PlayerCameraMode = 'classic' | 'third-person';
export const PLAYER_CAMERA_STORAGE = 'dakarlife-player-camera-v1';

/** Screen-space cutaway works on merged buildings, foliage and imported assets alike.
 * Only city materials receive it; characters are deliberately excluded. */
export function createPlayerCutaway() {
  const uniforms = {
    playerCutaway: {value: 0},
    playerCapsule: {value: new THREE.Vector4()}, playerRadius: {value: 0},
    playerDepth: {value: 0}, playerGround: {value: 0},
  };
  const patched = new Map<THREE.Material,{compile:THREE.Material['onBeforeCompile'];key:THREE.Material['customProgramCacheKey']}>();
  const low=new THREE.Vector3(),high=new THREE.Vector3(),near=new THREE.Vector3(),direction=new THREE.Vector3(),viewPosition=new THREE.Vector3();
  return {
    attach(root:THREE.Object3D) {
      root.traverse(object=>{
        if(!(object instanceof THREE.Mesh))return;
        for(const material of Array.isArray(object.material)?object.material:[object.material]){
          if(patched.has(material))continue;
          const compile=material.onBeforeCompile,key=material.customProgramCacheKey;
          const signature=key.call(material);
          patched.set(material,{compile,key});
          material.onBeforeCompile=function(shader:Parameters<THREE.Material['onBeforeCompile']>[0],renderer:THREE.WebGLRenderer){
            compile.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);
            shader.vertexShader=`varying float playerWorldY;\n${shader.vertexShader}`.replace('#include <project_vertex>',`#include <project_vertex>
vec4 playerWorldPosition = vec4(transformed,1.0);
#ifdef USE_BATCHING
playerWorldPosition = batchingMatrix * playerWorldPosition;
#endif
#ifdef USE_INSTANCING
playerWorldPosition = instanceMatrix * playerWorldPosition;
#endif
playerWorldY = (modelMatrix * playerWorldPosition).y;`);
            shader.fragmentShader=`varying float playerWorldY;
uniform float playerGround;
uniform float playerCutaway;
uniform vec4 playerCapsule;
uniform float playerRadius;
uniform float playerDepth;
${shader.fragmentShader}`.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
if (playerCutaway > 0.5 && gl_FragCoord.z < playerDepth && playerWorldY > playerGround) {
  vec2 a = playerCapsule.xy, b = playerCapsule.zw;
  vec2 segment = b-a;
  float t = clamp(dot(gl_FragCoord.xy-a,segment)/max(dot(segment,segment),0.001),0.0,1.0);
  float edge = distance(gl_FragCoord.xy,a+t*segment)/max(playerRadius,1.0);
  // Fully clear the character, then feather the outer edge with stable dithering.
  float coverage = smoothstep(0.78,1.0,edge);
  float noise = fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
  if (coverage < 0.001 || noise > coverage) discard;
}`);
          };
          material.customProgramCacheKey=()=>signature+':player-cutaway-v1';material.needsUpdate=true;
        }
      });
    },
    update(camera:THREE.PerspectiveCamera,position:THREE.Vector3,width:number,height:number,enabled:boolean){
      uniforms.playerCutaway.value=enabled?1:0;if(!enabled)return;
      camera.updateMatrixWorld();
      low.copy(position);low.y+=.25;low.project(camera);
      high.copy(position);high.y+=2.3;high.project(camera);
      uniforms.playerCapsule.value.set((low.x+1)*width/2,(low.y+1)*height/2,(high.x+1)*width/2,(high.y+1)*height/2);
      direction.subVectors(camera.position,position).normalize();
      // Include scenery close to the player's depth, while preserving the floor.
      near.copy(position).addScaledVector(direction,-1.35).project(camera);
      uniforms.playerDepth.value=(near.z+1)/2;
      uniforms.playerGround.value=position.y+.04;
      const depth=Math.max(.3,-viewPosition.copy(position).applyMatrix4(camera.matrixWorldInverse).z);
      uniforms.playerRadius.value=height*camera.projectionMatrix.elements[5]*1.3/(2*depth)+6;
    },
    get materialCount(){return patched.size;},
    get active(){return uniforms.playerCutaway.value===1;},
    dispose(){for(const [m,original]of patched){m.onBeforeCompile=original.compile;m.customProgramCacheKey=original.key;m.needsUpdate=true;}patched.clear();},
  };
}

/** Cache static bounds separately from traffic so the street camera only tests nearby meshes. */
export function createCameraCollision(root: THREE.Object3D) {
  type Obstacle = { mesh: THREE.Mesh; bounds: THREE.Box3 };
  const fixed: Obstacle[] = [], nearby: Obstacle[] = [];
  const moving: (Obstacle & { matrix: THREE.Matrix4 })[] = [];
  let movingRoots: readonly THREE.Object3D[] = [];
  const region = new THREE.Box3(), segment = new THREE.Box3();
  const ray = new THREE.Raycaster(), hits: THREE.Intersection[] = [], candidates: THREE.Mesh[] = [];
  const start = new THREE.Vector3(), direction = new THREE.Vector3(), reverse = new THREE.Vector3();
  const oldStart = new THREE.Vector3(), oldEnd = new THREE.Vector3();
  let fixedDistance = 0, cached = false;
  const offsets = [[0, 0], [.22, 0], [-.22, 0], [0, .22], [0, -.22]];

  function clearance(obstacles: Obstacle[], target: THREE.Vector3, length: number) {
    let safe = length;
    if (!obstacles.length) return safe;
    for (const [x, y] of offsets) {
      start.copy(target); start.x += x; start.y += y;
      ray.set(start, direction);
      candidates.length = 0;
      for (const {mesh, bounds} of obstacles) {
        if (mesh.visible && segment.intersectsBox(bounds) && ray.ray.intersectsBox(bounds)) candidates.push(mesh);
      }
      if (!candidates.length) continue;
      hits.length = 0; ray.intersectObjects(candidates, false, hits);
      for (const h of hits) if (h.distance > .02) safe = Math.min(safe, Math.max(.18, h.distance - .3));
      start.addScaledVector(direction, length); ray.set(start, reverse);
      hits.length = 0; ray.intersectObjects(candidates, false, hits);
      for (const h of hits) {
        const fromTarget = length - h.distance;
        if (fromTarget > .02) safe = Math.min(safe, Math.max(.18, fromTarget - .3));
      }
    }
    return safe;
  }

  return {
    refresh(movers: readonly THREE.Object3D[] = [root]) {
      fixed.length = moving.length = nearby.length = 0;
      region.makeEmpty(); cached = false; movingRoots = movers;
      const movable = new Set<THREE.Object3D>();
      for (const mover of movers) mover.traverse(o => movable.add(o));
      root.updateWorldMatrix(true, true);
      root.traverse(mesh => {
        if (!(mesh instanceof THREE.Mesh)) return;
        const bounds = new THREE.Box3().setFromObject(mesh);
        if (movable.has(mesh)) moving.push({mesh, bounds, matrix: mesh.matrixWorld.clone()});
        else fixed.push({mesh, bounds});
      });
    },
    distance(target: THREE.Vector3, desired: THREE.Vector3) {
      const length = target.distanceTo(desired);
      if (length < .01) return length;
      direction.subVectors(desired, target).normalize(); reverse.copy(direction).negate();
      ray.near = 0; ray.far = length + .25;
      segment.makeEmpty().expandByPoint(target).expandByPoint(desired).expandByScalar(.5);
      if (!region.containsBox(segment)) {
        region.copy(segment).expandByScalar(16);
        nearby.length = 0;
        for (const item of fixed) if (region.intersectsBox(item.bounds)) nearby.push(item);
        cached = false;
      }
      if (!cached || !target.equals(oldStart) || !desired.equals(oldEnd)) {
        fixedDistance = clearance(nearby, target, length);
        oldStart.copy(target); oldEnd.copy(desired); cached = true;
      }
      for (const mover of movingRoots) mover.updateWorldMatrix(true, true);
      for (const item of moving) if (!item.matrix.equals(item.mesh.matrixWorld)) {
        item.bounds.setFromObject(item.mesh); item.matrix.copy(item.mesh.matrixWorld);
      }
      return Math.min(fixedDistance, clearance(moving, target, length));
    },
  };
}
