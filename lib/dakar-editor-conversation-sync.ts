import {readEditorSync,writeEditorSync,type SyncMessage} from './dakar-editor-sync';
import {parseCityKey} from './dakar-city-profiles';
import type {CodexMapRequest} from './dakar-editor-codex';

export async function recordEditorMessage(input:CodexMapRequest,message:SyncMessage){
 const city=parseCityKey(input.document.cityId);
 for(let attempt=0;attempt<4;attempt++){
  const shared=await readEditorSync(city);
  try{return await writeEditorSync(city,{baseRevision:shared?.revision??null,...(!shared?{document:input.document,selectedId:input.selectedId}:{}),history:[...(shared?.history??[]),message]});}
  catch(error){if(!(error instanceof Error)||error.message!=='SYNC_CONFLICT'||attempt===3)throw error;}
 }
}
