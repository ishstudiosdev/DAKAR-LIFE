/** Stable plot IDs: never derive ownership from current sort order or online presence. */
export const HOME_ADDRESSES = [
  {
    "id": "residential-se-south-2",
    "address": "01 Teranga Gardens"
  },
  {
    "id": "residential-se-south-4",
    "address": "02 Teranga Gardens"
  },
  {
    "id": "residential-se-south-6",
    "address": "03 Teranga Gardens"
  },
  {
    "id": "residential-se-north-1",
    "address": "04 Teranga Gardens"
  },
  {
    "id": "residential-se-north-3",
    "address": "05 Teranga Gardens"
  },
  {
    "id": "residential-se-north-5",
    "address": "06 Teranga Gardens"
  },
  {
    "id": "residential-se-north-6",
    "address": "07 Teranga Gardens"
  },
  {
    "id": "residential-se-south-1",
    "address": "08 Teranga Gardens"
  },
  {
    "id": "residential-se-pompidou-1",
    "address": "09 Teranga Gardens"
  },
  {
    "id": "residential-se-pompidou-3",
    "address": "10 Teranga Gardens"
  },
  {
    "id": "residential-se-pompidou-5",
    "address": "11 Teranga Gardens"
  },
  {
    "id": "residential-se-pompidou-6",
    "address": "12 Teranga Gardens"
  },
  {
    "id": "garden-villa-cafe",
    "address": "13 Teranga Gardens"
  },
  {
    "id": "garden-villa-street-kitchen",
    "address": "14 Teranga Gardens"
  },
  {
    "id": "garden-villa-sandaga-market",
    "address": "15 Teranga Gardens"
  },
  {
    "id": "garden-villa-boat-workshop",
    "address": "16 Teranga Gardens"
  },
  {
    "id": "garden-villa-grand-theatre",
    "address": "17 Teranga Gardens"
  },
  {
    "id": "garden-villa-dance-school",
    "address": "18 Teranga Gardens"
  },
  {
    "id": "residential-se-felix-faure-1",
    "address": "19 Teranga Gardens"
  },
  {
    "id": "residential-se-felix-faure-2",
    "address": "20 Teranga Gardens"
  },
  {
    "id": "residential-se-felix-faure-4",
    "address": "21 Teranga Gardens"
  },
  {
    "id": "residential-se-felix-faure-6",
    "address": "22 Teranga Gardens"
  }
] as const;
export type Residence = {houseId:string;address:string;worldId:string};
export type HousingStatus = {home:Residence;occupied:string[];scope:'local'|'online'};

// Ownership records retain their original plot IDs across map revisions.
const mergedReplacementPlots: Record<string,string> = {
  'residential-se-pompidou-5': 'parcelles-house-1',
  'residential-se-pompidou-6': 'parcelles-house-2',
  'garden-villa-grand-theatre': 'yoff-house-1',
  'garden-villa-dance-school': 'yoff-house-2',
  'residential-se-felix-faure-4': 'grand-dakar-house-1',
  'residential-se-felix-faure-6': 'grand-dakar-house-2',
};
export function mergedHomePlot(houseId:string):string {
  return mergedReplacementPlots[houseId] ?? houseId;
}
