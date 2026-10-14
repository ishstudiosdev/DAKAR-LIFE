"use client";
import { characterBody, bodyPath } from "@/lib/character-body";
import { characterFace } from "@/lib/character-face";
import { boubouHeadwrap } from "@/lib/boubou-body";
import { AFRO_CURLS, BRAID_OFFSETS, LOC_OFFSETS, HAIR_RIDGES } from "@/lib/character-hair";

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


// Offsets keep a clear gap across the center of the face (where the eyes,
// nose and mouth are drawn) so braids/dreads hang from the head's sides,
// not as vertical bars across the forehead/cheeks/mouth.
const braidOffsets = BRAID_OFFSETS;
const dreadOffsets = LOC_OFFSETS;

export function Avatar({
  appearance,
  size = 40,
  animation = "idle",
}: {
  appearance: AvatarAppearance;
  size?: number;
  animation?: "idle" | "walk" | "talk";
}) {
  const skinTone = appearance.skinTone || "#9b5e3c";
  const outfitColor = appearance.outfitColor || "#2d6a4f";
  const hairColor = appearance.hairColor || "#140c08";
  const hairStyle = appearance.hairStyle ?? "short";
  const facialHair = appearance.facialHair ?? "none";
  const eyeShape = appearance.eyeShape ?? "round";
  const accessory = appearance.accessory ?? "none";
  const outfit = appearance.outfit ?? "streetwear";
  const animClass = animation === "walk" ? "avatar-walk-tilt" : "avatar-idle-bounce";

  return (
    <svg
      viewBox="0 0 100 170"
      width={size}
      height={size * 1.7}
      className={animClass}
      style={{ overflow: "visible" }}
    >
      {hairStyle === "afro" && <g fill={hairColor} stroke="#241d1a" strokeWidth={1}>
        <ellipse cx={50} cy={30} rx={32} ry={30} />
        {AFRO_CURLS.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} />)}
        {AFRO_CURLS.map((c, i) => <path key={`shine-${i}`} d={`M${c.x - 3} ${c.y - 2} Q${c.x} ${c.y - 6} ${c.x + 3} ${c.y - 2}`} fill="none" stroke="#fff" opacity={0.16} />)}
      </g>}

      {characterBody({skin: skinTone, cloth: outfitColor, outfit}).map((shape, i) =>
        <path key={i} d={bodyPath(shape.commands)} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.width} opacity={shape.alpha} strokeLinejoin="round" strokeLinecap="round" />
      )}

      <ellipse cx={23} cy={40} rx={4} ry={7} fill={skinTone} stroke="#38251f" strokeWidth={1.2} />
      <ellipse cx={77} cy={40} rx={4} ry={7} fill={skinTone} stroke="#38251f" strokeWidth={1.2} />
      <path d="M22 31 Q22 11 50 12 Q78 11 78 31 L75 46 Q68 64 50 66 Q32 64 25 46 Z" fill={skinTone} stroke="#38251f" strokeWidth={1.5} />
      <path d="M26 43 Q32 60 50 62 Q68 60 74 43 Q71 65 50 66 Q29 65 26 43" fill="#38251f" opacity={0.12} />

      {(hairStyle === "short" || hairStyle === "braids" || hairStyle === "dreads") && <g>
        <path d="M22 33 Q17 6 43 8 Q66 0 78 20 L78 33 L70 22 Q58 25 50 18 Q37 25 27 22 Z" fill={hairColor} stroke="#241d1a" strokeWidth={1.2} />
        {HAIR_RIDGES.map((dx) => <path key={dx} d={`M${50 + dx} 12 Q${42 + dx} 16 ${46 + dx} 21`} fill="none" stroke="#fff" opacity={0.2} strokeWidth={1.2} strokeLinecap="round" />)}
      </g>}
      {hairStyle === "braids" &&
        braidOffsets.map((dx) => (
          <g key={dx}>
            <rect x={50 + dx - 2.5} y={23} width={5} height={45} rx={2.5} fill={hairColor} stroke="#241d1a" strokeWidth={0.8} />
            {Array.from({length: 8}, (_, i) => <path key={i} d={`M${48 + dx} ${27 + i * 5} l4 2 l-4 2`} stroke="#fff" opacity={0.22} strokeWidth={0.8} fill="none" />)}
          </g>
        ))}
      {hairStyle === "dreads" &&
        dreadOffsets.map((dx) => (
          <g key={dx}>
            <rect x={50 + dx - 4} y={23} width={8} height={44 + Math.abs(dx) / 5} rx={4} fill={hairColor} stroke="#241d1a" strokeWidth={1} />
            <path d={`M${49 + dx} 27 Q${46 + dx} 45 ${49 + dx} 63`} stroke="#fff" opacity={0.18} strokeWidth={1.5} fill="none" />
          </g>
        ))}

      {characterFace({hair: hairColor, eyeShape}).map((shape, i) =>
        <path key={`face-${i}`} d={bodyPath(shape.commands)} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.width} opacity={shape.alpha} strokeLinecap="round" strokeLinejoin="round" />
      )}

      {facialHair !== "none" && <g fill={hairColor} stroke="#241d1a" strokeWidth={0.8} strokeLinecap="round">
        {(facialHair === "moustache" || facialHair === "beard") && <path d="M38 52 Q44 47 50 52 Q56 47 62 52 Q57 58 50 55 Q43 58 38 52Z" />}
        {facialHair === "goatee" && <path d="M44 55 Q50 59 56 55 L54 65 Q50 70 46 65Z" />}
        {facialHair === "beard" && <path d="M28 46 Q31 62 50 69 Q69 62 72 46 Q70 67 50 75 Q30 67 28 46Z" fill={hairColor} opacity={0.92} />}
      </g>}

      {accessory === "glasses" && (
        <g stroke="#2a1810" strokeWidth={2} fill="none">
          <circle cx={39} cy={36} r={9} />
          <circle cx={61} cy={36} r={9} />
          <line x1={48} y1={36} x2={52} y2={36} />
        </g>
      )}
      {accessory === "earrings" && (
        <>
          <circle cx={23} cy={42} r={2.4} fill="#ffd34d" />
          <circle cx={77} cy={42} r={2.4} fill="#ffd34d" />
        </>
      )}
      {accessory === "chain" && (
        <path d="M40 79 Q50 94 60 79" stroke="#e4c889" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      )}
      {accessory === "cap" && (
        <path d="M18 24 Q50 -2 82 24 L82 16 Q50 -10 18 16 Z" fill="#2a1810" />
      )}
      {boubouHeadwrap(outfit).map((shape, i) => <path key={`wrap-${i}`} d={bodyPath(shape.commands)} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.width} opacity={shape.alpha} strokeLinejoin="round" />)}
    </svg>
  );
}
