export type AvatarAppearance = {
  skinTone: string;
  outfitColor: string;
  outfit?: string;
  hairStyle?: "afro" | "braids" | "short" | "dreads" | "bald";
  hairColor?: string;
  facialHair?: "none" | "moustache" | "goatee" | "beard";
  eyeShape?: "round" | "almond";
  accessory?: "none" | "glasses" | "chain" | "cap" | "earrings";
};
