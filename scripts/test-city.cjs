const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),assert=require('node:assert/strict');
const cache={};
function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};cache[file]=m.exports;
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  new Function('module','exports','require',code)(m,m.exports,p=>p.startsWith('.')?load(path.resolve(path.dirname(file),p+'.ts')):require(p));return m.exports;}
const w=load('lib/isometric-world.ts'),a=load('lib/city-activities.ts');
const {beachTiles,crossingMarkers,sidewalkTiles,streetLampSites,waterTiles}=load('lib/world-3d-streets.ts');
const contains=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.d;
const sea=waterTiles(),seaKeys=new Set(sea.map(({x,y})=>`${x},${y}`));
assert.equal(seaKeys.size,sea.length,'3D sea has no duplicate tiles');
for(let y=0;y<w.CITY_H;y++)for(let x=0;x<w.CITY_W;x++)
  assert.equal(seaKeys.has(`${x},${y}`),w.isWater(x,y),`3D coastline matches shared map at ${x},${y}`);
const shore=beachTiles(),shoreKeys=new Set(shore.map(({x,y})=>`${x},${y}`));
assert.equal(shoreKeys.size,shore.length,'3D beaches have no duplicate tiles');
for(let y=0;y<w.CITY_H;y++)for(let x=0;x<w.CITY_W;x++)
  assert.equal(shoreKeys.has(`${x},${y}`),w.isBeach(x,y),`3D beach matches shared map at ${x},${y}`);
for(const d of w.DISTRICTS){
  const plots=[...d.places,d.home,...d.props.filter(p=>p.kind==='tower')];
  for(const p of plots)for(let x=p.x;x<p.x+p.w;x++)for(let y=p.y;y<p.y+p.d;y++){
    assert.ok(!w.isWater(x,y),`${p.id||'home'} dry footprint ${x},${y}`);
    assert.ok(![...d.roads,...w.BOULEVARDS].some(r=>contains(r,x,y)),`${p.id||'home'} off the road`);
    assert.ok(!plots.some(q=>q!==p&&contains(q,x,y)),`${p.id||'home'} overlaps another plot`);
  }
}
const ids=new Set(w.DISTRICTS.flatMap(d=>d.places.map(p=>p.id)));
assert.equal(ids.size,a.CITY_ACTIVITIES.length,'every business has a unique activity');
const healthy={balance:100,xp:0,hunger:90,energy:90,hygiene:90,fun:90,social:90};
for(const activity of a.CITY_ACTIVITIES){
  assert.ok(ids.has(activity.placeId),'activity is a real destination');
  const player={...healthy,reputation:activity.requiredStatus},now=1e9,q=a.quoteCityActivity(player,activity,now);
  assert.ok(q.allowed);assert.ok(q.duration>=12000);assert.ok(q.money>0&&q.xp>0&&q.status>0);
  assert.deepEqual(a.finishCityActivity(player,q,now+q.duration-1),{},'no early rewards');
  const next={...player,...a.finishCityActivity(player,q,now+q.duration)};
  assert.equal(next.balance,player.balance+q.money);assert.equal(next.xp,q.xp);assert.equal(next.reputation,player.reputation+q.status);
  assert.equal(next.energy,82);assert.ok(next.fun<=100&&next.social<=100);
  assert.deepEqual(a.finishCityActivity(next,q,now+q.duration+100),{},'no double payout');
  assert.equal(a.quoteCityActivity(next,activity,now+q.duration+1).allowed,false,'cooldown');
  assert.ok(a.quoteCityActivity(next,activity,now+q.duration+activity.cooldown).allowed,'cooldown ends');
  assert.equal(a.quoteCityActivity({...player,energy:0},activity,now).allowed,false,'needs block income');
  assert.equal(a.quoteCityActivity({...player,hunger:0},activity,now).allowed,false,'hunger blocks income');
  if(activity.requiredStatus)assert.equal(a.quoteCityActivity(healthy,activity,now).allowed,false,'status unlock');
}
assert.equal(a.statusProgress().score,0,'old save has zero status');
assert.equal(a.statusProgress(100).title,'Visage connu');assert.equal(a.statusProgress(1500).progress,1);
for(const hood of w.DISTRICTS.map(d=>d.id)){
  const city=w.buildCity(hood),from=w.entrance(w.homePlace(hood));
  const crossings=crossingMarkers(city);
  assert.ok(crossings.length>20&&crossings.length<80,`${hood} has sparse crossing markers`);
  for(const crossing of crossings){
    assert.ok(city.crosswalk[crossing.y*w.CITY_W+crossing.x],`${hood} marker is on a real crossing`);
    assert.ok(w.isRoad(city,crossing.x,crossing.y),`${hood} marker stays on the road`);
  }
  const paving=sidewalkTiles(city);
  assert.ok(paving.length>100,`${hood} has visible pedestrian paving`);
  const lamps=streetLampSites(city);
  assert.ok(lamps.length>=20&&lamps.length<=Math.ceil(w.CITY_W*w.CITY_H/200),`${hood} has sparse street lighting proportional to map area`);
  for(const lamp of lamps){
    const tile={x:Math.floor(lamp.x),y:Math.floor(lamp.y)};
    assert.ok(paving.some(p=>p.x===tile.x&&p.y===tile.y),`${hood} lamp stands on a sidewalk`);
  }
  for(const tile of paving){
    assert.ok(w.pedestrianWalkable(city,tile.x,tile.y),`${hood} sidewalk is walkable`);
    assert.ok(!w.isRoad(city,tile.x,tile.y),`${hood} sidewalk is off the road`);
  }
  for(const p of w.cityPlaces(hood)){
    const route=w.cityPath(city,from,w.entrance(p));
    assert.ok(route.length||p.id==='home',`${hood} can walk to ${p.id}`);
    for(const t of route)assert.ok(!w.isRoad(city,t.x,t.y)||city.crosswalk[t.y*w.CITY_W+t.x],'pedestrians cross at intersections');
  }
}
console.log(`Passed: ${ids.size} dry, non-overlapping business plots; reward settlement, cooldowns, needs, status unlocks, six-district walking routes and sidewalks.`);
