// Experimental Dakar integration of Ultra Water; see LICENSE in this directory.
import * as THREE from 'three';
import {OceanSim, defaultOceanParams} from './water/OceanSim.js';
import {OceanSurface} from './water/OceanSurface.js';
import {bakeShoreMap} from './water/shoreMap.js';
import {bakeWaterTextures} from './water/bakeTextures.js';
import {SkySystem} from './scene/sky.js';
import {FloaterShadow} from './scene/floaterShadow.js';
import {WaveCaustics} from './water/Caustics.js';
import {UnderwaterPass} from './water/UnderwaterPass.js';
import {PlanarReflection} from './engine/PlanarReflection.js';
import {PostFX} from './engine/PostFX.js';
import {rockGeometry} from './scene/terrain.js';

export function createUltraDakar(renderer,scene,camera,sea,heightAt,coastEdge,coastGeometry){
  const gl=renderer.getContext();
  if(!renderer.capabilities.isWebGL2 || !gl.getExtension('EXT_color_buffer_float'))throw Error('UltraWater requires WebGL2 floating-point render targets');
  const previousMax=renderer.capabilities.maxTextures;
  renderer.capabilities.maxTextures=gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  const sky=new SkySystem(renderer);sky.params.elevation=50;sky.update();
  const shore=bakeShoreMap(heightAt,1024,256);
  const sim=new OceanSim(renderer,defaultOceanParams());
  const shadow=new FloaterShadow(8);shadow.clear(renderer);
  const surface=new OceanSurface(sim,shore,sky,shadow.uniforms);
  const unbounded=new URLSearchParams(location.search).get('waterArea')==='full';
  surface.uniforms.uDakarLimitOcean.value=unbounded?0:1;
  surface.uniforms.uShoreWave.value.set(.16,30,1,1);
  surface.uniforms.uAbsorption.value.set(.18,.045,.025);
  surface.uniforms.uGlint.value=.24;
  const textures=bakeWaterTextures(renderer);surface.uniforms.uFoamTex.value=textures.foam;
  surface.uniforms.uShadowMap.value=shadow.target.depthTexture;
  surface.uniforms.uShadowMatrix.value.makeTranslation(-10,-10,-10);
  const caustics=new WaveCaustics(renderer,sim),underwater=new UnderwaterPass(surface,camera,caustics.uniforms);
  const reflection=new PlanarReflection(0),post=new PostFX(renderer);
  post.params.bloomStrength=0;
  const waterScene=new THREE.Scene();waterScene.add(surface.mesh);
  // Beyond the animated water, one flat inexpensive surface preserves the horizon.
  const distantMaterial=new THREE.MeshBasicMaterial({color:surface.uniforms.uDakarDistantColor.value,toneMapped:false});
  const distantWater=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),distantMaterial);
  distantWater.rotation.x=-Math.PI/2;distantWater.position.y=-4.5;distantWater.visible=!unbounded;scene.add(distantWater);
  const beachGeo=new THREE.BufferGeometry();beachGeo.setAttribute('position',new THREE.Float32BufferAttribute(coastGeometry.positions,3));beachGeo.setAttribute('uv',new THREE.Float32BufferAttribute(coastGeometry.uvs,2));beachGeo.computeVertexNormals();
  const sand=new THREE.TextureLoader().load('/materials/dakar-neighborhoods/yoff-beach-sand-color.jpg');sand.colorSpace=THREE.SRGBColorSpace;sand.wrapS=sand.wrapT=THREE.RepeatWrapping;
  const beachMaterial=new THREE.MeshStandardMaterial({map:sand,color:'#f1dec0',roughness:1,side:THREE.DoubleSide});
  const beach=new THREE.Mesh(beachGeo,beachMaterial);beach.receiveShadow=true;scene.add(beach);
  // Reuse UltraWater's rock geometry along Dakar's west coast, beyond the walking beach.
  const rockMaterial=new THREE.MeshStandardMaterial({color:'#8b8272',roughness:.9,vertexColors:true});
  const rocks=new THREE.InstancedMesh(rockGeometry(),rockMaterial,9),rockMatrix=new THREE.Matrix4();
  [-65,-56,-39,-22,-8,7,24,43,61].forEach((z,i)=>{
    const radius=[1.4,2.2,1.2,1.8,1.3,2.1,1.2,1.8,1.4][i];
    rockMatrix.compose(new THREE.Vector3(coastEdge(z)-2.5,-.45,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,i*1.7,0)),new THREE.Vector3(radius,radius*.65,radius*.8));
    rocks.setMatrixAt(i,rockMatrix);
  });
  rocks.instanceMatrix.needsUpdate=true;scene.add(rocks);
  const oldBackground=scene.background;scene.background=null;scene.add(sky.background);
  sea.visible=false;
  let target=null,w=0,h=0,time=0,lastReflection=-Infinity;
  function resize(){
    const size=renderer.getDrawingBufferSize(new THREE.Vector2());
    if(size.x===w&&size.y===h)return;
    w=size.x;h=size.y;target?.dispose();lastReflection=-Infinity;
    target=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:2,depthTexture:new THREE.DepthTexture(w,h,THREE.FloatType)});
    surface.uniforms.uSceneColor.value=target.texture;surface.uniforms.uSceneDepth.value=target.depthTexture;
    surface.uniforms.uResolution.value.set(w,h);reflection.scale=.35;reflection.setSize(w,h);post.setSize(w,h);underwater.setSize(w,h);
  }
  return {
    render(dt,quality='balanced'){
      resize();time+=dt;sim.update(dt);if(camera.position.y<1.2)caustics.update(sky.sunDir);surface.update(camera,time%3600);
      const u=surface.uniforms;u.uCamSide.value=camera.position.y>.5?-1:camera.position.y<-.5?1:0;
      // Keep planar reflections, updating them less often in the mobile-friendly modes.
      const reflectionInterval=quality==='high'?0:quality==='performance'?.16:.08;
      if(camera.position.y>0&&time-lastReflection>=reflectionInterval){reflection.render(renderer,scene,camera);lastReflection=time;u.uReflection.value=reflection.target.texture;u.uReflMatrix.value=reflection.textureMatrix;}
      renderer.setRenderTarget(target);renderer.setClearColor(0,1);renderer.clear(true,true,false);renderer.render(scene,camera);
      renderer.autoClear=false;renderer.render(waterScene,camera);
      let frame=target.texture;if(camera.position.y<1.2)frame=underwater.render(renderer,target,camera.position.y<-.8);
      renderer.setRenderTarget(null);post.render(frame,dt);renderer.autoClear=true;
    },
    dispose(){
      sea.visible=true;scene.remove(sky.background,rocks,beach,distantWater);distantWater.geometry.dispose();distantMaterial.dispose();beachGeo.dispose();beachMaterial.dispose();sand.dispose();rocks.geometry.dispose();rockMaterial.dispose();scene.background=oldBackground;renderer.setRenderTarget(null);renderer.autoClear=true;renderer.capabilities.maxTextures=previousMax;
      target?.dispose();reflection.target.dispose();post.dispose();shadow.target.dispose();textures.foam.dispose();shore.texture.dispose();shore.travel.dispose();shore.surf.dispose();sky.cubeRT.dispose();sky.background.geometry.dispose();sky.background.material.dispose();surface.grids.forEach(g=>g.dispose());surface.material.dispose();
      for(const value of Object.values(sim)){if(value?.isWebGLRenderTarget)value.dispose();else if(Array.isArray(value))for(const entry of value.flat(Infinity))if(entry?.isWebGLRenderTarget)entry.dispose();}
      caustics.targets.forEach(t=>t.dispose());underwater.target?.dispose();underwater.lens.dispose();underwater.shaftRT.dispose();
    }
  };
}
