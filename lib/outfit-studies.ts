/** Local garment intake: no entry is store-ready until fitting and animation pass. */
export type OutfitStudy={id:string;label:string;asset:string;category:'dress'|'jumpsuit'|'sport'|'modest'|'separates';status:'fitting'|'optimized';preview?:string};
export const OUTFIT_STUDIES:OutfitStudy[]=[
 {id:'wax',label:'Robe en wax à manches bouffantes',asset:'outfit-wax-optimized.glb',category:'dress',status:'fitting',preview:'/outfit-fitting/wax'},
 {id:'sunflower',label:'Robe soleil en wax',asset:'outfit-sunflower-optimized.glb',category:'dress',status:'fitting',preview:'/sunflower-fitting'},
 {id:'beige',label:'Robe beige ceinturée',asset:'outfit-beige-optimized.glb',category:'dress',status:'fitting',preview:'/beige-fitting'},
 {id:'jumpsuit',label:'Combinaison marron',asset:'outfit-jumpsuit-optimized.glb',category:'jumpsuit',status:'fitting',preview:'/jumpsuit-fitting'},
 {id:'burgundy',label:'Robe bordeaux',asset:'outfit-burgundy-optimized.glb',category:'dress',status:'fitting',preview:'/burgundy-fitting'},
 {id:'leopard',label:'Robe léopard',asset:'outfit-leopard-optimized.glb',category:'dress',status:'fitting',preview:'/leopard-fitting'},
 {id:'navy',label:'Débardeur et jogging',asset:'outfit-navy-optimized.glb',category:'sport',status:'fitting',preview:'/navy-outfit-fitting'},
 {id:'jilbab',label:'Jilbab olive',asset:'outfit-jilbab-optimized.glb',category:'modest',status:'fitting',preview:'/outfit-fitting/jilbab'},
 {id:'shopkeeper-a',label:'Ensemble fleuri vert',asset:'outfit-shopkeeper-a-optimized.glb',category:'dress',status:'fitting',preview:'/outfit-fitting/shopkeeper-a'},
 {id:'shopkeeper-b',label:'Ensemble pantalon et haut',asset:'outfit-shopkeeper-b-optimized.glb',category:'separates',status:'fitting',preview:'/outfit-fitting/shopkeeper-b'},
];

/** Planning data only. Nothing here enables a garment in the live cast or shop. */
export type OutfitAssignmentStudy={outfitId:OutfitStudy['id'];npcId:string;palette:readonly string[]};
export const OUTFIT_ASSIGNMENT_STUDIES:readonly OutfitAssignmentStudy[]=[
 {outfitId:'wax',npcId:'fatou',palette:['#ffffff','#c57642','#497873']},
 {outfitId:'sunflower',npcId:'grand-theatre',palette:['#ffffff','#caa25e','#60877b']},
 {outfitId:'beige',npcId:'book-cafe',palette:['#ffffff','#d7b4a2','#a8b8a0']},
 {outfitId:'jumpsuit',npcId:'design-studio',palette:['#ffffff','#b98d71','#929e86']},
 {outfitId:'burgundy',npcId:'rooftop-radio',palette:['#ffffff','#d4a1aa','#aa9cc6']},
 {outfitId:'leopard',npcId:'beach-club',palette:['#ffffff','#d5ad84','#b9b1a4']},
 {outfitId:'navy',npcId:'coast-fitness',palette:['#ffffff','#92b5b7','#b29ab2']},
 {outfitId:'jilbab',npcId:'city-hall',palette:['#ffffff','#b0a48b','#a2aea0']},
 {outfitId:'shopkeeper-a',npcId:'garden-club',palette:['#ffffff','#b1c6ad','#d1ae9c']},
 {outfitId:'shopkeeper-b',npcId:'fashion',palette:['#ffffff','#c3a99b','#aeb6be']},
];
