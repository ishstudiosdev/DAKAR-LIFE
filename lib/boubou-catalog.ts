/** Each colour is a separate, finite edition. IDs are also the render style. */
export const BOUBOU_DESIGNS = [
  { key: "teranga", gender: "male", name: "Teranga", pattern: "ivory", length: 137, detail: "Grand boubou à plastron géométrique et pantalon assorti.", colors: ["#c3a278", "#f3e8cf"], labels: ["Sable", "Ivoire"], threads: ["#fff0ca", "#b99045"] },
  { key: "plateau", gender: "male", name: "Nuit du Plateau", pattern: "navy", length: 134, detail: "Grand boubou à broderie double et pantalon assorti.", colors: ["#243854", "#405e51"], labels: ["Bleu nuit", "Vert forêt"], threads: ["#e3e9eb", "#e6c77f"] },
  { key: "yoff", gender: "male", name: "Yoff", pattern: "blue", length: 121, detail: "Boubou court à losanges brodés et pantalon assorti.", colors: ["#9cbfda", "#ac744e"], labels: ["Bleu ciel", "Cuivre"], threads: ["#314e73", "#ffe0aa"] },
  { key: "sagnse", gender: "female", name: "Sagnsé", pattern: "emerald", length: 150, detail: "Boubou ample à boucles brodées et pagne long.", colors: ["#277565", "#245b7e"], labels: ["Émeraude", "Bleu paon"], threads: ["#ecc574", "#e3c17f"] },
  { key: "ndar", gender: "female", name: "Ndar", pattern: "bordeaux", length: 149, moussor: true, detail: "Boubou floral, pagne long et moussor assorti.", colors: ["#82394a", "#a25835"], labels: ["Bordeaux", "Terracotta"], threads: ["#e6b86c", "#ffe1a3"] },
  { key: "dakar", gender: "female", name: "Dakar", pattern: "violet", length: 150, detail: "Boubou fluide à losanges brodés et pagne long.", colors: ["#61496f", "#b77889"], labels: ["Violet", "Rose ancien"], threads: ["#e4b3c8", "#fff0d7"] },
] as const;

export const BOUBOUS = BOUBOU_DESIGNS.flatMap(design => [0, 1, 2].map(index => {
  const white = index === 2;
  const colorName = white ? "Blanc prestige" : design.labels[index];
  const cloth = white ? "#fffaf0" : design.colors[index];
  return {
    id: `boubou-${design.key}-${white ? "white" : index === 0 ? "signature" : "jewel"}`,
    design: design.key, gender: design.gender, name: `${design.name} · ${colorName}`,
    colorName, cloth, thread: white ? "#ac8032" : design.threads[index], light: "#ffffff",
    description: design.detail, pattern: design.pattern, length: design.length,
    moussor: "moussor" in design && design.moussor,
    price: [15000, 25000, 40000][index], editionSize: [100, 50, 25][index],
  };
}));

const byId = new Map(BOUBOUS.map(item => [item.id, item]));
export const boubouDesign = (outfit?: string) => outfit ? byId.get(outfit) : undefined;
