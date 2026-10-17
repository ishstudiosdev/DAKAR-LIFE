const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const intervals=new Map(),events=new Map();let next=0,starts=0,oscillators=0;
const oldInterval=global.setInterval,oldClear=global.clearInterval;
global.setInterval=fn=>{intervals.set(++next,fn);return next;};global.clearInterval=id=>intervals.delete(id);
global.localStorage={getItem:()=>null,setItem(){}};
global.document={hidden:false,addEventListener(n,fn){if(!events.has(n))events.set(n,new Set());events.get(n).add(fn);},removeEventListener(n,fn){events.get(n)?.delete(fn);}};
const param=()=>({value:0,setValueAtTime(v,t){assert.ok(Number.isFinite(v)&&Number.isFinite(t));},exponentialRampToValueAtTime(v,t){assert.ok(v>0&&Number.isFinite(t));},linearRampToValueAtTime(v,t){assert.ok(Number.isFinite(v)&&Number.isFinite(t));},setTargetAtTime(){}});
const node=()=>({connect(other){return other;},disconnect(){},start(...values){assert.ok(values.every(Number.isFinite));starts++;},stop(){}});
class AudioContext {
  sampleRate=48000;currentTime=0;state='running';destination=node();
  createBuffer(){return{getChannelData:()=>new Float32Array(144000)}}
  createGain(){return{...node(),gain:param()};}
  createBufferSource(){return node();}
  createBiquadFilter(){return{...node(),frequency:param(),Q:param()};}
  createOscillator(){oscillators++;return{...node(),frequency:param()};}
}
global.window={AudioContext};
const m={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync('lib/sound.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m,m.exports);
const sound=m.exports;sound.unlockAudio();
const profiles=['eat','water','sleep','relax','phone','kitchen','keyboard','tools','music','steps','surf','fishing','brush','camera','garden','pages','till','scissors'];
for(const profile of profiles){const before=starts,stop=sound.startActionSound(profile);assert.ok(starts>before,`${profile}: starts audio`);assert.equal(intervals.size,1);[...intervals.values()][0]();stop();assert.equal(intervals.size,0);assert.equal(events.get('visibilitychange').size,0);}
const stop=sound.startActionSound('tools');sound.setMuted(true);assert.equal(intervals.size,0,'mute cancels scheduling');let before=starts;sound.cashRegister();assert.equal(starts,before,'muted till is silent');
sound.setMuted(false);assert.equal(intervals.size,1,'unmute resumes action');document.hidden=true;events.get('visibilitychange').forEach(fn=>fn());assert.equal(intervals.size,0,'hidden tab cancels scheduling');
before=starts;sound.cashRegister();assert.equal(starts,before,'hidden till is silent');document.hidden=false;events.get('visibilitychange').forEach(fn=>fn());assert.equal(intervals.size,1);stop();stop();assert.equal(intervals.size,0,'idempotent cleanup');
before=oscillators;sound.cashRegister();assert.equal(oscillators-before,3,'purchase bell has three notes');
global.setInterval=oldInterval;global.clearInterval=oldClear;
console.log('Passed: 18 synthesized action sounds, purchase bell, one bounded timer, mute/visibility pause and leak-free cleanup.');
