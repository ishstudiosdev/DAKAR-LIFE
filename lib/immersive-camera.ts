import type { Point } from './isometric-world';

export type PerspectiveCamera = { position:Point; heading:Point; height:number; horizon:number; focal:number; width:number; screenHeight:number; near:number };
export type WorldVertex = Point & {z:number};
export type CameraVertex = {side:number;depth:number;z:number};
export const homeHeading=(angle:number):Point=>[{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0}][((angle%4)+4)%4];
export function followCamera(target:Point,heading:Point,width:number,height:number,mode:'home'|'drive'):PerspectiveCamera {
  const length=Math.hypot(heading.x,heading.y)||1,h={x:heading.x/length,y:heading.y/length};
  const distance=mode==='home'?4.5:5.5;
  return {position:{x:target.x-h.x*distance,y:target.y-h.y*distance},heading:h,
    height:mode==='home'?2.6:1.8,horizon:height*(width<height?(mode==='home'?.36:.42):(mode==='home'?.22:.34)),
    focal:Math.min(width*1.2,height),width,screenHeight:height,near:.35};
}
export function cameraVertex(camera:PerspectiveCamera,p:WorldVertex):CameraVertex {
  const dx=p.x-camera.position.x,dy=p.y-camera.position.y;
  return {side:-dx*camera.heading.y+dy*camera.heading.x,depth:dx*camera.heading.x+dy*camera.heading.y,z:p.z};
}
export function projectPerspective(camera:PerspectiveCamera,p:WorldVertex){
  const v=cameraVertex(camera,p);if(v.depth<camera.near)return null;
  return {x:camera.width/2+v.side*camera.focal/v.depth,y:camera.horizon+(camera.height-v.z)*camera.focal/v.depth,depth:v.depth};
}
/** Clip polygons before projection; points behind the camera never explode on screen. */
export function projectPolygon(camera:PerspectiveCamera,points:readonly WorldVertex[]):number[]{
  const input=points.map(p=>cameraVertex(camera,p)),clipped:CameraVertex[]=[];
  for(let i=0;i<input.length;i++){
    const a=input[i],b=input[(i+1)%input.length],insideA=a.depth>=camera.near,insideB=b.depth>=camera.near;
    if(insideA)clipped.push(a);
    if(insideA!==insideB){const t=(camera.near-a.depth)/(b.depth-a.depth);clipped.push({depth:camera.near,side:a.side+(b.side-a.side)*t,z:a.z+(b.z-a.z)*t});}
  }
  if(clipped.length<3)return [];
  const screen=clipped.flatMap(p=>[camera.width/2+p.side*camera.focal/p.depth,camera.horizon+(camera.height-p.z)*camera.focal/p.depth]);
  // Reject polygons entirely outside the viewport before adding Pixi commands.
  if(screen.every((v,i)=>i%2!==0||v< -100)||screen.every((v,i)=>i%2!==0||v>camera.width+100)||screen.every((v,i)=>i%2===0||v< -100)||screen.every((v,i)=>i%2===0||v>camera.screenHeight+100))return [];
  return screen;
}
export function groundFromScreen(camera:PerspectiveCamera,screen:Point):Point|null {
  const below=screen.y-camera.horizon;if(below<=1)return null;
  const depth=camera.height*camera.focal/below;if(depth<camera.near||depth>60)return null;
  const side=(screen.x-camera.width/2)*depth/camera.focal;
  return {x:camera.position.x+camera.heading.x*depth-camera.heading.y*side,y:camera.position.y+camera.heading.y*depth+camera.heading.x*side};
}
export function cameraRelativeDirection(angle:number,screen:Point):Point {
  const h=homeHeading(angle);
  return {x:(h.x*-screen.y-h.y*screen.x)||0,y:(h.y*-screen.y+h.x*screen.x)||0};
}
export function screenFacing(heading:Point,facing:Point):Point {
  const side=-facing.x*heading.y+facing.y*heading.x,forward=facing.x*heading.x+facing.y*heading.y;
  // Inverse of the existing isometric projection, so the existing rig selects
  // the correct front/back/profile sprite for this perspective camera.
  return {x:(side-forward)/2,y:(-side-forward)/2};
}
export function smoothYaw(previous:number,target:number,dt:number):number {
  const delta=Math.atan2(Math.sin(target-previous),Math.cos(target-previous));
  return previous+delta*Math.min(1,Math.max(0,dt)*8);
}
