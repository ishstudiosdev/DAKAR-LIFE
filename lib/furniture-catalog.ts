import catalog from './furniture-catalog.json';

export type FurnitureCategory = 'seating' | 'table' | 'storage' | 'bed' | 'lighting' | 'plant' | 'rug' | 'decor' | 'textile' | 'pet' | 'toy' | 'kitchen' | 'mirror' | 'bathroom';
export type FurnitureDefinition = {
  id: string;
  name: string;
  collection: 'family' | 'everyday' | 'coastal bath' | 'heritage bath';
  category: FurnitureCategory;
  sourceFilename: string;
  dimensions: [number, number, number];
  defaultColor: string;
  description: string;
};

/** Original Dakar Life furniture briefs; source filenames identify private references only. */
export const FURNITURE_CATALOG = catalog as FurnitureDefinition[];
const furnitureById = new Map(FURNITURE_CATALOG.map((item) => [item.id, item]));
export function getFurnitureDefinition(id: string): FurnitureDefinition | undefined {
  return furnitureById.get(id.replace(/^furniture:/, ''));
}
