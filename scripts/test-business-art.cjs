const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
class Container{
  children=[];x=0;y=0;sx=1;sy=1;
  position={set:(x,y=x)=>{this.x=x;this.y=y;}};scale={set:(x,y=x)=>{this.sx=x;this.sy=y;}};
  addChild(...v){this.children.push(...v);return v[0];}
}
class Graphics extends Container{ops=[];}
class Text extends Container{anchor={set(){}};}
for(const name of ['poly','roundRect','rect','ellipse','circle','moveTo','lineTo','quadraticCurveTo','closePath','fill','stroke'])Graphics.prototype[name]=function(...args){
  for(const v of args.flat(Infinity))if(typeof v==='number')assert.ok(Number.isFinite(v),`${name}: finite geometry`);
  this.ops.push([name,args]);return this;
};
const cache={};
function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};cache[file]=m.exports;
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  new Function('module','exports','require',code)(m,m.exports,id=>id==='pixi.js'?{Container,Graphics,Text}:load(id.startsWith('@/')?id.slice(2)+'.ts':path.resolve(path.dirname(file),id+'.ts')));return m.exports;}
const w=load('lib/isometric-world.ts'),ids=load('lib/business-identity.ts'),{cityBuilding}=load('components/isometric/city-building.ts');
const places=w.DISTRICTS.flatMap(d=>d.places).filter(p=>!p.outdoor);
assert.deepEqual(Object.keys(ids.BUSINESS_IDENTITIES).sort(),places.map(p=>p.id).sort(),'every destination has a semantic landmark');
const views=[];let cases=0,boxes=0;
for(const place of places)for(let angle=0;angle<4;angle++){
  const p={...place,x:0,y:0},c=new Container(),h=(p.h??76)+(p.architecture==='terrace'?18:0);
  const poly=(g,pts,color,alpha=1)=>g.poly(pts.flatMap(p=>[p.x,p.y])).fill({color,alpha});
  const box=(parent,x,y,width,depth,height,colors,base=0)=>{
    assert.ok(width>0&&depth>0&&height>=base,'positive solid dimensions');
    if(base>=h)assert.ok(x>=-.21&&y>=-.21&&x+width<=p.w+.23&&y+depth<=p.d+.23,`${p.id}: roof equipment stays on the lot`);
    boxes++;const g=new Graphics();parent.addChild(g);
    const pts=[{x,y},{x:x+width,y},{x:x+width,y:y+depth},{x,y:y+depth}].map(p=>w.project(p,angle));
    const tops=pts.map(p=>({x:p.x,y:p.y-height})),bottom=pts.map(p=>({x:p.x,y:p.y-base}));
    const edges=pts.map((v,i)=>({i,y:v.y+pts[(i+1)%4].y})).sort((a,b)=>a.y-b.y);
    for(const {i} of edges){const j=(i+1)%4;poly(g,[bottom[i],bottom[j],tops[j],tops[i]],pts[i].x<pts[j].x?colors[1]:colors[2]);}poly(g,tops,colors[0]);
  };
  cityBuilding(c,p,h,p.color,angle,{poly,box,glow(){}},p.architecture);
  const checkBounds=node=>{
    if(node instanceof Graphics)assert.ok(node.ops.some(([name])=>name==='fill'||name==='stroke'),`${p.id}: no empty geometry can expand bounds to the origin`);
    node.children.forEach(checkBounds);
  };checkBounds(c);
  assert.ok(c.children.length>5,`${p.id}: detailed retained geometry`);cases++;
  if(angle===0)views.push({p,c});
}
console.log(`Passed: all ${places.length} businesses have recognizable equipment, ${cases} building/camera combinations, ${boxes} positive solids; equipment stays off paths.`);

if(process.argv.includes('--preview')){
  function render(c){let s='';if(c.ops){let pending='';for(const [name,a] of c.ops){
    if(name==='poly'){const v=a[0];pending='M'+v.slice(0,2).join(' ');for(let i=2;i<v.length;i+=2)pending+='L'+v.slice(i,i+2).join(' ');if(a[1]!==false)pending+='Z';}
    else if(name==='moveTo')pending+='M'+a.join(' ');
    else if(name==='lineTo')pending+='L'+a.join(' ');
    else if(name==='quadraticCurveTo')pending+='Q'+a.join(' ');
    else if(name==='closePath')pending+='Z';
    else if(name==='ellipse'||name==='circle'){const[x,y,rx,ry=rx]=a;pending+=`M${x-rx},${y}a${rx},${ry} 0 1,0 ${rx*2},0a${rx},${ry} 0 1,0 ${-rx*2},0Z`;}
    else if(name==='rect'||name==='roundRect'){const[x,y,w,h,r=0]=a;pending+=`M${x+r},${y}h${w-2*r}q${r},0 ${r},${r}v${h-2*r}q0,${r} ${-r},${r}h${-w+2*r}q${-r},0 ${-r},${-r}v${-h+2*r}q0,${-r} ${r},${-r}Z`;}
    else if(name==='fill'||name==='stroke'){const v=typeof a[0]==='string'?{color:a[0]}:a[0];s+=`<path d="${pending}" ${name==='fill'?`fill="${v.color}" fill-opacity="${v.alpha??1}"`:`fill="none" stroke="${v.color}" stroke-width="${v.width??1}" stroke-linecap="round" stroke-linejoin="round"`}/>`;pending='';}
  }}for(const child of c.children)s+=render(child);return `<g transform="translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})">${s}</g>`;}
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1890"><rect width="1800" height="1890" fill="#e8f1e9"/>';
  views.forEach(({p,c},i)=>{const x=(i%6)*300,y=Math.floor(i/6)*270,q=w.project({x:p.w/2,y:p.d/2},0);svg+=`<g transform="translate(${x+150-q.x*.60} ${y+190-q.y*.60}) scale(.60)">${render(c)}</g><text x="${x+150}" y="${y+250}" text-anchor="middle" font-family="Arial" font-size="15" fill="#29475b">${p.name.replace(/&/g,'&amp;')}</text>`;});
  svg+='</svg>';const target='output/playwright/business-landmarks.png';
  fs.mkdirSync(path.dirname(target),{recursive:true});require('sharp')(Buffer.from(svg)).png().toFile(target).then(()=>console.log(target));
}
