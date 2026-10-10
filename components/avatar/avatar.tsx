"use client";

export type AvatarAppearance = {
  skinTone: string;
  outfitColor: string;
  outfit?: "streetwear" | "boubou" | "business" | "sport";
  hairStyle?: "afro" | "braids" | "short" | "dreads" | "bald";
  hairColor?: string;
  eyeShape?: "round" | "almond";
  accessory?: "none" | "glasses" | "chain" | "cap" | "earrings";
};

const collarAccents: Record<string, string> = {
  streetwear: "#00000020",
  boubou: "#ffffff30",
  business: "#00000045",
  sport: "#ffffff20",
};

// Offsets keep a clear gap across the center of the face (where the eyes,
// nose and mouth are drawn) so braids/dreads hang from the head's sides,
// not as vertical bars across the forehead/cheeks/mouth.
const braidOffsets = [-27, -24, -21, 21, 24, 27];
const dreadOffsets = [-22, -13, 13, 22];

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
  const eyeShape = appearance.eyeShape ?? "round";
  const accessory = appearance.accessory ?? "none";
  const outfit = appearance.outfit ?? "streetwear";
  const collarAccent = collarAccents[outfit] ?? collarAccents.streetwear;
  const animClass = animation === "walk" ? "avatar-walk-tilt" : "avatar-idle-bounce";
  const eyeRx = eyeShape === "almond" ? 7 : 8;
  const eyeRy = eyeShape === "almond" ? 5 : 8;

  return (
    <svg
      viewBox="0 0 100 170"
      width={size}
      height={size * 1.7}
      className={animClass}
      style={{ overflow: "visible" }}
    >
      {hairStyle === "afro" && <circle cx={50} cy={32} r={34} fill={hairColor} />}

      <rect x={36} y={122} width={11} height={32} rx={5.5} fill={skinTone} />
      <rect x={53} y={122} width={11} height={32} rx={5.5} fill={skinTone} />
      <ellipse cx={41.5} cy={156} rx={8} ry={4} fill={skinTone} />
      <ellipse cx={58.5} cy={156} rx={8} ry={4} fill={skinTone} />

      <rect x={16} y={82} width={14} height={34} rx={7} fill={skinTone} transform="rotate(8 23 99)" />
      <rect x={70} y={82} width={14} height={34} rx={7} fill={skinTone} transform="rotate(-8 77 99)" />

      <rect x={31} y={76} width={38} height={48} rx={16} fill={outfitColor} />
      <rect x={40} y={76} width={20} height={8} rx={4} fill={collarAccent} />

      <ellipse cx={50} cy={38} rx={28} ry={24} fill={skinTone} />

      {hairStyle === "short" && (
        <path d="M22 30 Q50 2 78 30 L78 20 Q50 -6 22 20 Z" fill={hairColor} />
      )}
      {hairStyle === "braids" &&
        braidOffsets.map((dx) => (
          <rect key={dx} x={50 + dx - 2.5} y={30} width={5} height={38} rx={2.5} fill={hairColor} />
        ))}
      {hairStyle === "dreads" &&
        dreadOffsets.map((dx) => (
          <rect key={dx} x={50 + dx - 4} y={28} width={8} height={40} rx={4} fill={hairColor} />
        ))}

      <circle cx={30} cy={46} r={5} fill="#ff9a9a" opacity={0.45} />
      <circle cx={70} cy={46} r={5} fill="#ff9a9a" opacity={0.45} />

      <ellipse cx={39} cy={36} rx={eyeRx} ry={eyeRy} fill="#fff" />
      <ellipse cx={61} cy={36} rx={eyeRx} ry={eyeRy} fill="#fff" />
      <circle cx={39} cy={36} r={3.2} fill="#2a1810" />
      <circle cx={61} cy={36} r={3.2} fill="#2a1810" />

      <path d="M32 26 Q39 22 46 25" stroke={hairColor} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <path d="M54 25 Q61 22 68 26" stroke={hairColor} strokeWidth={2.4} fill="none" strokeLinecap="round" />

      <circle cx={50} cy={44} r={1.6} fill="#00000022" />

      <path d="M43 50 Q50 55 57 50" stroke="#2a1810" strokeWidth={2.2} fill="none" strokeLinecap="round" />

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
        <path d="M38 96 Q50 104 62 96" stroke="#ffd34d" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      )}
      {accessory === "cap" && (
        <path d="M18 24 Q50 -2 82 24 L82 16 Q50 -10 18 16 Z" fill="#2a1810" />
      )}
    </svg>
  );
}
