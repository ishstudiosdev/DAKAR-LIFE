import {dakarCoastEdge,dakarCoastHeight} from './dakar-yoff-shore';
import {inDakarVillage,villageShoreHeight} from './dakar-village';

// Clockwise outline of the city and the attached fishing village. The west
// edge already has its own beach; the other seven edges get a sloping beach.
export const ULTRA_COAST=[[-108,72],[108,72],[108,-72],[108,-110.5],[89.5,-261],[-116,-295],[-111,-110.5],[-108,-72]] as const;
const width=32;
function inside(x:number,z:number){let yes=false;for(let i=0,j=ULTRA_COAST.length-1;i<ULTRA_COAST.length;j=i++){const a=ULTRA_COAST[i],b=ULTRA_COAST[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
function distanceToEdge(x:number,z:number){let best=Infinity;for(let i=0;i<ULTRA_COAST.length;i++){const a=ULTRA_COAST[i],b=ULTRA_COAST[(i+1)%ULTRA_COAST.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}return best;}
function beachHeight(distance:number){const t=Math.max(0,distance);return t<=width?-.012*t-.0035*t*t:-3.968-(t-width)*.06;}
/** Shore-map height relative to UltraWater's sea level (-0.23 world units). */
export function ultraCoastHeight(x:number,z:number){
 if(inDakarVillage(x,z))return villageShoreHeight(x,z)+.23;
 if(z>=-72&&z<=72&&x>=dakarCoastEdge(z)&&x< -108)return dakarCoastHeight(x,z)+.23;
 if(inside(x,z))return 1;
 return beachHeight(distanceToEdge(x,z))+.23;
}

/** Outer strip joins the city edge and descends beneath the water surface. */
export function ultraCoastGeometry(){
 const normals=ULTRA_COAST.map((p,i)=>{const q=ULTRA_COAST[(i+1)%ULTRA_COAST.length],dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);return [-dz/len,dx/len] as const;});
 const corners=ULTRA_COAST.map((p,i)=>{const a=normals[(i+normals.length-1)%normals.length],b=normals[i],dot=a[0]*b[0]+a[1]*b[1],den=Math.max(.35,1+dot);return [(a[0]+b[0])/den,(a[1]+b[1])/den] as const;});
 const positions:number[]=[],uvs:number[]=[];
 const vertex=(i:number,t:number,d:number)=>{const j=(i+1)%ULTRA_COAST.length,a=ULTRA_COAST[i],b=ULTRA_COAST[j],nx=corners[i][0]*(1-t)+corners[j][0]*t,nz=corners[i][1]*(1-t)+corners[j][1]*t,x=a[0]*(1-t)+b[0]*t+nx*d,z=a[1]*(1-t)+b[1]*t+nz*d;return [x,beachHeight(d)-.015,z] as const;};
 const append=(v:readonly number[])=>{positions.push(...v);uvs.push(v[0]/7,v[2]/7);};
 for(let i=0;i<ULTRA_COAST.length-1;i++){
  const a=ULTRA_COAST[i],b=ULTRA_COAST[i+1],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5),bands=8;
  for(let s=0;s<steps;s++)for(let k=0;k<bands;k++){const t=s/steps,u=(s+1)/steps,d=k*width/bands,e=(k+1)*width/bands;const p=vertex(i,t,d),q=vertex(i,u,d),r=vertex(i,t,e),v=vertex(i,u,e);append(p);append(r);append(q);append(q);append(r);append(v);}
 }
 return {positions,uvs};
}
