const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
class Container {
  children=[]; x=0;y=0;sx=1;sy=1;
  position={set:(x,y=x)=>{this.x=x;this.y=y;}};scale={set:(x,y=x)=>{this.sx=x;this.sy=y;}};
  addChild(...v){this.children.push(...v);return v[0];} on(){return this;} cacheAsTexture(){this.cached=true;}
}
class Graphics extends Container {ops=[];context={instructions:[]};destroy(){}}
class Text extends Container {anchor={set(){}};constructor(o){super();this.text=o.text;this.width=o.text.length*6;}}
class ColorMatrixFilter {
  constructor(options){assert.equal(options.clipToViewport,false,'room material bake must preserve pixels beyond a phone viewport');}
  contrast(){} saturate(){} destroy(){}
}
for(const name of ['clear','poly','roundRect','rect','ellipse','circle','moveTo','lineTo','quadraticCurveTo','closePath','fill','stroke'])Graphics.prototype[name]=function(...args){
  for(const v of args.flat(Infinity))if(typeof v==='number')assert.ok(Number.isFinite(v),`${name}: finite geometry`);
  this.ops.push([name,args]);if(name==='fill'||name==='stroke')this.context.instructions.push(name);return this;
};
const cache={};
function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};cache[file]=m.exports;
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  new Function('module','exports','require',code)(m,m.exports,id=>id==='pixi.js'?{Container,Graphics,Text,ColorMatrixFilter}:load(id.startsWith('@/')?id.slice(2)+'.ts':path.resolve(path.dirname(file),id+'.ts')));return m.exports;}
const world=load('lib/isometric-world.ts'),{VENUES,venueForPlace,venuePath}=load('lib/venues.ts'),{businessInterior}=load('lib/business-interiors.ts'),{renderBusinessInterior}=load('components/isometric/business-interior.ts');
assert.equal(Object.keys(VENUES).length,37);
let routes=0,solids=0;const palettes=new Set(),views=[];
for(const place of world.DISTRICTS.flatMap(d=>d.places).filter(p=>!p.outdoor)) {
  const kind=venueForPlace(place.id);assert.ok(kind,`${place.id}: enterable`);
  const v=VENUES[kind],room=businessInterior(place.id);palettes.add([room.wall,room.floor,room.accent].join());
  const blocked=p=>p.x<0||p.y<0||p.x>=v.width||p.y>=v.depth||v.obstacles.some(r=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.d);
  assert.ok(!blocked(v.spawn),`${place.id}: free spawn`);
  for(const f of room.fixtures)assert.ok(f.x>=0&&f.y>=0&&f.x+f.w<=room.width&&f.y+f.d<=room.depth,`${place.id}: equipment inside room`);
  for(const [id,end] of Object.entries(v.stops)) {
    assert.ok(!blocked({x:Math.round(end.x),y:Math.round(end.y)}),`${place.id}/${id}: free interaction`);
    for(const start of Object.values(v.stops)) {
      const route=venuePath(v,start,end);
      if(Math.round(start.x)!==Math.round(end.x)||Math.round(start.y)!==Math.round(end.y))assert.ok(route.length,`${place.id}: ${JSON.stringify(start)} reaches ${id}`);
      let prev={x:Math.round(start.x),y:Math.round(start.y)};
      for(const step of route){assert.ok(!blocked(step),`${place.id}: no furniture clipping`);assert.equal(Math.abs(step.x-prev.x)+Math.abs(step.y-prev.y),1);prev=step;}
      routes++;
    }
  }
  // No isolated walkable pockets; users can tap any reachable floor tile.
  for(let x=0;x<v.width;x++)for(let y=1;y<v.depth;y++)if(!blocked({x,y})&&(x!==Math.round(v.spawn.x)||y!==Math.round(v.spawn.y)))
    assert.ok(venuePath(v,v.spawn,{x,y}).length,`${place.id}: floor ${x},${y} reachable`);
  for(let angle=0;angle<4;angle++) {
    const ground=new Container(),objects=new Container(),targets=[];
    const poly=(g,pts,color)=>g.poly(pts.flatMap(p=>[p.x,p.y])).fill(color);
    renderBusinessInterior(ground,objects,v,angle,{
      person(p){assert.ok(!blocked(p),`${place.id}: staff stands outside furniture`);},target(id){targets.push(id);},
      box(parent,x,y,w,d,h,colors,base=0){
        assert.ok([x,y,w,d,h,base].every(Number.isFinite));assert.ok(w>0&&d>0&&h>=base,`${place.id}: positive solid`);solids++;
        const g=new Graphics();parent.addChild(g);
        const pts=[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}].map(p=>world.project(p,angle));
        const tops=pts.map(p=>({x:p.x,y:p.y-h})),bottom=pts.map(p=>({x:p.x,y:p.y-base}));
        const edges=pts.map((v,i)=>({i,y:v.y+pts[(i+1)%4].y})).sort((a,b)=>a.y-b.y);
        for(const {i}of edges){const j=(i+1)%4;poly(g,[bottom[i],bottom[j],tops[j],tops[i]],pts[i].x<pts[j].x?colors[1]:colors[2]);}poly(g,tops,colors[0]);
      },
    });
    assert.deepEqual(targets.sort(),Object.keys(v.stops).sort(),`${place.id}: all interactions visible`);
    assert.ok(ground.children[0].cached,`${place.id}: shell shader baked into texture`);
    assert.ok(objects.children.filter(c=>c.cached).length===room.fixtures.length,`${place.id}: cached fixtures`);
    const noEmpty=node=>{if(node instanceof Graphics)assert.ok(node.ops.some(([name])=>name==='fill'||name==='stroke'),`${place.id}: empty graphics must not corrupt hit bounds`);node.children.forEach(noEmpty);};
    noEmpty(ground);noEmpty(objects);
    if(angle===0)views.push({room,ground,objects});
  }
}
assert.equal(palettes.size,37,'unique business palettes');
assert.ok(VENUES.garage.width>10&&VENUES.cinema.depth>10,'expanded workshop and halls');
console.log(`Passed: 37 enterable interiors, 37 palettes, ${routes} interaction routes, all open floor reachable, 148 camera views and ${solids} shaded solids.`);
if(process.argv.includes('--preview')) {
  function render(c){let s='';if(c.ops){let pending='';for(const [name,a]of c.ops){
    if(name==='poly'){const v=a[0];pending='M'+v.slice(0,2).join(' ');for(let i=2;i<v.length;i+=2)pending+='L'+v.slice(i,i+2).join(' ');pending+='Z';}
    else if(name==='moveTo')pending+='M'+a.join(' ');else if(name==='lineTo')pending+='L'+a.join(' ');else if(name==='quadraticCurveTo')pending+='Q'+a.join(' ');
    else if(name==='ellipse'||name==='circle'){const[x,y,rx,ry=rx]=a;pending+=`M${x-rx},${y}a${rx},${ry} 0 1,0 ${rx*2},0a${rx},${ry} 0 1,0 ${-rx*2},0Z`;}
    else if(name==='rect'||name==='roundRect'){const[x,y,w,h]=a;pending+=`M${x},${y}h${w}v${h}h${-w}Z`;}
    else if(name==='fill'||name==='stroke'){const v=typeof a[0]==='string'?{color:a[0]}:a[0];s+=`<path d="${pending}" ${name==='fill'?`fill="${v.color}" fill-opacity="${v.alpha??1}"`:`fill="none" stroke="${v.color}" stroke-opacity="${v.alpha??1}" stroke-width="${v.width??1}"`}/>`;pending='';}
  }}for(const child of c.children)s+=render(child);return `<g transform="translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})">${s}</g>`;}
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2240"><rect width="2000" height="2240" fill="#d7e4e4"/>';
  views.forEach(({room,ground,objects},i)=>{const x=i%5*400,y=Math.floor(i/5)*280,q=world.project({x:room.width/2,y:room.depth/2},0),scale=Math.min(.42,370/(32*(room.width+room.depth)));
    objects.children.sort((a,b)=>(a.zIndex??0)-(b.zIndex??0));svg+=`<g transform="translate(${x+200-q.x*scale} ${y+140-q.y*scale}) scale(${scale})">${render(ground)}${render(objects)}</g><text x="${x+200}" y="${y+258}" text-anchor="middle" font-family="Arial" font-size="15" fill="#29475b">${room.id}</text>`;});
  svg+='</svg>';fs.mkdirSync('output/playwright',{recursive:true});require('sharp')(Buffer.from(svg)).png().toFile('output/playwright/business-interiors.png').then(()=>console.log('output/playwright/business-interiors.png'));
}
