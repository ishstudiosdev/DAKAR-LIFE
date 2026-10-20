/** sRGB swatches; Three.js converts these once to linear lighting values. */
export const SKIN_TONES = [
  { color: "#3e2720", label: "Ébène" },
  { color: "#62402d", label: "Brun foncé" },
  { color: "#89583c", label: "Brun" },
  { color: "#b78059", label: "Brun clair" },
  { color: "#dba982", label: "Clair" },
] as const;

export function closestSkinTone(color?: string): string {
  const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  if(!color || !/^#[0-9a-f]{6}$/i.test(color)) return SKIN_TONES[2].color;
  const source=rgb(color);
  return [...SKIN_TONES].sort((a,b)=>{
    const distance=(hex:string)=>rgb(hex).reduce((sum,v,i)=>sum+(v-source[i])**2,0);
    return distance(a.color)-distance(b.color);
  })[0].color;
}
