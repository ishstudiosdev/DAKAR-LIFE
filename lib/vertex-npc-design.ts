import type {NpcProfile} from './npc-catalog';
import type {VertexTestAppearance} from './vertex-test-appearance';

export type VertexNpcDesign={variant:'marieme'|'fatou';appearance:VertexTestAppearance;hair:'cornrows'|'bun'|'puffs'|'fullafro'|'shortafro'|'straight'|'wrap'|'hijab';top:string;bottom:string;trim:string;gym?:boolean;gymPalette?:'teal'|'indigo'|'purple';gymVariant?:'shirt'|'sleeveless';fabric?:'diamond'|'stripe'};
function seedFor(id:string){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
/** A repeatable local look for each woman. Male roles wait for a compatible base. */
export function vertexNpcDesign(profile:NpcProfile):VertexNpcDesign|null {
 if(profile.gender!=='female')return null;
 if(profile.id==='marieme')return {variant:'marieme',appearance:{height:1.65,tone:2,hair:'afro',values:{'Wide Head':.18,'Full Cheeks':.3,'Wide Mouth':.18,'Large Hips':.18}},hair:'bun',top:'#a56f84',bottom:'#343844',trim:'#d3bb89'};
 if(profile.id==='fatou')return {variant:'fatou',appearance:{height:1.57,tone:1,hair:'none',values:{'Full Cheeks':.52,'Large Torso':.42,'Large Hips':.46,'Wide Mouth':.3,'Big Nostrils':.24}},hair:'wrap',top:'#ffffff',bottom:'#ffffff',trim:'#ffffff'};
 // The theatre host wears a dress with her braids; headwear and clothing are
 // independent choices. The dress asset contains the fitted cornrow mesh.
 const seed=seedFor(profile.id),hair=['wave','coast-fitness','resident-22'].includes(profile.id)?'shortafro': ['fashion','book-cafe','resident-0'].includes(profile.id)?'straight':profile.hair,variant=profile.id==='grand-theatre'||(hair==='wrap'&&profile.wardrobe!=='service')?'fatou':'marieme';
 const facial=profile.appearance.facialFeatures;
 const values:Record<string,number>={};
 const faces:Record<string,string>={square:'Square Jaw',heart:'Narrow Chin',long:'Tall Head',round:'Full Cheeks'};
 const noses:Record<string,string>={narrow:'Small Nose',wide:'Big Nostrils',rounded:'Button Nose',defined:'Bridge Out'};
 const mouths:Record<string,string>={thin:'Narrow Mouth',full:'Full Bottom Lip',wide:'Wide Mouth',narrow:'Narrow Mouth'};
 const eyes:Record<string,string>={small:'Small Eyes',large:'Big Eyes',almond:'Angular Eyes',round:'Big Eyes'};
 for(const [source,mapping] of [[facial?.face,faces],[facial?.nose,noses],[facial?.mouth,mouths],[facial?.eyes,eyes]] as const)if(source&&mapping[source])values[mapping[source]]=.22+(seed%3)*.12;
 if(seed&1)values['Large Hips']=.12+((seed>>>3)%3)*.12;
 if(seed&2)values['Large Torso']=.12+((seed>>>6)%3)*.12;
 const colors=profile.id==='la-pointe'?{cloth:'#326b78',trousers:'#38332e',trim:'#caa66b'}:profile.colors;
 const gymPalette=profile.id==='beach-sport'?'indigo':(['teal','indigo','purple'] as const)[seed%3];
 // Give the tailor and the radio host visibly different cloth finishes while
 // retaining their own colours and hairstyles. These are fitted-top studies,
 // not substitutes for the bespoke garments still needed by the cast.
 const fabric=profile.id==='fashion'?'diamond':profile.id==='rooftop-radio'?'stripe':undefined;
 return {variant,appearance:{height:1.52+((seed>>>9)%20)/100,tone:(seed>>>14)%5,hair:profile.hair==='cornrows'?'cornrows':profile.hair==='wrap'?'none':'afro',values},hair,top:colors.cloth,bottom:colors.trousers,trim:colors.trim,gym:profile.wardrobe==='sport'&&variant==='marieme',gymPalette,gymVariant:profile.id==='beach-sport'?'sleeveless':'shirt',fabric};
}


