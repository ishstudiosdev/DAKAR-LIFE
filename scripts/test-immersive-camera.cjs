const assert=require('node:assert/strict'),load=require('./load-ts.cjs');
const {followCamera,projectPerspective,projectPolygon,groundFromScreen,cameraRelativeDirection,screenFacing,smoothYaw}=load('lib/immersive-camera.ts');
const {characterDirection}=load('lib/character-direction.ts');
const {ImmersiveDemo}=load('lib/immersive-demo.ts');
const {isRoad,blocked}=load('lib/isometric-world.ts');
const {footprint}=load('lib/home-layout.ts');
for(const [width,height] of [[390,844],[844,390],[1100,800]])for(const mode of ['home','drive'])for(const heading of [{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}]){
 const camera=followCamera({x:5,y:6},heading,width,height,mode);
 for(const side of [-1,0,1])for(const distance of [0,2,6]){
  const p={x:5+heading.x*distance-heading.y*side,y:6+heading.y*distance+heading.x*side,z:0},q=projectPerspective(camera,p);assert.ok(q);const roundTrip=groundFromScreen(camera,q);assert.ok(Math.hypot(roundTrip.x-p.x,roundTrip.y-p.y)<1e-7);
 }
 const behind={x:camera.position.x-heading.x,y:camera.position.y-heading.y,z:0};assert.equal(projectPerspective(camera,behind),null);
 const crossing=[behind,{x:camera.position.x+heading.x,y:camera.position.y+heading.y,z:0},{x:camera.position.x+heading.x-heading.y,y:camera.position.y+heading.y+heading.x,z:1}];assert.ok(projectPolygon(camera,crossing).every(Number.isFinite));
 const back=characterDirection(screenFacing(heading,heading),0);assert.equal(back.back,true,'walking away shows the character back');assert.equal(characterDirection(screenFacing(heading,{x:-heading.x,y:-heading.y}),0).back,false);
}
assert.deepEqual(cameraRelativeDirection(0,{x:0,y:-1}),{x:0,y:-1});assert.deepEqual(cameraRelativeDirection(1,{x:1,y:0}),{x:0,y:1});
assert.ok(Math.abs(smoothYaw(Math.PI-.1,-Math.PI+.1,.05)-(Math.PI-.1))<.1,'camera takes short turn across angle wrap');
const demo=new ImmersiveDemo();demo.mode='drive';let frames=0;
while(demo.route.length){demo.tick(.05);assert.ok(isRoad(demo.city,Math.round(demo.carPosition.x),Math.round(demo.carPosition.y)));assert.ok(++frames<10000);}
assert.deepEqual(demo.carPosition,demo.plan.dropoff);assert.equal(demo.progress,1);demo.restartDrive();demo.brake=true;const stopped={...demo.carPosition};for(let i=0;i<20;i++)demo.tick(.05);assert.deepEqual(demo.carPosition,stopped);
demo.mode='home';demo.brake=false;demo.interact('fridge');for(let i=0;i<200&&demo.pose!=='eat';i++){demo.tick(.05);assert.equal(blocked(Math.round(demo.position.x),Math.round(demo.position.y),true,demo.layout.map(footprint)),false);}
assert.equal(demo.pose,'eat');for(let i=0;i<120;i++)demo.tick(.05);assert.equal(demo.pose,'idle');
demo.interact('iso-sofa');for(let i=0;i<200&&demo.pose!=='sit';i++)demo.tick(.05);assert.equal(demo.pose,'sit');
assert.equal(typeof demo.appearance.balance,'undefined','preview never operates on a wallet');
console.log(`Passed: perspective picking on phone/landscape/desktop, near clipping, directional sprites, camera turns, ${frames} road frames, braking, home collisions and furniture actions.`);
