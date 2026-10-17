const fs = require('node:fs');
const ts = require('typescript');
const assert = require('node:assert/strict');
const vector = () => ({x:0,y:0,set(x,y=x) { assert.ok([x,y].every(Number.isFinite));this.x=x;this.y=y; }});
class Container {
  position = vector(); scale = vector(); pivot = vector(); children = [];
  addChild(...children) { this.children.push(...children); }
  get x(){return this.position.x;} get y(){return this.position.y;}
}
class Text extends Container { anchor = vector(); }
class Graphics extends Container { operations = []; }
let calls = 0;
for (const method of ['clear','poly','moveTo','lineTo','quadraticCurveTo','closePath','ellipse','circle','roundRect','fill','stroke']) {
  Graphics.prototype[method] = function (...args) {
    for (const value of args.flat(Infinity)) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value), method);
    }
    calls++;
    if (method === 'clear') this.operations = [];
    else this.operations.push({method, args});
    return this;
  };
}
const cache = new Map();
function load(path) {
  if (cache.has(path)) return cache.get(path);
  const mod = {exports:{}};
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020}}).outputText;
  new Function('module','exports','require', code)(mod, mod.exports, name => {
    if (name === 'pixi.js') return {Container, Graphics, Text};
    return load(name.replace('@/', '').replace(/^\.\//, 'lib/') + '.ts');
  });
  cache.set(path, mod.exports);
  return mod.exports;
}
const {CharacterRig} = load('components/isometric/character-rig.ts');
const {characterDirection} = load('lib/character-direction.ts');
const {characterFace} = load('lib/character-face.ts');
const {unproject} = load('lib/isometric-world.ts');
const eyeCount = rig => rig.headInk.operations.filter(op => op.method === 'fill' && op.args[0]?.color === '#fff9ef').length;
// These are the actual screen directions: ordinary grid steps project to
// diagonals, and must show both eyes regardless of the camera rotation.
const directions = [
  {name:'front', x:0, y:32, eyes:2, side:false, back:false},
  {name:'diagonal left', x:-32, y:16, eyes:2, side:false, back:false},
  {name:'diagonal right', x:32, y:16, eyes:2, side:false, back:false},
  {name:'profile left', x:-32, y:0, eyes:1, side:true, back:false},
  {name:'profile right', x:32, y:0, eyes:1, side:true, back:false},
  {name:'back', x:0, y:-32, eyes:0, side:false, back:true},
  {name:'back left', x:-32, y:-16, eyes:0, side:false, back:true},
  {name:'back right', x:32, y:-16, eyes:0, side:false, back:true},
];
for (let angle = 0; angle < 4; angle++) {
  for (const direction of directions) {
    const facing = unproject(direction, angle);
    const orientation = characterDirection(facing, angle);
    assert.equal(orientation.side, direction.side, direction.name);
    assert.equal(orientation.back, direction.back, direction.name);
    for (const hairStyle of ['short','afro','braids','dreads','bald']) {
      const rig = new CharacterRig();
      rig.update({x:0,y:0}, angle, {hairStyle}, 'Test', 0, 'idle', false, facing);
      assert.equal(eyeCount(rig), direction.eyes, `${hairStyle}: ${direction.name}, camera ${angle}`);
    }
  }
}
assert.equal(characterDirection({x:0,y:0}, 0).side, false, 'zero direction keeps a complete face');
const mirroredRight = characterFace({hair:'#140c08', side:true, facing:1}).map(shape => ({
  ...shape,
  commands:shape.commands.map(c => c[0] === 'Q' ? ['Q',100-c[1],c[2],100-c[3],c[4]] : c[0] === 'Z' ? c : [c[0],100-c[1],c[2]]),
}));
assert.deepEqual(characterFace({hair:'#140c08', side:true, facing:-1}), mirroredRight, 'profile features mirror together');
console.log('Passed: eye visibility in eight directions at all four camera rotations, all hairstyles, and mirrored profiles.');
let cases = 0;
for (const hairStyle of ['short','afro','braids','dreads','bald'])
  for (const outfit of ['streetwear','boubou','business','sport'])
    for (let angle = 0; angle < 4; angle++)
      for (const pose of ['idle','walk','sleep','eat','wash','sit','dine']) {
        const rig = new CharacterRig();
        const retainedChildren = [...rig.children];
        for (const facing of [{x:0,y:1},{x:0,y:-1},{x:1,y:0},{x:-1,y:0},{x:1,y:-1},{x:-1,y:1},{x:1,y:1},{x:-1,y:-1}])
          rig.update({x:2,y:3}, angle, {hairStyle, outfit, accessory:'glasses'}, 'Test', 1.2, pose, true, facing);
        assert.deepEqual(rig.children, retainedChildren, 'retained rig containers');
        cases++;
      }
console.log(`Passed: ${cases} character combinations, eight facing directions each, finite art geometry (${calls} calls).`);
// Reuse a rig over many frames: one-shot geometry checks miss transition bugs.
for (const accessory of ['none','glasses','chain','cap','earrings']) {
  const rig = new CharacterRig();
  let time = 0;
  for (const pose of ['idle','walk','idle','sit','dine','walk','sleep','idle']) {
    for (let frame = 0; frame < 60; frame++) {
      time += 1 / 60;
      rig.update({x:2,y:3}, Math.floor(time) % 4, {accessory, outfit:'business'}, 'Test', time, pose, true, {x:1,y:0});
      assert.ok(rig.walkingBlend >= 0 && rig.walkingBlend <= 1);
      assert.ok(rig.seatedBlend >= 0 && rig.seatedBlend <= 1);
    }
  }
  assert.ok(rig.walkingBlend < 0.001, 'walking settles after stopping');
  assert.ok(rig.seatedBlend < 0.001, 'seated pose settles after standing');
}
console.log('Passed: continuous pose transitions and all five accessories.');

const {CITY_PRESENTATIONS,actionPresentation}=load('lib/action-presentation.ts');
const {CITY_ACTIVITIES}=load('lib/city-activities.ts');
for(const mission of CITY_ACTIVITIES)assert.ok(CITY_PRESENTATIONS[mission.placeId],`${mission.placeId}: animated action and sound`);
const actionPoses=[...new Set(Object.values(CITY_PRESENTATIONS).map(p=>p.pose)), 'eat','dine','sleep','wash','style','relax','phone'];
for(const pose of actionPoses)for(let angle=0;angle<4;angle++) {
  const rig=new CharacterRig(.32),ghost=new Graphics();
  const frames=[];
  for(const t of [.1,.4,.8,1.2]) {
    rig.update({x:3,y:4},angle,{hairStyle:'short'},'',t,pose);
    rig.drawSilhouette(ghost);
    assert.equal(ghost.alpha,.43,'hidden actors use a translucent silhouette');
    assert.ok(ghost.scale.x>0&&ghost.scale.x<.4,'silhouette matches street scale');
    frames.push(JSON.stringify([rig.ink.operations,rig.headInk.operations,rig.actionInk.operations,rig.body.position,rig.body.rotation]));
    assert.equal(rig.actionInk.zIndex,characterDirection({x:0,y:1},angle).back?-1:3,'held props sort in front of the face or behind the back');
  }
  assert.ok(new Set(frames).size>1,`${pose}: moves over time`);
}
assert.equal(actionPresentation('relax',undefined,'iso-sofa').pose,'sit');
assert.equal(actionPresentation('eat','cafe','cafe-table-1').pose,'dine');
console.log(`Passed: all 40 missions have sound/pose profiles; ${actionPoses.length} animated actions and scaled silhouettes at four camera angles.`);

const {BOUBOUS}=load('lib/boubou-catalog.ts');
for(const item of BOUBOUS)for(let angle=0;angle<4;angle++)for(const pose of ['idle','walk',...actionPoses]) {
  const rig=new CharacterRig();
  rig.update({x:0,y:0},angle,{outfit:item.id,hairStyle:'short'},'',.1,pose);
  const first=JSON.stringify(rig.ink.operations);
  rig.update({x:0,y:0},angle,{outfit:item.id,hairStyle:'short'},'',.4,pose);
  if(['eat','dine','train','type','fish','wash'].includes(pose))assert.notEqual(JSON.stringify(rig.ink.operations),first,`${item.id}: ${pose} hands animate`);
}
const idle=new CharacterRig(),beforeIdle=calls;
idle.update({x:0,y:0},0,{hairStyle:'afro'},'Idle',.1,'idle');
const initialCost=calls-beforeIdle,head=idle.headInk.operations,body=idle.ink.operations,shadow=idle.shadow.operations,beforeReuse=calls;
idle.update({x:0,y:0},0,{hairStyle:'afro'},'Idle',.2,'idle');
const reuseCost=calls-beforeReuse;
assert.equal(idle.headInk.operations,head,'unchanged face/hair keeps its paths');
assert.equal(idle.ink.operations,body,'idle breathing reuses body paths');
assert.equal(idle.shadow.operations,shadow,'unchanged shadow keeps its paths');
assert.ok(calls-beforeReuse<initialCost*.1,'idle redraw work falls by more than 90 percent');
idle.update({x:0,y:0},0,{hairStyle:'afro',outfit:'boubou-ndar-signature'},'Idle',.3,'idle');
assert.notEqual(idle.headInk.operations,head,'equipping moussor invalidates the head cache');
console.log(`Passed: all 18 boubou editions keep action poses at four camera angles; idle geometry calls ${initialCost} -> ${reuseCost}.`);

// Optional visual QA: export the rig's actual drawing commands as SVG,
// then rasterize them without needing a browser or a GPU.
if (process.argv.includes('--preview')) {
  function svgGraphics(graphics) {
    let path = '', painted = false, output = '';
    for (const {method, args:a} of graphics.operations) {
      if (method !== 'fill' && method !== 'stroke' && painted) { path = ''; painted = false; }
      if (method === 'moveTo') path += `M${a[0]} ${a[1]} `;
      else if (method === 'lineTo') path += `L${a[0]} ${a[1]} `;
      else if (method === 'quadraticCurveTo') path += `Q${a.join(' ')} `;
      else if (method === 'closePath') path += 'Z ';
      else if (method === 'ellipse' || method === 'circle') {
        const [x,y,rx] = a, ry = method === 'circle' ? rx : a[3];
        path += `M${x-rx} ${y} A${rx} ${ry} 0 1 0 ${x+rx} ${y} A${rx} ${ry} 0 1 0 ${x-rx} ${y} Z `;
      } else if (method === 'roundRect') {
        const [x,y,w,h,r] = a;
        path += `M${x+r} ${y} H${x+w-r} Q${x+w} ${y} ${x+w} ${y+r} V${y+h-r} Q${x+w} ${y+h} ${x+w-r} ${y+h} H${x+r} Q${x} ${y+h} ${x} ${y+h-r} V${y+r} Q${x} ${y} ${x+r} ${y} Z `;
      } else if(method==='poly') {const points=a[0];path+='M'+points.slice(0,2).join(' ');for(let i=2;i<points.length;i+=2)path+='L'+points.slice(i,i+2).join(' ');path+='Z';
      } else if (method === 'fill' || method === 'stroke') {
        const style = typeof a[0] === 'string' ? {color:a[0]} : a[0];
        output += `<path d="${path}" ${method === 'fill' ? `fill="${style.color}"` : `fill="none" stroke="${style.color}" stroke-width="${style.width}" stroke-linecap="round" stroke-linejoin="round"`} opacity="${style.alpha ?? 1}"/>`;
        painted = true;
      }
    }
    return output;
  }
  const hairStyles = ['dreads','braids','short','afro','bald'];
  if(process.argv.includes('--actions')) {
    let cells='';const width=1200,height=Math.ceil(actionPoses.length/6)*250;
    actionPoses.forEach((pose,i)=>{
      const rig=new CharacterRig();rig.update({x:0,y:0},0,{hairStyle:'short',outfit:'streetwear',outfitColor:'#347b8c'},'',.8,pose);
      const ink=[rig.hairBack,rig.ink,rig.headInk,rig.actionInk].map(svgGraphics).join('');
      cells+=`<g transform="translate(${i%6*200+100} ${Math.floor(i/6)*250+205})"><g transform="translate(0 ${rig.body.position.y}) rotate(${rig.body.rotation*180/Math.PI}) scale(1.6)">${ink}</g><text y="32" text-anchor="middle" font-family="Arial" font-size="15" fill="#28485e">${pose}</text></g>`;
    });
    fs.mkdirSync('output/playwright',{recursive:true});require('sharp')(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#e4e9dc"/>${cells}</svg>`)).png().toFile('output/playwright/action-poses.png').then(()=>console.log('output/playwright/action-poses.png'));
  }
  const views = process.argv.includes('--rear') ? [...directions.slice(5),{...directions[5],name:'back + cap',accessory:'cap'}] : directions.slice(0, 5);
  const cellW = 180, cellH = 255;
  let artwork = '';
  for (const [row,hairStyle] of hairStyles.entries()) {
    for (const [col,direction] of views.entries()) {
      const rig = new CharacterRig();
      rig.update({x:0,y:0}, 0, {hairStyle, skinTone:'#703c25', outfit:'business', outfitColor:'#28617b',accessory:direction.accessory??'none'}, '', 0, 'idle', false, unproject(direction,0));
      const drawings = [rig.hairBack, rig.ink, rig.headInk].map(svgGraphics).join('');
      artwork += `<g transform="translate(${col*cellW},${row*cellH})"><text x="90" y="20" text-anchor="middle" font-size="13">${hairStyle}: ${direction.name}</text><g transform="translate(90,230) scale(2.1)">${drawings}</g></g>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cellW*views.length}" height="${cellH*hairStyles.length}"><rect width="100%" height="100%" fill="#f3e5cd"/>${artwork}</svg>`;
  const preview = require('node:path').join(require('node:os').tmpdir(), process.argv.includes('--rear') ? 'dakarlife-character-rear.png' : 'dakarlife-character-directions.png');
  require('sharp')(Buffer.from(svg)).png().toFile(preview).then(() => console.log(`Preview: ${preview}`)).catch(error => { console.error(error); process.exitCode = 1; });
}
