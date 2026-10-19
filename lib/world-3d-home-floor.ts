export type HomeFloorVisual = {
  name: string;
  wallHeight: number;
  furniture: "bed" | "lounge" | "rooftop";
  upholstery: number;
};

/** Mansion floors share the saved 10×10 gameplay grid but have distinct 3D art. */
export function homeFloorVisual(mansion: boolean, floor: number): HomeFloorVisual {
  if (!mansion) return { name: "Chez toi", wallHeight: 2.5, furniture: "bed", upholstery: 0x987459 };
  if (floor === 1) return { name: "Suite privée", wallHeight: 2.5, furniture: "bed", upholstery: 0x806d91 };
  if (floor >= 2) return { name: "Rooftop des créateurs", wallHeight: 0.8, furniture: "rooftop", upholstery: 0xb99a62 };
  return { name: "Salon de réception", wallHeight: 2.5, furniture: "lounge", upholstery: 0x41857f };
}
