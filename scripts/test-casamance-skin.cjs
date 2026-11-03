const assert=require('node:assert/strict');
const {casamanceSkinMask,recolorCasamancePixels,PILOT_TONES}=require('./load-ts.cjs')('lib/casamance-skin.ts');
for(const material of ['tank top black','joggers bpants','sports fit female']){
 for(const y of [.01,.1,.3,.45])for(const x of [.05,.25,.5,.75,.95])for(const color of [[130,80,50],[240,220,80],[100,130,125]])assert.equal(casamanceSkinMask(material,x,y,...color),0,'footwear and trouser rows stay untouched');
 for(const x of [.05,.5,.95])assert.equal(casamanceSkinMask(material,x,.65,130,80,50),1,'hands and arms selected');
}
for(const material of ['faceM_casamance','faceF_casamance']){
 assert.equal(casamanceSkinMask(material,.05,.85,130,80,50),0,'eye atlas protected');
 assert.equal(casamanceSkinMask(material,.95,.85,130,80,50),0,'teeth atlas protected');
 assert.equal(casamanceSkinMask(material,.5,.88,130,80,50),1,'forehead recolors without speckles');
}
const outputs=[];
for(const tone of PILOT_TONES){const p=new Uint8ClampedArray([130,80,50,255,130,80,50,255]);recolorCasamancePixels(p,1,2,'faceM_casamance',tone);outputs.push([...p.slice(4)]);}
assert.equal(new Set(outputs.map(p=>p.join(','))).size,5,'five visibly distinct skin colors');
const p=new Uint8ClampedArray(4*100*100).fill(100);for(let i=3;i<p.length;i+=4)p[i]=255;
const before=p.slice();recolorCasamancePixels(p,100,100,'sports fit female',PILOT_TONES[4]);
assert.deepEqual(p.slice(0,100*47*4),before.slice(0,100*47*4));
console.log('Atlas tests passed: garment rows, eyes, teeth protected; hand/arm and forehead coverage.');
