const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const cache={};
function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};cache[file]=m.exports;
new Function('module','exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m,m.exports,id=>load(path.resolve(path.dirname(file),id+'.ts')));return m.exports;}
const w=load('lib/isometric-world.ts'),t=load('lib/city-traffic.ts'),a=load('lib/city-activities.ts');
const city=w.buildCity('centre-ville'),cars=t.createTraffic(city);
const visibility=load('lib/character-visibility.ts');
for(let angle=0;angle<4;angle++) {
  const room={x:40,y:10,w:6,d:5},outline=visibility.solidOutline(room,100,angle),center=w.project({x:43,y:12.5},angle);
  assert.ok(visibility.figureBehindSolid(center,.32,outline),'head/torso behind a real wall is visible as a ghost');
  const minX=Math.min(...outline.map(p=>p.x)),minY=Math.min(...outline.map(p=>p.y));
  assert.ok(!visibility.pointInOutline({x:minX+1,y:minY+1},outline),'empty bounding-box corners are not solid scenery');
  assert.ok(!visibility.figureBehindSolid(center,.32,[]),'open training rings cannot hide actors');
  assert.ok(!visibility.figureBehindSolid({x:center.x+1000,y:center.y},.32,outline),'distant actors do not get silhouettes');
}
const {CAR_SHAPES,STREET_CAR_SCALE}=load('lib/vehicle-mesh.ts');
assert.equal(cars.length,12);assert.equal(new Set(cars.map(c=>c.model.id)).size,9);
let moved=0;
for(const c of cars){assert.ok(c.route.length>20);for(let i=0;i<c.route.length;i++) {
  const p=c.route[i],q=c.route[(i+1)%c.route.length];assert.ok(w.isRoad(city,p.x,p.y));assert.equal(Math.abs(p.x-q.x)+Math.abs(p.y-q.y),1,'closed adjacent road circuit');
}}
const initial=cars.map(c=>JSON.stringify(c.position));
for(let frame=0;frame<7200;frame++) {
  t.advanceTraffic(cars,1/30);
  for(const c of cars) {
    assert.ok(w.isRoad(city,Math.round(c.position.x),Math.round(c.position.y)),'traffic never leaves the road graph');
    const alongX=Math.abs(c.heading.x)>=Math.abs(c.heading.y),shape=CAR_SHAPES[c.model.body];
    const width=(alongX?shape.length:shape.width)*STREET_CAR_SCALE,depth=(alongX?shape.width:shape.length)*STREET_CAR_SCALE;
    const left=c.position.x+.5-width/2,top=c.position.y+.5-depth/2;
    for(let x=Math.floor(left+.001);x<=Math.floor(left+width-.001);x++)for(let y=Math.floor(top+.001);y<=Math.floor(top+depth-.001);y++)assert.ok(w.isRoad(city,x,y),'the complete car stays on asphalt');
  }
}
cars.forEach((c,i)=>{if(JSON.stringify(c.position)!==initial[i])moved++;});assert.equal(moved,12,'all traffic keeps circulating');
assert.deepEqual(new Set(w.BEACH_SECTIONS.map(b=>b.side)),new Set(['north','west','east']));
for(let x=0;x<w.CITY_W;x++)for(let y=0;y<w.CITY_H;y++) {
  const section=w.BEACH_SECTIONS.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.d);
  assert.equal(w.isBeach(x,y),!!section&&!w.isWater(x,y),'beach sand never spreads outside a named outer-edge section');
  if(w.isBeach(x,y))assert.ok(!city.road[y*w.CITY_W+x],'roads do not cut across beach sand');
}
for(const d of w.DISTRICTS)for(const prop of d.props.filter(p=>p.kind==='parasol'))
  assert.ok(w.isBeach(prop.x,prop.y),'beach parasols stay on the outer coast');
for(const section of w.BEACH_SECTIONS) {
  if(section.side==='west')assert.equal(section.x,w.COAST_WEST);
  if(section.side==='north')assert.equal(section.y,w.COAST_NORTH);
  if(section.side==='east')assert.equal(section.x+section.w,w.COAST_EAST);
  const place=w.findPlace(section.id).place;assert.ok(place.outdoor);assert.equal(a.activitiesAt(place.id).length,1);
  assert.ok(place.x>=section.x&&place.y>=section.y&&place.x+place.w<=section.x+section.w&&place.y+place.d<=section.y+section.d,'activity site sits inside its named beach section');
  const target=w.entrance(place),route=w.cityPath(city,w.entrance(w.homePlace('centre-ville')),target);assert.ok(route.length,`${place.id}: shore activity reachable`);
  assert.ok(w.isBeach(place.x,place.y),'shore has sand');
  for(let x=place.x;x<place.x+place.w;x++)for(let y=place.y;y<place.y+place.d;y++)assert.ok(w.isBeach(x,y),'the entire activity footprint sits on its coastal beach');
  for(const p of route)assert.ok(w.pedestrianWalkable(city,p.x,p.y),'beach walks respect intersection crossings');
  const car=w.planRide(city,w.entrance(w.homePlace('centre-ville')),'car',target);assert.ok(car,'beach supports drive-and-walk travel');
  for(const p of [...car.walk,...car.finish])assert.ok(w.pedestrianWalkable(city,p.x,p.y));
}
console.log('Passed: precise silhouettes at four camera angles; 12 circulating cars, nine sculpted models, 7200 road-only steps including actual body footprints; three reachable beaches on three sides with unique missions.');
