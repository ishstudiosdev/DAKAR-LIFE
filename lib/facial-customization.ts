import * as THREE from 'three';
import {DEFAULT_FACE,deformFacePoint,faceKey,normalizeFace,type FacialFeatures} from './facial-features';
type Surface={mesh:THREE.Mesh;ids:Uint32Array;rest:Float32Array;normals:Float32Array;canonical:Float32Array;toLocal:THREE.Matrix4};
type FaceRig={surfaces:Surface[];key:string};

/** Capture per-character neutral geometry once. No shared FBX/template edits,
 * no extra meshes, no work in the per-frame animation path. Bind-space changes
 * are then animated normally by the original skinning skeleton.
 */
export function prepareFacialCustomization(model:THREE.Group,source:THREE.SkinnedMesh) {
  if(model.userData.faceRig)return;
  model.updateMatrixWorld(true);
  const inverse=source.matrixWorld.clone().invert(),surfaces:Surface[]=[];
  model.traverse(o=>{
    if(!(o instanceof THREE.Mesh) || o.userData.modularTop || o.userData.modularPants || o.userData.modularShoes)return;
    const position=o.geometry.getAttribute('position'),normal=o.geometry.getAttribute('normal');
    if(!position || !normal)return;
    const toCanonical=inverse.clone().multiply(o.matrixWorld),ids:number[]=[],rest:number[]=[],normals:number[]=[],canonical:number[]=[];
    const point=new THREE.Vector3();
    for(let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).applyMatrix4(toCanonical);
      if(point.y<131)continue;
      ids.push(i);rest.push(position.getX(i),position.getY(i),position.getZ(i));normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      canonical.push(point.x*.01,-point.z*.01,point.y*.01);
    }
    if(ids.length)surfaces.push({mesh:o,ids:new Uint32Array(ids),rest:new Float32Array(rest),normals:new Float32Array(normals),canonical:new Float32Array(canonical),toLocal:toCanonical.invert()});
  });
  model.userData.faceRig={surfaces,key:faceKey(DEFAULT_FACE)} satisfies FaceRig;
}

export function applyFacialCustomization(model:THREE.Group,value?:Partial<FacialFeatures>) {
  const rig=model.userData.faceRig as FaceRig | undefined;if(!rig)return;
  const features=normalizeFace(value),key=faceKey(features);if(key===rig.key)return;
  const original=key===faceKey(DEFAULT_FACE),point=new THREE.Vector3();
  for(const surface of rig.surfaces) {
    const geometry=surface.mesh.geometry,position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
    for(let j=0;j<surface.ids.length;j++) {
      const i=surface.ids[j],k=j*3;
      if(original) {position.setXYZ(i,surface.rest[k],surface.rest[k+1],surface.rest[k+2]);continue;}
      const p=deformFacePoint(surface.canonical[k],surface.canonical[k+1],surface.canonical[k+2],features);
      point.set(p[0]*100,p[2]*100,-p[1]*100).applyMatrix4(surface.toLocal);position.setXYZ(i,point.x,point.y,point.z);
    }
    position.needsUpdate=true;
    if(original) {
      for(let j=0;j<surface.ids.length;j++)normal.setXYZ(surface.ids[j],surface.normals[j*3],surface.normals[j*3+1],surface.normals[j*3+2]);
      normal.needsUpdate=true;
    } else {
      // Do not recalculate the atlas mesh's split normals (that would create
      // visible face/scalp seams). Transport each original normal through the
      // cage's local Jacobian, including the skull's matched border normals.
      const canonFromLocal=surface.toLocal.clone().invert(),normalToCanonical=new THREE.Matrix3().getNormalMatrix(canonFromLocal),normalToLocal=new THREE.Matrix3().getNormalMatrix(surface.toLocal);
      const n=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),cross=new THREE.Vector3();
      const axis=new THREE.Vector3(0,1,0),otherAxis=new THREE.Vector3(1,0,0),delta=.0001;
      for(let j=0;j<surface.ids.length;j++) {
        const k=j*3;
        n.set(surface.normals[k],surface.normals[k+1],surface.normals[k+2]).applyMatrix3(normalToCanonical).normalize();
        // Canonical Three -> Blender axes.
        n.set(n.x,-n.z,n.y);u.crossVectors(n,Math.abs(n.y)<.9 ? axis : otherAxis).normalize();v.crossVectors(n,u).normalize();
        const x=surface.canonical[k],y=surface.canonical[k+1],z=surface.canonical[k+2];
        const base=deformFacePoint(x,y,z,features),a=deformFacePoint(x+u.x*delta,y+u.y*delta,z+u.z*delta,features),b=deformFacePoint(x+v.x*delta,y+v.y*delta,z+v.z*delta,features);
        u.set(a[0]-base[0],a[1]-base[1],a[2]-base[2]);v.set(b[0]-base[0],b[1]-base[1],b[2]-base[2]);cross.crossVectors(u,v).normalize();
        n.set(cross.x,cross.z,-cross.y).applyMatrix3(normalToLocal).normalize();normal.setXYZ(surface.ids[j],n.x,n.y,n.z);
      }
      normal.needsUpdate=true;
    }
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
  rig.key=key;
}
