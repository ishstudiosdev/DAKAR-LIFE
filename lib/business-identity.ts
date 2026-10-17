/** Readable without a shop name: each destination advertises its actual activity. */
export const BUSINESS_IDENTITIES = {
  cafe:'coffee', wave:'transfer', salon:'scissors', arcade:'gamepad',
  'skate-park':'skate', 'garden-club':'garden', 'book-cafe':'book',
  'sandaga-market':'produce', fashion:'fashion', 'record-shop':'record',
  'street-kitchen':'pot', 'delivery-hub':'parcel', 'craft-house':'pottery',
  'rooftop-radio':'radio', 'juice-bar':'juice', 'tour-diallo':'briefcase',
  car:'car', 'tech-campus':'computer', 'design-studio':'pencil', 'business-cafe':'coffee',
  'city-hall':'flag', 'la-pointe':'plate', furniture:'sofa', 'surf-club':'surf',
  'beach-club':'speakers', 'ocean-photo':'camera', 'fish-market':'fish',
  'arene-yoff':'wrestling', 'boat-workshop':'boat', 'coast-fitness':'weights',
  'fishing-coop':'basket', 'grand-theatre':'theatre', dibiterie:'grill',
  'recording-studio':'microphone', 'dance-school':'drum', cinema:'film', 'art-gallery':'palette',
} as const;
export type BusinessSymbol = typeof BUSINESS_IDENTITIES[keyof typeof BUSINESS_IDENTITIES];
export const businessIdentity = (id:string):BusinessSymbol|undefined =>
  BUSINESS_IDENTITIES[id as keyof typeof BUSINESS_IDENTITIES];
