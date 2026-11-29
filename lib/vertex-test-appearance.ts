export const VERTEX_TEST_KEY='dakarlife-vertex-test-v1';
export type VertexTestAppearance={height:number;tone:number;hair:'cornrows'|'afro'|'none';values:Record<string,number>};
export function parseVertexAppearance(raw:string|null):VertexTestAppearance {
 const fallback:VertexTestAppearance={height:1.63,tone:4,hair:'cornrows',values:{}};
 try {const x=JSON.parse(raw||'null');if(!x||typeof x!=='object')return fallback;
 const values:Record<string,number>={};if(x.values&&typeof x.values==='object')for(const [key,value] of Object.entries(x.values))if(typeof value==='number'&&Number.isFinite(value)&&key.length<80)values[key]=Math.max(0,Math.min(.8,value));
 return {height:typeof x.height==='number'&&Number.isFinite(x.height)?Math.max(1.45,Math.min(1.9,x.height)):fallback.height,tone:Number.isInteger(x.tone)?Math.max(0,Math.min(4,x.tone)):fallback.tone,hair:['cornrows','afro','none'].includes(x.hair)?x.hair:fallback.hair,values};
 }catch{return fallback;}
}
