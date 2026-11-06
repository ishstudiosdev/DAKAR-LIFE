import * as THREE from 'three';

/** Lightweight local prototypes; the mosque and boats can be replaced by authored assets later. */
export function createYoffProp(id:string,variant=0){
 const root=new THREE.Group();
 const mat=(c:string)=>new THREE.MeshStandardMaterial({color:c,roughness:.85});
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m;};
 const dome=(x:number,y:number,z:number,r:number,c:string)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,Math.PI/2),mat(c));m.position.set(x,y,z);root.add(m);};
 if(id==='yoff-mosque'){
  box(0,2.7,0,12,5.4,7,'#f1eee1');box(0,5.45,0,12.4,.25,7.4,'#d8d5c8');dome(0,5.55,0,2.1,'#18805c');
  box(0,2,3.54,1.6,3.8,.12,'#66756a');
  for(const x of [-5,-3.5,3.5,5]){box(x,3,3.54,.8,2,.09,'#b0c5bd');for(let i=0;i<4;i++)box(x-.3+i*.2,3,3.6,.035,1.9,.04,'#f5f1e5');}
  box(7.2,4,0,2.3,8,2.3,'#f1eee1');box(7.2,.55,0,2.38,1.1,2.38,'#197554');
  for(const side of [-1,1])box(7.2+side*.55,5,1.17,.35,3,.06,'#b5c9bc');
  dome(7.2,8,0,.9,'#18805c');
 }
 if(id==='yoff-pirogue'){
  const hull=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),mat(['#2b7694','#3c865a','#be6040','#3e668f'][variant%4]));hull.scale.set(4,.55,1);hull.position.y=.48;root.add(hull);
  box(0,.83,0,6.8,.12,1.65,'#e6d6b2');box(0,.91,0,6.5,.08,1.35,'#544638');
  for(const x of [-2,-.7,.7,2])box(x,1.02,0,.15,.12,1.4,'#dfc997');
  for(const z of [-.82,.82]){box(0,.8,z,6.8,.16,.08,'#efbd44');box(0,.62,z,6.4,.13,.08,'#b84c3d');}
 }
 if(id==='yoff-cart'){
  box(0,.9,0,2.2,.22,1.4,'#a27749');box(0,1.35,0,2,.7,1.3,'#ad8150');
  for(const z of [-.85,.85]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(.48,.075,8,16),mat('#534b3f'));wheel.position.set(0,.52,z);root.add(wheel);}
  for(const z of [-.45,.45])box(1.8,.65,z,1.7,.09,.09,'#80613e');
 }
 return root;
}
