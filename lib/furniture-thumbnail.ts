import * as THREE from 'three';
import { createDakarFurniture } from './dakar-furniture-art';
import type { DakarMaterialLibrary } from './dakar-materials';

/** Render the authored model with the studio's material library, using one existing GPU context. */
export function renderFurnitureThumbnail(renderer:THREE.WebGLRenderer,library:DakarMaterialLibrary,id:string,size=160):string {
  const scene=new THREE.Scene();scene.background=new THREE.Color('#f4f2eb');
  const model=createDakarFurniture(id,library);scene.add(model);
  scene.add(new THREE.HemisphereLight('#fff7e9','#93897b',2.4));
  const key=new THREE.DirectionalLight('#fff4e4',3.2);key.position.set(3,5,4);scene.add(key);
  const fill=new THREE.DirectionalLight('#dbe7ed',.8);fill.position.set(-4,3,1);scene.add(fill);
  const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),extent=bounds.getSize(new THREE.Vector3());
  const camera=new THREE.PerspectiveCamera(33,1,.001,100);
  const radius=extent.length()*.5,distance=Math.max(.05,radius/Math.sin(THREE.MathUtils.degToRad(16.5)))*1.08;
  camera.position.copy(center).add(new THREE.Vector3(1,.65,1.35).normalize().multiplyScalar(distance));camera.lookAt(center);
  const target=new THREE.WebGLRenderTarget(size,size,{type:THREE.UnsignedByteType,depthBuffer:true});
  target.texture.colorSpace=THREE.SRGBColorSpace;
  const previous=renderer.getRenderTarget();
  try{
    renderer.setRenderTarget(target);renderer.render(scene,camera);
    const pixels=new Uint8Array(size*size*4);renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Could not create thumbnail canvas.');
    const rgba=new Uint8ClampedArray(pixels.length);
    for(let y=0;y<size;y++)rgba.set(pixels.subarray((size-y-1)*size*4,(size-y)*size*4),y*size*4);
    ctx.putImageData(new ImageData(rgba,size,size),0,0);return canvas.toDataURL('image/png');
  }finally{
    renderer.setRenderTarget(previous);target.dispose();model.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
  }
}
