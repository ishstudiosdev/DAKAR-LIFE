import * as THREE from 'three';
import {dakarCoastHeight,dakarCoastEdge,yoffShoreOffset} from './dakar-yoff-shore';

/** A low-cost, translucent ribbon that washes over the shoreline and retreats. */
export function createYoffSurf(minZ=-65,maxZ=-19) {
  const segments=Math.max(12,Math.ceil((maxZ-minZ)*1.5)), rows=5, positions=new Float32Array((segments+1)*rows*3), colors=new Float32Array((segments+1)*rows*4), indices:number[]=[];
  for(let i=0;i<=segments;i++)for(let j=0;j<rows;j++){
    const k=i*rows+j, edge=Math.sin(Math.PI*j/(rows-1)), end=Math.min(1,i/4,(segments-i)/4);
    colors.set([.89,.96,.91,edge*end*.45],k*4);
    if(i<segments&&j<rows-1){const n=k+rows;indices.push(k,n,k+1,k+1,n,n+1);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('color',new THREE.BufferAttribute(colors,4));geometry.setIndex(indices);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));mesh.frustumCulled=false;mesh.renderOrder=2;
  const update=(time:number)=>{
    const attribute=geometry.getAttribute('position') as THREE.BufferAttribute;
    for(let i=0;i<=segments;i++){
      const z=minZ+i*(maxZ-minZ)/segments;
      const crest=dakarCoastEdge(z)+(z>=-66&&z<=-18?7.1+yoffShoreOffset(z):4.8)+1.15*Math.sin(time*.85)+.30*Math.sin(z*.27-time*1.1)+.12*Math.sin(z*.79+time*.52);
      for(let j=0;j<rows;j++){
        const x=crest+(j/(rows-1)-.5)*2.3;
        const y=x<dakarCoastEdge(z)?-.205:Math.max(-.205,.02+dakarCoastHeight(x,z)+.022);
        attribute.setXYZ(i*rows+j,x,y,z);
      }
    }
    attribute.needsUpdate=true;
  };
  update(0);
  return {mesh,update};
}
