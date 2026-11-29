// Local experiment: offset the upper arms away from the skirt during walking.
// Writes a separate clip; the game's Fatou walk remains unchanged.
const fs=require('fs'),T=require('three'),dir='.local-data/vertex-pack/';
const clip=T.AnimationClip.parse(JSON.parse(fs.readFileSync(dir+'fatouWalk.json')));
for(const track of clip.tracks){
 const match=track.name.match(/^DEF-upper_arm([LR])\.quaternion$/);if(!match)continue;
 const offset=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),match[1]==='L'?.20:-.20);
 for(let i=0;i<track.values.length;i+=4)new T.Quaternion().fromArray(track.values,i).multiply(offset).normalize().toArray(track.values,i);
}
fs.writeFileSync(dir+'fatouArmStudy.json',JSON.stringify(T.AnimationClip.toJSON(clip)));
console.log('Wrote isolated Fatou arm-clearance study');
