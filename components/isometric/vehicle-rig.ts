import type { Graphics } from "pixi.js";
import { project, type Point } from "@/lib/isometric-world";
import { carMesh } from "@/lib/vehicle-mesh";
import type { Vehicle } from "@/lib/garage";

type ProjectedFace = {points:number[];color:string;outline?:string;depth:number;decal?:boolean};
const projected = new Map<string,ProjectedFace[]>();
const drawn = new WeakMap<Graphics,string>();
/** Shared sculpted road/showroom rig. Local +u is the nose. */
export function drawCar(g:Graphics,spec:Vehicle,paint:string,center:Point,heading:Point,angle:number) {
  const body=spec.body || "sedan";
  const alongX=Math.abs(heading.x)>=Math.abs(heading.y);
  const sign=(alongX?heading.x:heading.y)<0?-1:1;
  const axis=alongX?{x:sign,y:0}:{x:0,y:sign};
  const key=body+paint+angle+axis.x+":"+axis.y;
  const drawKey=key+":"+center.x+":"+center.y;
  if(drawn.get(g)===drawKey)return false;
  drawn.set(g,drawKey);
  if(g.isCachedAsTexture)g.cacheAsTexture(false);
  g.clear();
  let faces=projected.get(key);
  if(!faces){
    const sideDepth=project({x:-axis.y,y:axis.x},angle).y;
    const endDepth=project(axis,angle).y;
    faces=carMesh(body,paint).filter(f=>(f.side===undefined||f.side*sideDepth>0)&&(f.end===undefined||f.end*endDepth>0)).map(f=>{
      let depth=0;
      const points=f.points.flatMap(p=>{
        const q=project({x:p.u*axis.x-p.v*axis.y,y:p.u*axis.y+p.v*axis.x},angle);
        depth+=q.y+p.z*.5;
        return[q.x,q.y-p.z];
      });
      return {points,color:f.color,outline:f.outline,depth:depth/f.points.length,decal:f.decal};
    }).sort((a,b)=>Number(!!a.decal)-Number(!!b.decal)||(a.decal?0:a.depth-b.depth));
    if(projected.size>=128)projected.delete(projected.keys().next().value!);
    projected.set(key,faces);
  }
  const q=project(center,angle);
  for(const f of faces){
    g.poly(f.points.map((v,i)=>v+(i%2?q.y:q.x))).fill(f.color);
    if(f.outline)g.stroke({color:f.outline,width:.35,alpha:.7});
  }
  g.zIndex=q.y+4;
  return true;
}
