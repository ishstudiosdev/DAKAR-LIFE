/** Animation sources supplied by the player. IDs are stable across character variants. */
export const AVATAR_ANIMATIONS = {
  idle: "Standing Idle.fbx",
  walk: "Walking.fbx",
  run: "Running.fbx",
  victory: "Victory Idle.fbx",
  victoryAlt: "Victory Idle (1).fbx",
  standUp: "Stand Up.fbx",
  pickGround: "Picking Up object from the ground .fbx",
  pickStanding: "Picking Up Object while standinf.fbx",
  yawn: "Yawn.fbx",
  sit: "Sitting.fbx",
  sitTalk: "Sitting Talking.fbx",
  sitMale: "Male Sitting Pose.fbx",
  sitFemale: "Female Sitting Pose.fbx",
  sleep: "Sleeping Idle.fbx",
  drink: "Drinking.fbx",
  sitDrink: "Sitting Drinking.fbx",
  uprock: "Breakdance Uprock.fbx",
  hipHopAlt: "Hip Hop Dancing (1).fbx",
  samba: "Samba Dancing.fbx",
  hipHop: "Hip Hop Dancing.fbx",
  salsa: "Salsa Dancing.fbx",
  maraschino: "Dancing Maraschino Step.fbx",
  femaleDance: "Dancing FEMALE 1.fbx",
  cheer: "Cheering.fbx",
  clap: "Clapping.fbx",
  wave: "WAVE.fbx",
  dance: "Dancing.fbx",
  talk: "Talking.fbx",
  phoneFemale: "Talking On Phone Female.fbx",
  phoneMale: "Talking On A Cell Phone.fbx",
  phonePace: "Pacing And Talking On A Phone.fbx",
  argue: "Standing Arguing.fbx",
  thankfulFemale: "Thankful FEMALE.fbx",
  laugh: "Laughing.fbx",
  point: "Pointing.fbx",
  boxing: "Boxing.fbx",
  tablet: "Standing Using Touchscreen Tablet.fbx",
} as const;

export type AvatarAnimationId = keyof typeof AVATAR_ANIMATIONS;
export const AVATAR_EMOTES: readonly AvatarAnimationId[] = [
  "uprock", "hipHopAlt", "samba", "hipHop", "salsa", "maraschino", "femaleDance", "cheer", "clap", "wave",
];

export const AVATAR_ANIMATION_LABELS: Partial<Record<AvatarAnimationId, string>> = {
  victory: "Victory", uprock: "Uprock", hipHopAlt: "Hip hop II", samba: "Samba",
  hipHop: "Hip hop", salsa: "Salsa", maraschino: "Maraschino", femaleDance: "Dance (female)",
  cheer: "Cheer", clap: "Clap", wave: "Wave", dance: "Dance", talk: "Talk",
  phoneFemale: "Phone call", phoneMale: "Phone call", phonePace: "Pacing call", argue: "Argue",
  thankfulFemale: "Thankful", laugh: "Laugh", point: "Point", boxing: "Boxing",
  tablet: "Tablet", pickGround: "Pick up (ground)", pickStanding: "Pick up (standing)",
  drink: "Drink", sitDrink: "Sit and drink", sitTalk: "Sit and talk", yawn: "Yawn",
};

export function avatarAnimationUrl(id: AvatarAnimationId): string {
  return `/avatars/animations/${id}.json`;
}
