import * as THREE from 'three';
import templates from './generated/topo-city-templates.json';
import secondTemplates from './generated/topo-city-0e170d-templates.json';
import { applyDakarMaterials, type DakarMaterialLibrary } from './dakar-materials';

type Ring=[number,number][];
type Polygon={ring:Ring;holes?:Ring[]};
type TopoTerrainData={bounds:{minX:number;maxX:number;minZ:number;maxZ:number};terrain:{cols:number;rows:number;minX:number;minZ:number;stepX:number;stepZ:number;values:number[]};water:Polygon[];green:Polygon[]};
/** The separate exports share a renderer, while retaining distinct original coordinates. */
export function topoCityData(cityId?:string){return cityId==='topoexport-0e170d'||cityId==='topo-0e170d'||cityId==='topo2'||cityId==='0e170d'?secondTemplates:templates;}
/** Match the two rendered heightfield triangles exactly, including their shared diagonal. */
export function topoGroundHeight(x:number,z:number,cityId?:string){
 const t=topoCityData(cityId).terrain,fx=THREE.MathUtils.clamp((x-t.minX)/t.stepX,0,t.cols-1),fz=THREE.MathUtils.clamp((z-t.minZ)/t.stepZ,0,t.rows-1),x0=Math.floor(fx),z0=Math.floor(fz),x1=Math.min(x0+1,t.cols-1),z1=Math.min(z0+1,t.rows-1),tx=fx-x0,tz=fz-z0;
 const h00=t.values[z0*t.cols+x0]??0,h10=t.values[z0*t.cols+x1]??0,h01=t.values[z1*t.cols+x0]??0,h11=t.values[z1*t.cols+x1]??0;
 return tx+tz<=1?h00+(h10-h00)*tx+(h01-h00)*tz:h11+(h01-h11)*(1-tx)+(h10-h11)*(1-tz);
}
function contains(ring:Ring,x:number,z:number){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function topoContainsWater(x:number,z:number,cityId?:string){const data=topoCityData(cityId) as unknown as TopoTerrainData;return data.water.some(p=>contains(p.ring,x,z)&&!(p.holes??[]).some(h=>contains(h,x,z)));}
function polygonGeometry(p:Polygon,lift:number,water=false,cityId?:string){
 const shape=new THREE.Shape(p.ring.map(([x,z])=>new THREE.Vector2(x,-z)));for(const hole of p.holes??[])shape.holes.push(new THREE.Path(hole.map(([x,z])=>new THREE.Vector2(x,-z))));
 const source=new THREE.ShapeGeometry(shape),base=source.index?source.toNonIndexed():source,position=base.getAttribute('position'),vertices:number[]=[];
 const emit=(a:[number,number],b:[number,number],c:[number,number],depth=0)=>{
  // Sample coast/park slopes instead of stretching a single flat polygon across hills.
  const ab=Math.hypot(a[0]-b[0],a[1]-b[1]),bc=Math.hypot(b[0]-c[0],b[1]-c[1]),ca=Math.hypot(c[0]-a[0],c[1]-a[1]);
  if(!water&&Math.max(ab,bc,ca)>22&&depth<9){const mid=(v:[number,number],w:[number,number]):[number,number]=>[(v[0]+w[0])/2,(v[1]+w[1])/2];if(ab>=bc&&ab>=ca){const m=mid(a,b);emit(a,m,c,depth+1);emit(m,b,c,depth+1);}else if(bc>=ca){const m=mid(b,c);emit(a,b,m,depth+1);emit(a,m,c,depth+1);}else{const m=mid(c,a);emit(a,b,m,depth+1);emit(m,b,c,depth+1);}return;}
  for(const [x,z] of [a,b,c])vertices.push(x,(water?0:topoGroundHeight(x,z,cityId))+lift,z);
 };
 for(let i=0;i<position.count;i+=3)emit([position.getX(i),-position.getY(i)],[position.getX(i+1),-position.getY(i+1)],[position.getX(i+2),-position.getY(i+2)]);
 source.dispose();if(base!==source)base.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();return g;
}
/** Original coast, parks and elevation only; this city does not inherit the fictional plazas. */
export function createTopoTerrain(materials:DakarMaterialLibrary,offsetX=0,offsetZ=0,cityId?:string):THREE.Group {
 const data=topoCityData(cityId) as unknown as TopoTerrainData;
 const root=new THREE.Group();root.name='Exported Dakar terrain';root.position.set(offsetX,0,offsetZ);
 const t=data.terrain,positions=new Float32Array(t.cols*t.rows*3),uv=new Float32Array(t.cols*t.rows*2),indices:number[]=[];
 for(let row=0;row<t.rows;row++)for(let col=0;col<t.cols;col++){const i=row*t.cols+col,x=t.minX+col*t.stepX,z=t.minZ+row*t.stepZ;positions.set([x,t.values[i]??0,z],i*3);uv.set([x/3,z/3],i*2);if(row<t.rows-1&&col<t.cols-1){const n=i+t.cols;indices.push(i,n,i+1,i+1,n,n+1);}}
 const ground=new THREE.BufferGeometry();ground.setAttribute('position',new THREE.BufferAttribute(positions,3));ground.setAttribute('uv',new THREE.BufferAttribute(uv,2));ground.setIndex(indices);ground.computeVertexNormals();
 const mesh=new THREE.Mesh(ground,materials.material('stone','#c4bca6').clone());mesh.name='Coastal terrain';mesh.receiveShadow=true;mesh.userData.dakarTextured=true;root.add(mesh);
 const greenSources:{mesh:THREE.Mesh;geometry:THREE.BufferGeometry;material:THREE.Material}[]=[];
 for(const p of data.green){const mesh=new THREE.Mesh(polygonGeometry(p,.07,false,cityId),materials.material('grass','#8f9d78').clone());mesh.name='Mapped green space';mesh.receiveShadow=true;mesh.userData.materialRole='grass';root.add(mesh);greenSources.push({mesh,geometry:mesh.geometry,material:mesh.material});}
 // All exported water polygons share sea level; a glossy opaque PBR surface is inexpensive.
 for(const p of data.water){const waterMat=new THREE.MeshStandardMaterial({color:'#668f93',roughness:.24,metalness:.18,side:THREE.DoubleSide});const mesh=new THREE.Mesh(polygonGeometry(p,.045,true,cityId),waterMat);mesh.name='Atlantic water';mesh.userData.dakarTextured=true;root.add(mesh);}
 applyDakarMaterials(root,materials);
 for(const {mesh,geometry,material} of greenSources){mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone();material.dispose();if(mesh.geometry!==geometry)geometry.dispose();}
 return root;
}
