import {mkdir,readFile,writeFile,rename,rmdir} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {HOME_ADDRESSES,type Residence} from './home-addresses';
import {getSupabaseAdmin} from './supabase-admin';
type Claims=Record<string,string>;
const address=(houseId:string,worldId:string):Residence=>({houseId,worldId,address:HOME_ADDRESSES.find(h=>h.id===houseId)?.address??'Address unavailable'});
export function localHousingStore(directory:string){
 return {async claim(owner:string,worldId:string){
  await mkdir(directory,{recursive:true});const lock=join(directory,'housing.lock');let locked=false;
  for(let i=0;i<150;i++){try{await mkdir(lock);locked=true;break;}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;await new Promise(r=>setTimeout(r,20));}}
  if(!locked)throw Error('Housing server busy. Please retry.');
  try{const file=join(directory,'housing-v1.json');let worlds:Record<string,Claims>={};try{worlds=JSON.parse(await readFile(file,'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
   const claims=worlds[worldId]??={};if(!claims[owner]){const used=new Set(Object.values(claims));const free=HOME_ADDRESSES.find(h=>!used.has(h.id));if(!free)throw Error('This neighborhood is full. No existing resident will be displaced.');claims[owner]=free.id;const temp=join(directory,'housing-'+randomUUID()+'.tmp');await writeFile(temp,JSON.stringify(worlds),{flag:'wx'});await rename(temp,file);}
   return {home:address(claims[owner],worldId),occupied:Object.values(claims)};
  }finally{await rmdir(lock);}
 }};
}
export async function claimResidence(owner:string,live:boolean){
 const worldId=process.env.DAKARLIFE_WORLD_ID||'original-dakar';
 if(!live)return localHousingStore(process.env.DAKARLIFE_DATA_DIR||join(process.cwd(),'.local-data')).claim(owner,worldId);
 const admin=getSupabaseAdmin();if(!admin)throw Error('Online housing is not configured.');
 for(let attempt=0;attempt<HOME_ADDRESSES.length+2;attempt++){
  const {data,error}=await admin.from('housing_assignments').select('player_id,house_id').eq('world_id',worldId);if(error)throw Error('The online housing registry must be installed.');
  const own=data.find(r=>r.player_id===owner);if(own)return {home:address(own.house_id,worldId),occupied:data.map(r=>r.house_id as string)};
  const used=new Set(data.map(r=>r.house_id));const free=HOME_ADDRESSES.find(h=>!used.has(h.id));if(!free)throw Error('This neighborhood is full. No existing resident will be displaced.');
  const result=await admin.from('housing_assignments').insert({world_id:worldId,player_id:owner,house_id:free.id});if(result.error&&result.error.code!=='23505')throw Error('Unable to reserve your home. Please retry.');
 }
 throw Error('Housing server busy. Please retry.');
}
