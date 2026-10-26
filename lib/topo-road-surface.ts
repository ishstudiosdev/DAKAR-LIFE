import type {EditorDocument} from './dakar-editor-data';
import {topoCityData,topoGroundHeight} from './topo-city-terrain';

type Point=[number,number];
type Plane={x:number;z:number;c:number};
const EPS=1e-8;
/** Clip a convex polygon against x*point.x + z*point.z <= c. */
function clip(polygon:Point[],plane:Plane):Point[]{
 if(polygon.length<3)return [];
 const result:Point[]=[];
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length],da=a[0]*plane.x+a[1]*plane.z-plane.c,db=b[0]*plane.x+b[1]*plane.z-plane.c,insideA=da<=EPS,insideB=db<=EPS;
  if(insideA)result.push(a);
  if(insideA!==insideB){const t=da/(da-db);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
 }
 const clean=result.filter((p,i)=>{const prev=result[(i+result.length-1)%result.length];return Math.abs(p[0]-prev[0])+Math.abs(p[1]-prev[1])>EPS;});
 return clean.length>=3?clean:[];
}
function rectPlanes(minX:number,maxX:number,minZ:number,maxZ:number):Plane[]{return [{x:-1,z:0,c:-minX},{x:1,z:0,c:maxX},{x:0,z:-1,c:-minZ},{x:0,z:1,c:maxZ}];}
function against(polygon:Point[],planes:Plane[]){let p=polygon;for(const plane of planes){p=clip(p,plane);if(!p.length)break;}return p;}
/** Partition by a rectangle without leaving overlapping outside polygons. */
function partition(polygon:Point[],planes:Plane[]){let inside=polygon;const outside:Point[][]=[];for(const plane of planes){const part=clip(inside,{x:-plane.x,z:-plane.z,c:-plane.c});if(part.length)outside.push(part);inside=clip(inside,plane);if(!inside.length)break;}return {inside,outside};}

/** Split road triangles on the geographic grid and its diagonals, retaining exact clearance. */
export function conformTopoRoad(vertices:number[],doc:EditorDocument,lift:number):number[]{
 const areas=(doc.areas??[]).filter(a=>a.kind==='topo');if(!areas.length)return vertices;
 const terrain=topoCityData(doc.cityId).terrain,out:number[]=[];
 const emit=(polygon:Point[],height:(x:number,z:number)=>number)=>{
  for(let i=1;i+1<polygon.length;i++){const a=polygon[0],b=polygon[i],c=polygon[i+1],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(cross)<EPS)continue;
   for(const p of cross<0?[a,b,c]:[a,c,b])out.push(p[0],height(p[0],p[1]),p[1]);
  }
 };
 for(let start=0;start+8<vertices.length;start+=9){
  const triangle:Point[]=[[vertices[start],vertices[start+2]],[vertices[start+3],vertices[start+5]],[vertices[start+6],vertices[start+8]]];
  if(triangle.some(p=>!Number.isFinite(p[0]+p[1])))continue;
  let remaining:Point[][]=[triangle],touched=false;
  for(const area of areas){
   const centerX=(area.minX+area.maxX)/2,centerZ=(area.minZ+area.maxZ)/2,gridX=centerX+terrain.minX,gridZ=centerZ+terrain.minZ;
   const areaPlanes=rectPlanes(area.minX,area.maxX,area.minZ,area.maxZ),next:Point[][]=[];
   for(const polygon of remaining){
    const bounds={minX:Math.min(...polygon.map(p=>p[0])),maxX:Math.max(...polygon.map(p=>p[0])),minZ:Math.min(...polygon.map(p=>p[1])),maxZ:Math.max(...polygon.map(p=>p[1]))};
    if(bounds.maxX<=area.minX||bounds.minX>=area.maxX||bounds.maxZ<=area.minZ||bounds.minZ>=area.maxZ){next.push(polygon);continue;}
    const {inside,outside}=partition(polygon,areaPlanes);next.push(...outside);if(!inside.length)continue;touched=true;
    const minCol=Math.max(0,Math.min(terrain.cols-2,Math.floor((Math.min(...inside.map(p=>p[0]))-gridX)/terrain.stepX))),maxCol=Math.max(0,Math.min(terrain.cols-2,Math.floor((Math.max(...inside.map(p=>p[0]))-gridX)/terrain.stepX)));
    const minRow=Math.max(0,Math.min(terrain.rows-2,Math.floor((Math.min(...inside.map(p=>p[1]))-gridZ)/terrain.stepZ))),maxRow=Math.max(0,Math.min(terrain.rows-2,Math.floor((Math.max(...inside.map(p=>p[1]))-gridZ)/terrain.stepZ)));
    const height=(x:number,z:number)=>topoGroundHeight(x-centerX,z-centerZ,doc.cityId)+lift;
    for(let row=minRow;row<=maxRow;row++)for(let col=minCol;col<=maxCol;col++){
     const x=gridX+col*terrain.stepX,z=gridZ+row*terrain.stepZ;
     const cell=against(inside,rectPlanes(col===0?area.minX:x,col===terrain.cols-2?area.maxX:x+terrain.stepX,row===0?area.minZ:z,row===terrain.rows-2?area.maxZ:z+terrain.stepZ));if(!cell.length)continue;
     const diagonal:Plane={x:1/terrain.stepX,z:1/terrain.stepZ,c:1+x/terrain.stepX+z/terrain.stepZ};
     emit(clip(cell,diagonal),height);emit(clip(cell,{x:-diagonal.x,z:-diagonal.z,c:-diagonal.c}),height);
    }
   }
   remaining=next;if(!remaining.length)break;
  }
  if(!touched){out.push(...vertices.slice(start,start+9));continue;}
  for(const polygon of remaining)emit(polygon,()=>lift);
 }
 return out;
}
