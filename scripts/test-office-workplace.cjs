const fs = require("node:fs"), ts = require("typescript"), assert = require("node:assert/strict"), cache = new Map();
function load(name) { if (cache.has(name)) return cache.get(name); const module={exports:{}}; cache.set(name,module.exports); const code=ts.transpileModule(fs.readFileSync(`lib/${name}.ts`,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText; new Function("module","exports","require",code)(module,module.exports,p=>load(p.replace("./",""))); cache.set(name,module.exports); return module.exports; }
const { OFFICE_FIXTURES, OFFICE_OBSTACLES, OFFICE_SHIFT_ROUTE, OFFICE_SPAWN, OFFICE_STOPS, officeNextStation } = load("office-workplace");
const { blocked, findPath } = load("isometric-world");
assert.deepEqual(OFFICE_SHIFT_ROUTE,["reception","archives","meeting","delivery"]);
assert.equal(officeNextStation(4),null);
assert.equal(OFFICE_FIXTURES.length,5);
for (const id of ["diallo",...OFFICE_SHIFT_ROUTE,"exit"]) { const stop=OFFICE_STOPS[id]; assert.ok(stop,`${id} has a station`); assert.equal(blocked(stop.x,stop.y,"shop",OFFICE_OBSTACLES),false,`${id} is walkable`); const route=findPath(OFFICE_SPAWN,stop,"shop",OFFICE_OBSTACLES); const there=Math.hypot(OFFICE_SPAWN.x-stop.x,OFFICE_SPAWN.y-stop.y)<.6; assert.ok(route.length||there,`${id} is reachable`); }
for(let i=0;i<OFFICE_SHIFT_ROUTE.length-1;i++) assert.ok(findPath(OFFICE_STOPS[OFFICE_SHIFT_ROUTE[i]],OFFICE_STOPS[OFFICE_SHIFT_ROUTE[i+1]],"shop",OFFICE_OBSTACLES).length,`shift leg ${i+1} connected`);
console.log("Tour Diallo workplace: manager, four stations, and complete walkable shift route passed.");
