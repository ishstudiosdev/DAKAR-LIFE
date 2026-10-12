import { NEIGHBORHOODS, resolveNeighborhood } from "./isometric-world";

type Saved = { neighborhood?: string; location?: string; outfit?: string; outfitColor?: string; startingOutfit?: { outfit: string; outfitColor: string } };
/** Migration uses the creation record, never a subsequently visited district. */
export function playerKeepsakes(saved: Saved, character: Saved) {
  const valid = (id?: string) => NEIGHBORHOODS.some((n) => n.id === id);
  return {
    neighborhood: valid(saved.neighborhood) ? saved.neighborhood! : resolveNeighborhood(character.neighborhood, character.location),
    startingOutfit: saved.startingOutfit ?? {
      outfit: character.outfit || saved.outfit || "streetwear",
      outfitColor: character.outfitColor || saved.outfitColor || "#2d6a4f",
    },
  };
}
