import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** High-detail effects are downloaded and allocated only when that preset is selected. */
export function createCityPostProcessing(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,width:number,height:number){
 const target=new THREE.WebGLRenderTarget(width,height,{samples:4,type:THREE.HalfFloatType});
 const composer=new EffectComposer(renderer,target),render=new RenderPass(scene,camera),ao=new GTAOPass(scene,camera,width,height),output=new OutputPass();
 ao.updateGtaoMaterial({radius:.45,distanceExponent:1.2,thickness:.6,scale:.75,samples:8});
 composer.addPass(render);composer.addPass(ao);composer.addPass(output);
 composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(width,height);
 return {composer,dispose(){ao.dispose();output.dispose();composer.dispose();}};
}
export type CityPostProcessing=ReturnType<typeof createCityPostProcessing>;
