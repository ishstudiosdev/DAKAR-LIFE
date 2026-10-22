import { NextRequest,NextResponse } from 'next/server';
import { localMapRequestAllowed as allowed } from '@/lib/dakar-editor-local';
import { readFile,writeFile,mkdir,rename } from 'node:fs/promises';
import path from 'node:path';
import { parseEditorDocument } from '@/lib/dakar-editor-data';
import { createDefaultEditorDocument } from '@/lib/dakar-city-layout';
import { cityProfile, parseCityKey, type CityKey } from '@/lib/dakar-city-profiles';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const file=(city:CityKey)=>path.join(process.cwd(),'public',cityProfile(city).projectUrl);
export async function GET(request:NextRequest){
 if(!allowed(request))return NextResponse.json({error:'Project map editing is available only on the local development server.'},{status:403});
 let city:CityKey;try{city=parseCityKey(request.nextUrl.searchParams.get('city'));}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unknown city.'},{status:400});}
 try{
  let text:string;
  try{text=await readFile(file(city),'utf8');}catch(error){
   if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;
   if(city==='dakar')return NextResponse.json({document:createDefaultEditorDocument()});
   text=await readFile(path.join(process.cwd(),'public',cityProfile(city).defaultUrl!),'utf8');
  }
  const document=parseEditorDocument(text);
  if((document.cityId??'dakar')!==city)throw new Error('The saved scene belongs to another city.');
  return NextResponse.json({document});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to load city.'},{status:500});}
}
export async function PUT(request:NextRequest){
 if(!allowed(request))return NextResponse.json({error:'Project map editing is available only on the local development server.'},{status:403});
 try{
 const city=parseCityKey(request.nextUrl.searchParams.get('city'));
 const text=await request.text();if(text.length>4000000)return NextResponse.json({error:'Scene file is too large.'},{status:413});
 const document=parseEditorDocument(text),target=file(city);
 if((document.cityId??'dakar')!==city)throw new Error('This scene belongs to another city. Switch to its editor before saving.');
 await mkdir(path.dirname(target),{recursive:true});
 const temp=target+'.'+crypto.randomUUID()+'.tmp';await writeFile(temp,JSON.stringify(document,null,2)+'\n','utf8');await rename(temp,target);
 return NextResponse.json({ok:true});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to save scene.'},{status:400});}
}
