const assert=require('node:assert/strict');
const fs=require('node:fs');
/** Independently verify scene pivots against the actual two terrain triangles. */
module.exports=function checkGround(manifest,scene){
  const glb=fs.readFileSync('public/models/foliage/outdoor-browser.glb');
  assert.equal(glb.subarray(0,4).toString(),'glTF');
  const jsonLength=glb.readUInt32LE(12);
  const model=JSON.parse(glb.subarray(20,20+jsonLength).toString('utf8'));
  const names=new Set(model.nodes.map(node=>node.name));
  for(const object of scene.objects.filter(o=>o.sourceId.startsWith('foliage:'))){
    const name=object.sourceId.slice('foliage:'.length);
    assert.ok(names.has(name),`${object.id} references missing foliage model ${name}`);
  }
  const t=manifest.terrain;let maxError=0;
  for(const object of scene.objects){
    const [x,y,z]=object.position;
    const fx=Math.max(0,Math.min(t.cols-1,(x-t.minX)/t.stepX));
    const fz=Math.max(0,Math.min(t.rows-1,(z-t.minZ)/t.stepZ));
    const a=Math.floor(fx),b=Math.floor(fz),tx=fx-a,tz=fz-b;
    const h00=t.values[b*t.cols+a],h10=t.values[b*t.cols+Math.min(a+1,t.cols-1)];
    const h01=t.values[Math.min(b+1,t.rows-1)*t.cols+a],h11=t.values[Math.min(b+1,t.rows-1)*t.cols+Math.min(a+1,t.cols-1)];
    const height=tx+tz<=1?h00+(h10-h00)*tx+(h01-h00)*tz:h11+(h01-h11)*(1-tx)+(h10-h11)*(1-tz);
    const error=Math.abs(y-height);maxError=Math.max(maxError,error);
    assert.ok(error<=.000501,`${object.id} floats ${error}m above rendered terrain`);
  }
  return maxError;
};
