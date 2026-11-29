import forms from '../assets/character-reference/facial-forms.json';

export const FACIAL_OPTIONS=forms;
export type FacialFeatures={nose:keyof typeof forms.nose;mouth:keyof typeof forms.mouth;eyes:keyof typeof forms.eyes;face:keyof typeof forms.face};
export const DEFAULT_FACE:FacialFeatures={nose:'original',mouth:'original',eyes:'original',face:'oval'};
export function normalizeFace(value?:Partial<FacialFeatures> | null):FacialFeatures {
  const v=value ?? {};
  return Object.fromEntries((['nose','mouth','eyes','face'] as const).map(key=>[key,typeof v[key]==='string' && Object.hasOwn(forms[key],v[key]!) ? v[key] : DEFAULT_FACE[key]])) as FacialFeatures;
}
export const faceKey=(value?:Partial<FacialFeatures>)=>{const f=normalizeFace(value);return `${f.nose}:${f.mouth}:${f.eyes}:${f.face}`;};
// Backward compatible with the existing text eye_shape column. Never requires
// changing a partner's database schema just to preserve the full 3D face.
export const encodeFace=(value?:Partial<FacialFeatures>)=>`face-v1:${faceKey(value)}`;
export function decodeFace(value?:string):FacialFeatures {
  if(!value?.startsWith('face-v1:'))return {...DEFAULT_FACE};
  const [,nose,mouth,eyes,face]=value.split(':');
  return normalizeFace({nose,mouth,eyes,face} as FacialFeatures);
}
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const bell=(x:number,c:number,r:number)=>Math.exp(-(((x-c)/r)**2));
const window=(distance:number,inner:number,outer:number)=>1-smooth(inner,outer,Math.abs(distance));

/** Continuous rest-space cage, shared with the Blender shape-key authoring
 * script. Point convention: metres, X across, -Y front, Z up. Local features
 * compose before the whole-head cage, so eyes/lashes/lids stay coordinated.
 */
export function deformFacePoint(x:number,y:number,z:number,value:FacialFeatures):[number,number,number] {
  if(z<1.31)return [x,y,z];
  let px=x,py=y,pz=z;
  const front=1-smooth(-.072,-.035,y);
  const nose=forms.nose[value.nose];
  if(value.nose!=='original') {
    const w=window(x, .016,.034)*window(z-1.431,.015,.038)*front;
    const tip=bell(z,1.428,.010);
    px+=x*(nose.width-1)*w;py-=(nose.projection*(1-tip*.55)+nose.tip*tip)*w;
  }
  const mouth=forms.mouth[value.mouth];
  if(value.mouth!=='original') {
    const w=window(x,.027,.047)*window(z-1.396,.009,.025)*front;
    px+=x*(mouth.width-1)*w;pz+=(z-1.396)*(mouth.height-1)*w;py-=mouth.projection*w;
  }
  const eye=forms.eyes[value.eyes];
  if(value.eyes!=='original') {
    const center=x<0 ? -.0415 : .0415;const dx=x-center;
    const w=window(dx,.027,.052)*Math.exp(-(((z-1.452)/.025)**4))*(1-smooth(-.035,.005,y))*smooth(.001,.018,Math.abs(x));
    px+=dx*(eye.width-1)*w;pz+=((z-1.452)*(eye.height-1)+Math.sign(x)*dx*eye.tilt)*w;
    // Keep depth stable: changing it balloons the surrounding cheek into an
    // eye bag. Globe, lid and lash share the same X/Z aperture deformation.
  }
  const shape=forms.face[value.face];
  if(value.face!=='oval') {
    const neck=smooth(1.325,1.370,z)*(1-smooth(.065,.115,Math.abs(x))*(1-smooth(1.355,1.385,z)));
    const width=shape.jaw*bell(z,1.366,.040)+shape.cheek*bell(z,1.432,.040)+shape.forehead*bell(z,1.515,.055)+shape.narrow;
    // Lower-jaw changes concentrate on the silhouette rather than spreading
    // the eyes/nose apart. The same field fits the cranium, ears and hairstyle.
    const lateral=.35+.65*smooth(.020,.065,Math.abs(x));
    px+=px*width*lateral*neck;
    const chinWidth=value.face==='round' ? 1-smooth(.005,.045,Math.abs(x)) : 1;
    pz+=((pz-1.462)*shape.length+shape.chin*bell(z,1.352,.037)*chinWidth)*neck;
    py+=(py+.015)*shape.narrow*.45*neck;
  }
  return [px,py,pz];
}
