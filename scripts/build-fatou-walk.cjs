const fs=require('fs'),T=require('three');
const dir='.local-data/vertex-pack/';
const idle=T.AnimationClip.parse(JSON.parse(fs.readFileSync(dir+'idle.json'))),walk=T.AnimationClip.parse(JSON.parse(fs.readFileSync(dir+'walk.json')));
const references=new Map(idle.tracks.filter(t=>t.name.endsWith('.quaternion')).map(t=>[t.name,new T.Quaternion().fromArray(t.createInterpolant().evaluate(0))]));
const tracks=walk.tracks.map(track=>{const base=references.get(track.name);if(!base)return track.clone();const values=[];const arm=track.name.match(/^DEF-upper_arm([LR])\.quaternion$/);const offset=arm?new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),arm[1]==='L'?.20:-.20):null;for(let i=0;i<track.values.length;i+=4){const q=new T.Quaternion().fromArray(track.values,i),result=base.clone().slerp(q,.38);if(offset)result.multiply(offset).normalize();result.toArray(values,i);}return new T.QuaternionKeyframeTrack(track.name,track.times,values);});
fs.writeFileSync(dir+'fatouWalk.json',JSON.stringify(T.AnimationClip.toJSON(new T.AnimationClip('fatouWalk',walk.duration,tracks))));console.log('Wrote restrained Fatou walking clip:',tracks.length,'tracks');
