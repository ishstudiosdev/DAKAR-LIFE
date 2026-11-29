import * as THREE from 'three';
import {StudyKit, type V3} from './city-study-kit';
import type {EditorObject} from './dakar-editor-data';

export const COASTAL_LANDMARK_SIZES:Record<string,[number,number]>={
 'prop:coastal-lighthouse':[12,12], 'prop:coastal-renaissance':[18,18],
 'prop:coastal-campus':[28,18], 'prop:coastal-square':[24,24],
};
/** Deliberately stylized silhouettes, built from the same warm architectural kit. */
export function createCoastalLandmark(source:string):THREE.Group {
 const root=new THREE.Group(),k=new StudyKit();root.name=source;
 const cream='#f0e3c7',sand='#d7c3a0',teal='#39766e',bronze='#93704a';
 const box=(p:V3,s:V3,c=cream)=>k.box(root,p,s,c,.03);
 if(source==='prop:coastal-lighthouse'){
  k.cylinder(root,[0,.3,0],6,6,.6,sand,12);
  box([0,2,0],[8,4,6]);box([0,4.2,0],[9,.4,7],teal);
  k.cylinder(root,[0,11,0],2.2,3,14,cream,12);
  k.cylinder(root,[0,18.3,0],3.3,3.3,.6,teal,12);
  k.cylinder(root,[0,20,0],2.4,2.4,3,'#a1c9cd',8);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;box([Math.cos(a)*2.4,20,Math.sin(a)*2.4],[.18,3,.18],teal);}
  k.cylinder(root,[0,22,0],0,3.3,1.4,teal,8);
  box([0,24,0],[.12,3,.12],teal);box([0,2,3.03],[1.4,2.6,.12],teal);
  for(const y of [7,11,15])box([0,y,2.65-(y-7)*.05],[.7,1.1,.2],teal);
 }else if(source==='prop:coastal-renaissance'){
  for(let i=0;i<4;i++)box([0,.4+i*.65,0],[18-i*2.5,.7,18-i*2.5],sand);
  const limb=(a:V3,b:V3,r:number)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);const m=k.cylinder(root,start.clone().add(end).multiplyScalar(.5).toArray() as V3,r*.8,r,delta.length(),bronze,6);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());};
  // Three figures: man lifting a child toward the horizon, woman reaching behind.
  limb([-2,3,0],[-1,10,0],1);limb([2,3,1],[0,10,0],1);limb([0,9,0],[0,16,0],1.8);
  k.ellipsoid(root,[0,18,0],[1.2,1.5,1.1],bronze,8);
  limb([0,15,0],[4,19,0],.8);limb([4,19,0],[4,22,0],.55);
  k.ellipsoid(root,[4,23,0],[.75,.9,.7],bronze,8);limb([4,21,0],[7,24,0],.35);
  limb([-1,15,0],[-4,13,1],.75);limb([-4,13,1],[-5,9,1],.7);
  k.ellipsoid(root,[-5,14,1],[1,1.2,1],bronze,8);limb([-5,12,1],[-4,6,1],1.2);
  limb([-4,6,1],[-6,3,1],.7);limb([-5,11,1],[-8,8,0],.55);
 }else if(source==='prop:coastal-campus'){
  box([0,.15,0],[28,.3,18],sand);box([-9,4,-1],[7,8,14]);box([9,4,-1],[7,8,14]);box([0,3.8,-5],[12,7.6,6]);
  box([-9,8.3,-1],[7.6,.6,14.6],teal);box([9,8.3,-1],[7.6,.6,14.6],teal);box([0,8,-5],[12,.6,6.5],teal);
  for(const x of [-11,-9,-7,7,9,11])for(const y of [2.4,5.8])box([x,y,6.05],[1.1,1.5,.15],'#729aa4');
  for(const x of [-4,-2,0,2,4]){box([x,2,2],[.35,4,.35],sand);box([x,6,-1.95],[1,1.4,.15],'#729aa4');}
  box([0,4.2,2],[11,.6,3],teal);
 }else if(source==='prop:coastal-square'){
  box([0,.1,0],[24,.2,24],sand);
  k.cylinder(root,[0,.45,0],4.5,4.5,.7,cream,16);k.cylinder(root,[0,.83,0],3.9,3.9,.08,'#69b7c9',16);
  k.cylinder(root,[0,1.8,0],.6,.9,2,cream,8);k.cylinder(root,[0,2.8,0],1.8,1.8,.2,cream,12);
  for(const x of [-9,9])for(const z of [-7,7]){box([x,.65,z],[3,.3,.9],teal);box([x,1.1,z-.4],[3,.7,.15],teal);}
 }
 return root;
}
export function coastalLandmarkObstacle(o:EditorObject){
 const size=COASTAL_LANDMARK_SIZES[o.sourceId];if(!size||o.sourceId==='prop:coastal-square')return [];
 const c=Math.abs(Math.cos(o.rotation[1])),s=Math.abs(Math.sin(o.rotation[1]));
 const w=c*size[0]*o.scale[0]+s*size[1]*o.scale[2],d=s*size[0]*o.scale[0]+c*size[1]*o.scale[2];
 return [{id:o.id,x:o.position[0]-w/2,z:o.position[2]-d/2,w,d}];
}
