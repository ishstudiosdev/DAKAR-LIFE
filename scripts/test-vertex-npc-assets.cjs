const fs=require('fs'),assert=require('assert'),T=require('three');const load=require('./load-ts.cjs');
(async()=>{const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');let l=new GLTFLoader();l.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));const {NPC_CAST}=load('lib/npc-catalog.ts'),{vertexNpcDesign}=load('lib/vertex-npc-design.ts');let keys=new Set();for(const p of NPC_CAST){const d=vertexNpcDesign(p);if(d)Object.keys(d.appearance.values).forEach(n=>keys.add(n));}
for(const variant of ['marieme','fatou']){let b=fs.readFileSync('.local-data/vertex-pack/npc-'+variant+'.glb'),root=(await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;const body=[];root.traverse(o=>{if(o.isSkinnedMesh&&o.name.includes('Female_Basemesh')&&o.morphTargetDictionary)body.push(o)});assert(body.length);for(const key of keys)assert(body.some(o=>key in o.morphTargetDictionary),variant+' lacks '+key);assert(root.getObjectByName(variant==='fatou'?'Fatou_FlaredDress':'MariemeSalonTop'));assert(root.getObjectByName('Fatou_Headwrap'),variant+' needs the independent headwrap');
for(const profile of NPC_CAST){const d=vertexNpcDesign(profile);if(!d||d.variant!==variant)continue;
 const parts={cornrows:['MeshyCornrows'],puffs:['StarterAfro'],bun:['StarterAfro','MariemeBun'],wrap:['Fatou_Headwrap','Fatou_WrapFold','Fatou_WrapKnot'],hijab:['FatouHijab'],fullafro:['NpcFullAfro'],shortafro:['MeshyShortAfroStudy','ShortAfroUnderlay'],straight:['MeshyStraightHairStudy']}[d.hair];
 assert(parts,`${profile.name}: unknown hairstyle ${d.hair}`);
 for(const part of parts)assert(root.getObjectByName(part),`${profile.name}: ${variant} lacks ${part}`);
}
console.log('PASS',variant,'NPC asset',Math.round(b.length/1024/1024)+' MiB',keys.size,'controls and selected hairstyles');}
})().catch(e=>{console.error(e);process.exitCode=1});
