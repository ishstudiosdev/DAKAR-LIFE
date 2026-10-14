require("typescript");
const fs = require("fs"), vm = require("vm"), ts = require("typescript");
const source = fs.readFileSync("lib/park-games.ts", "utf8");
const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
const moduleBox = { exports: {} };
vm.runInNewContext(js, { module: moduleBox, exports: moduleBox.exports, require, console, Math });
const { newDama, damaMoves, playDama, newLudo, rollLudo, playLudo, ludoLegalTokens } = moduleBox.exports;
const assert = require("assert");

let dama = newDama();
assert.equal(dama.board.filter(Boolean).length, 24);
assert.ok(damaMoves(dama).length > 0);
dama = playDama(dama, damaMoves(dama)[0]);
assert.equal(dama.turn, 1);

let ludo = newLudo(2);
ludo = rollLudo(ludo, 6);
assert.deepEqual(Array.from(ludoLegalTokens(ludo)), [0, 1, 2, 3]);
ludo = playLudo(ludo, 0);
assert.equal(ludo.tokens[0][0], 0);
assert.equal(ludo.turn, 0);
ludo = rollLudo(ludo, 3);
ludo = playLudo(ludo, 0);
assert.equal(ludo.tokens[0][0], 3);
assert.equal(ludo.turn, 1);

let capture = newLudo(2);
capture.tokens[0][0] = 13;
capture.tokens[1][0] = 1;
capture.die = 1;
capture = playLudo(capture, 0);
assert.equal(capture.tokens[1][0], -1, "landing on an unsafe opponent sends it home");
assert.equal(capture.turn, 0, "a capture earns another roll");

let triples = newLudo(2);
triples = playLudo(rollLudo(triples, 6), 0);
triples = playLudo(rollLudo(triples, 6), 0);
triples = rollLudo(triples, 6);
assert.equal(triples.turn, 1, "three consecutive sixes end the turn");
assert.equal(triples.die, null);
console.log("Park games: Dama setup/moves and Ludo entry/turn flow passed.");
