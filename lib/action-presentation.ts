export type ActionPose = 'cook'|'type'|'craft'|'repair'|'perform'|'dance'|'train'|'surf'|'fish'|'paint'|'photo'|'garden'|'read'|'skate'|'shop'|'style'|'relax'|'phone';
export type ActionSound = 'eat'|'drink'|'water'|'sleep'|'relax'|'phone'|'kitchen'|'keyboard'|'tools'|'music'|'steps'|'surf'|'fishing'|'brush'|'camera'|'garden'|'pages'|'till'|'scissors';
export type ActionPresentation = {pose:ActionPose|'eat'|'dine'|'wash'|'sleep'|'sit';sound:ActionSound};
const profile=(pose:ActionPresentation['pose'],sound:ActionSound):ActionPresentation=>({pose,sound});
export const CITY_PRESENTATIONS:Record<string,ActionPresentation>={
  cafe:profile('cook','kitchen'),wave:profile('type','keyboard'),salon:profile('shop','scissors'),arcade:profile('type','keyboard'),
  'skate-park':profile('skate','steps'),'garden-club':profile('garden','garden'),'book-cafe':profile('read','pages'),
  'sandaga-market':profile('shop','till'),fashion:profile('craft','tools'),'record-shop':profile('perform','music'),
  'street-kitchen':profile('cook','kitchen'),'delivery-hub':profile('craft','tools'),'craft-house':profile('craft','tools'),
  'rooftop-radio':profile('perform','music'),'juice-bar':profile('cook','kitchen'),'tour-diallo':profile('type','keyboard'),
  car:profile('repair','tools'),'tech-campus':profile('type','keyboard'),'design-studio':profile('paint','brush'),
  'business-cafe':profile('cook','kitchen'),'city-hall':profile('shop','pages'),'la-pointe':profile('cook','kitchen'),
  furniture:profile('craft','tools'),'surf-club':profile('surf','surf'),'beach-club':profile('dance','music'),
  'ocean-photo':profile('photo','camera'),'fish-market':profile('fish','fishing'),'arene-yoff':profile('train','steps'),
  'boat-workshop':profile('paint','brush'),'coast-fitness':profile('train','steps'),'fishing-coop':profile('fish','fishing'),
  'grand-theatre':profile('perform','music'),dibiterie:profile('cook','kitchen'),'recording-studio':profile('perform','music'),
  'dance-school':profile('dance','music'),cinema:profile('shop','pages'),'art-gallery':profile('paint','brush'),
  'beach-ngor':profile('surf','surf'),'beach-yoff':profile('fish','fishing'),'beach-sport':profile('train','steps'),
};
export function actionPresentation(effect:string,placeId?:string,furniture?:string,social=false):ActionPresentation {
  if(effect==='city')return CITY_PRESENTATIONS[placeId??'']??profile('type','keyboard');
  if(effect==='work')return CITY_PRESENTATIONS[placeId??'']??profile('type','keyboard');
  if(effect==='eat')return profile(furniture?.startsWith('cafe-table')?'dine':'eat','eat');
  if(effect==='drink')return profile('eat','drink');
  if(effect==='wash')return profile('wash','water');
  if(effect==='sleep')return profile('sleep','sleep');
  if(effect==='style')return profile('style','scissors');
  if(social)return profile('phone','phone');
  if(furniture==='iso-sofa')return profile('sit','relax');
  return profile('relax','relax');
}
