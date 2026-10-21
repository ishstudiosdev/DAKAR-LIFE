import * as THREE from "three";
import { StudyKit, STUDY_PALETTE as P, type V3 } from "./city-study-kit";
import type { StudyBuilding, StudyObstacle } from "./city-study-layout";

/**
 * Bespoke furniture for the city study. Coordinates and collision rectangles are
 * local to the building; +Z faces its entrance. A 2.1 m central aisle is kept clear.
 */
export function createStudyInteriors(kit: StudyKit, parent: THREE.Group, b: StudyBuilding): StudyObstacle[] {
  const root = new THREE.Group();
  root.name = `${b.id}-furnishings`;
  root.position.y = .2;
  parent.add(root);
  const obstacles: StudyObstacle[] = [];
  const B = (g: THREE.Object3D, p: V3, s: V3, c: string, r = .045) => kit.box(g, p, s, c, r);
  const C = (g: THREE.Object3D, p: V3, top: number, bottom: number, h: number, c: string, n = 16) => kit.cylinder(g, p, top, bottom, h, c, n);
  const E = (g: THREE.Object3D, p: V3, s: V3, c: string) => kit.ellipsoid(g, p, s, c);
  const make = (name: string, x: number, z: number, w = 0, d = 0, yaw = 0) => {
    const group = new THREE.Group();
    group.name = name; group.position.set(x, 0, z); group.rotation.y = yaw; root.add(group);
    if (w && d) {
      const cw = Math.abs(Math.cos(yaw)) * w + Math.abs(Math.sin(yaw)) * d;
      const cd = Math.abs(Math.sin(yaw)) * w + Math.abs(Math.cos(yaw)) * d;
      obstacles.push({ x: x - cw / 2, z: z - cd / 2, w: cw, d: cd });
    }
    return group;
  };
  const label = (g: THREE.Object3D, text: string, p: V3, w: number, h: number, bg = P.teal, sub?: string) =>
    kit.label(g, text, p, w, h, { bg, fg: P.cream, border: P.sand, sub });
  const cup = (g: THREE.Object3D, x: number, y: number, z: number, color = P.cream) => {
    C(g, [x, y + .012, z], .12, .12, .024, P.cream);
    C(g, [x, y + .085, z], .075, .055, .14, color);
    C(g, [x, y + .158, z], .061, .061, .008, "#4c3526");
    kit.tube(g, [[x + .06, y + .13, z], [x + .125, y + .13, z], [x + .13, y + .065, z], [x + .065, y + .055, z]], .014, color, 8);
  };
  const plant = (x: number, z: number, h = 1.25, color = P.coral) => {
    const g = make("ceramic-planter", x, z, .55, .55);
    C(g, [0, .23, 0], .27, .19, .46, color);
    C(g, [0, .452, 0], .225, .225, .016, P.soil);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7, rise = h * (.45 + (i % 3) * .11);
      kit.tube(g, [[0, .44, 0], [Math.sin(a) * .14, rise, Math.cos(a) * .14], [Math.sin(a) * .32, rise + .12, Math.cos(a) * .32]], .012, P.leaf, 6);
      const leaf = E(g, [Math.sin(a) * .27, rise + .12, Math.cos(a) * .27], [.12, .3, .08], i % 2 ? P.leaf : P.leafLight);
      leaf.rotation.set(Math.cos(a) * .7, a, -Math.sin(a) * .7);
    }
    return g;
  };
  const chair = (g: THREE.Object3D, x: number, z: number, yaw = 0, color = P.teal) => {
    const seat = new THREE.Group(); seat.position.set(x, 0, z); seat.rotation.y = yaw; g.add(seat);
    for (const xx of [-.23, .23]) for (const zz of [-.22, .22]) B(seat, [xx, .25, zz], [.055, .5, .055], P.wood, .018);
    B(seat, [0, .49, 0], [.61, .12, .6], color, .07);
    B(seat, [0, .83, -.25], [.61, .57, .11], color, .075);
    for (const xx of [-.21, .21]) B(seat, [xx, .67, -.25], [.055, .47, .07], P.wood, .02);
    return seat;
  };
  const table = (x: number, z: number, color = P.teal, wide = false) => {
    const g = make("bistro-table-and-chairs", x, z, wide ? 2.5 : 2.2, 2.45);
    C(g, [0, .75, 0], wide ? .76 : .61, wide ? .76 : .61, .1, P.wood, 24);
    C(g, [0, .38, 0], .085, .13, .7, P.metal);
    C(g, [0, .055, 0], .36, .4, .11, P.metal);
    chair(g, 0, -.88, 0, color); chair(g, 0, .88, Math.PI, color);
    if (wide) chair(g, -.98, 0, Math.PI / 2, color);
    cup(g, -.23, .81, .14); cup(g, .23, .81, -.14);
    C(g, [0, .88, 0], .065, .08, .16, P.coral);
    E(g, [0, 1.02, 0], [.13, .13, .13], P.leaf);
    return g;
  };
  const bench = (x: number, z: number, yaw = 0, color = P.teal, width = 2.4) => {
    const g = make("upholstered-bench", x, z, width, 1.02, yaw);
    for (const xx of [-width * .38, width * .38]) for (const zz of [-.32, .32]) B(g, [xx, .13, zz], [.12, .26, .12], P.wood);
    B(g, [0, .37, 0], [width, .3, .94], color, .1);
    B(g, [0, .79, -.37], [width, .66, .19], color, .11);
    for (const xx of [-width * .23, width * .23]) B(g, [xx, .55, .02], [width * .44, .12, .77], color, .09);
    B(g, [-width * .28, .76, -.18], [.42, .4, .14], P.cream, .09).rotation.z = -.15;
    B(g, [width * .28, .76, -.18], [.42, .4, .14], P.coral, .09).rotation.z = .15;
    return g;
  };
  const cabinet = (g: THREE.Object3D, x: number, z: number, width: number, color = P.teal, depth = .65) => {
    B(g, [x, .45, z], [width, .9, depth], color, .055);
    B(g, [x, .93, z], [width + .06, .1, depth + .06], P.cream, .035);
    const n = Math.max(1, Math.round(width / .6));
    for (let i = 0; i < n; i++) {
      const xx = x + (i - (n - 1) / 2) * width / n;
      B(g, [xx, .47, z + depth / 2 + .015], [width / n - .045, .73, .025], color, .025);
      B(g, [xx, .72, z + depth / 2 + .045], [.18, .025, .028], P.metal, .01);
    }
    B(g, [x, .06, z + depth / 2 + .01], [width, .1, .04], P.darkWood, .01);
  };
  const wallArt = (x: number, z: number, text: string, color = P.teal, sub?: string) => {
    const g = make("framed-print", x, z);
    B(g, [0, 1.98, 0], [1.6, 1.25, .07], P.wood, .02);
    label(g, text, [0, 1.98, .043], 1.46, 1.11, color, sub);
  };
  const shelf = (x: number, z: number, width: number, books = true) => {
    const g = make("display-shelving", x, z, width, .55);
    for (const xx of [-width / 2, width / 2]) B(g, [xx, 1.1, 0], [.08, 2.2, .5], P.wood);
    for (const y of [.18, .75, 1.32, 1.89]) B(g, [0, y, 0], [width, .065, .55], P.wood, .015);
    if (books) for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++)
      B(g, [-width * .42 + i * width * .1, .43 + row * .57, 0], [.1, .39 + (i % 3) * .035, .25], [P.teal, P.coral, P.sand, "#8985a0"][i % 4], .008);
    return g;
  };
  const back = -b.d / 2 + .65, left = -b.w / 2 + .9, right = b.w / 2 - .9;

  if (b.type === "cafe") {
    const g = make("coffee-service-counter", 3.3, -3.7, 3.8, 1.35);
    cabinet(g, 0, 0, 3.8, b.trim, 1.25);
    for (let i = 0; i < 11; i++) B(g, [-1.7 + i * .34, .49, .65], [.028, .67, .026], P.sand, .007);
    B(g, [-.65, 1.27, -.08], [1.25, .55, .52], "#c5cec8", .075);
    B(g, [-.65, 1.36, .2], [1.08, .25, .06], P.metal);
    for (const x of [-.95, -.55]) {
      C(g, [x, 1.15, .28], .035, .035, .13, P.metal);
      cup(g, x, .99, .32);
    }
    for (let i = 0; i < 4; i++) C(g, [-1.08 + i * .23, 1.61, -.08], .065, .055, .12, P.cream);
    B(g, [.95, 1.02, 0], [1.22, .065, .84], P.wood);
    for (const xx of [.4, 1.5]) for (const zz of [-.34, .34]) B(g, [xx, 1.28, zz], [.035, .5, .035], P.wood, .01);
    B(g, [.95, 1.53, 0], [1.22, .065, .84], P.cream);
    for (let i = 0; i < 6; i++) {
      const x = .62 + (i % 3) * .31, z = i < 3 ? -.2 : .18;
      E(g, [x, 1.11, z], [.13, .07, .1], "#c78b49");
      B(g, [x, 1.175, z], [.15, .012, .03], "#edd5a5", .005);
    }
    label(g, "FATAYA · 500", [.95, 1.24, .37], .84, .2, P.coral);
    table(-3.25, -.5); table(-3.25, 3.3, P.coral);
    bench(3.4, 2.4, -Math.PI / 2, b.trim, 2.9);
    wallArt(-3.2, back, "CAFÉ TOUBA", P.coral, "Bon café · belles conversations");
    plant(left, back + .35, 1.5); plant(right, 4.9);
  }

  if (b.type === "home") {
    const compact = b.d < 10, livingX = -b.w / 2 + 1.7;
    bench(livingX, compact ? -.15 : .8, Math.PI / 2, b.trim, compact ? 2.5 : 3.3);
    const coffeeX = livingX + 1.55, coffeeZ = compact ? -.15 : .8;
    const rug = make("woven-living-rug", livingX + .8, coffeeZ);
    B(rug, [0, .015, 0], [3.5, .025, compact ? 3.1 : 4.1], "#c99873", .02);
    for (const x of [-1.58, 1.58]) B(rug, [x, .032, 0], [.065, .007, compact ? 2.8 : 3.8], P.cream, 0);
    const coffee = make("oval-coffee-table", coffeeX, coffeeZ, .9, 1.5);
    E(coffee, [0, .43, 0], [.46, .055, .72], P.wood);
    for (const z of [-.48, .48]) B(coffee, [0, .22, z], [.1, .42, .1], P.darkWood);
    B(coffee, [0, .5, -.12], [.34, .035, .42], P.cream, .008);
    cup(coffee, 0, .5, .32);
    const kitchen = make("home-kitchen", 3.35, back + .35, 3.55, .9);
    cabinet(kitchen, -.33, 0, 2.8, "#8caa91", .75);
    B(kitchen, [1.35, 1.02, 0], [.7, 2.04, .78], P.cream, .08);
    B(kitchen, [1.35, 1.3, .4], [.64, 1.35, .035], "#e4e0ce");
    B(kitchen, [1.08, 1.31, .44], [.025, .4, .04], P.metal, .01);
    B(kitchen, [-.65, 1, 0], [.62, .04, .48], P.metal);
    for (const x of [-.82, -.47]) for (const z of [-.14, .14]) C(kitchen, [x, 1.027, z], .11, .11, .012, "#182e30");
    C(kitchen, [-.8, 1.12, -.14], .13, .11, .18, P.coral);
    B(kitchen, [.43, .997, 0], [.55, .025, .43], "#849b98", .08);
    kit.tube(kitchen, [[.43, 1.01, -.24], [.43, 1.29, -.24], [.43, 1.32, -.08], [.43, 1.2, -.04]], .025, P.metal, 10);
    table(3.1, compact ? 1.8 : 3, P.coral);
    shelf(livingX, back + .1, 2.4);
    wallArt(2.9, back + .04, "TERANGA", P.teal, "Bienvenue chez nous");
    plant(left, b.d / 2 - 1, compact ? 1.2 : 1.6);
    if (!compact) plant(right, .6, 1.5);
  }

  if (b.type === "fashion") {
    const rack = (x: number, z: number, color: string) => {
      const g = make("tailoring-clothes-rail", x, z, 2.5, .8);
      for (const xx of [-1.16, 1.16]) {
        B(g, [xx, .9, 0], [.055, 1.8, .055], P.metal, .015);
        B(g, [xx, .035, 0], [.45, .07, .65], P.metal, .02);
      }
      B(g, [0, 1.8, 0], [2.4, .055, .055], P.metal, .015);
      for (let i = 0; i < 6; i++) {
        const xx = -.92 + i * .37, c = [color, P.coral, "#d6b465", "#879cb5"][i % 4];
        kit.tube(g, [[xx, 1.79, 0], [xx - .15, 1.61, 0], [xx + .15, 1.61, 0], [xx, 1.79, 0]], .012, P.wood, 6);
        B(g, [xx, 1.18, 0], [.31, .84, .13], c, .025);
        B(g, [xx, 1.51, 0], [.4, .18, .14], c, .025);
        for (const y of [.92, 1.1, 1.28]) B(g, [xx, y, .072], [.25, .03, .01], P.cream, .005);
      }
    };
    rack(-3.3, back + .6, b.trim); rack(-3.3, .5, P.coral);
    const g = make("sewing-worktable", 3, -2.8, 2.9, 1.4);
    B(g, [0, .8, 0], [2.8, .12, 1.2], P.wood);
    for (const x of [-1.15, 1.15]) for (const z of [-.4, .4]) B(g, [x, .4, z], [.08, .8, .08], P.metal);
    B(g, [-.45, .88, 0], [.94, .025, .75], b.trim, .008);
    B(g, [-.45, .96, 0], [.7, .12, .4], P.cream);
    B(g, [-.67, 1.19, -.05], [.18, .44, .32], P.cream);
    B(g, [-.4, 1.39, -.05], [.62, .15, .32], P.cream);
    B(g, [-.14, 1.14, -.05], [.03, .32, .03], P.metal, .005);
    for (let i = 0; i < 4; i++) B(g, [.66, .9 + i * .09, 0], [.6, .075, .75], [P.coral, P.cream, "#d6b465", b.trim][i], .025);
    chair(g, 0, 1.02, Math.PI, b.trim);
    obstacles.push({ x: 2.6, z: -2.1, w: .8, d: .8 });
    const mannequin = make("wax-dress-mannequin", 3.15, 2.3, 1.05, 1.05);
    C(mannequin, [0, .045, 0], .37, .4, .09, P.wood);
    C(mannequin, [0, .6, 0], .025, .025, 1.1, P.metal);
    E(mannequin, [0, 1.4, 0], [.27, .4, .19], P.cream);
    C(mannequin, [0, .93, 0], .21, .48, .67, b.trim);
    B(mannequin, [0, 1.42, .08], [.39, .38, .28], b.trim, .07);
    for (const y of [.72, .92, 1.12]) C(mannequin, [0, y, 0], .47 - (y - .72) * .4, .47 - (y - .72) * .4, .035, "#d6b465");
    wallArt(2.9, back, "NDEYE", b.trim, "Créations · wax · sur mesure");
    plant(left, 3.8);
  }

  if (b.type === "market") {
    const colors = ["#c97542", "#e2bc57", "#8aa25a", "#a44c39"];
    for (const side of [-1, 1]) for (let row = 0; row < 2; row++) {
      const g = make("market-produce-island", side * 4.5, -3.3 + row * 5, 4, 2.25);
      B(g, [0, .7, 0], [3.85, .16, 2.1], P.wood);
      for (const x of [-1.6, 1.6]) for (const z of [-.8, .8]) B(g, [x, .34, z], [.13, .68, .13], P.darkWood);
      for (let bin = 0; bin < 3; bin++) {
        const xx = (bin - 1) * 1.18, color = colors[(bin + row) % 4];
        B(g, [xx, .84, 0], [1.08, .2, 1.8], "#bb8f5a");
        for (const edge of [-1, 1]) B(g, [xx + edge * .5, 1, 0], [.045, .24, 1.8], P.wood, .012);
        for (const edge of [-1, 1]) B(g, [xx, 1, edge * .86], [1.05, .24, .045], P.wood, .012);
        for (let i = 0; i < 12; i++) E(g, [xx - .32 + (i % 3) * .31, 1.02 + (i % 2) * .025, -.57 + Math.floor(i / 3) * .37], [.13, .13, .16], color);
      }
      label(g, row ? "FRAIS DU JOUR" : "MARCHÉ SANDAGA", [0, .61, 1.07], 2.7, .24, b.trim);
    }
    for (const x of [-5.5, 5.5]) {
      const g = make("spice-jars", x, back + .25, 2.4, .7);
      cabinet(g, 0, 0, 2.4, P.wood);
      for (let i = 0; i < 6; i++) {
        const xx = -.9 + (i % 3) * .9, zz = i < 3 ? -.16 : .17;
        C(g, [xx, 1.17, zz], .13, .15, .38, ["#bb6743", "#ba9b56", "#897645"][i % 3]);
        C(g, [xx, 1.38, zz], .14, .14, .05, P.cream);
      }
    }
    wallArt(-2.8, back, "BISSAP", P.coral, "Gingembre · bouye · tamarin");
    wallArt(2.8, back, "TERANGA", b.trim, "Le goût du quartier");
  }

  if (b.type === "records") {
    const palette = [P.coral, P.teal, "#b4a0aa", "#c9a254", "#668a9f"];
    for (const z of [-2.7, 1.1]) {
      const g = make("vinyl-browsing-bins", -3.1, z, 2.25, 1.35);
      B(g, [0, .45, 0], [2.2, .9, 1.2], P.wood);
      for (let bin = 0; bin < 3; bin++) {
        const x = (bin - 1) * .7;
        B(g, [x, .99, 0], [.65, .24, 1.2], P.darkWood);
        for (let record = 0; record < 7; record++) {
          B(g, [x, 1.13 + record * .018, -.42 + record * .13], [.56, .53, .04], palette[(record + bin) % palette.length], .01).rotation.x = -.13;
        }
        C(g, [x, 1.23, .44], .16, .16, .012, "#27383c").rotation.x = Math.PI / 2;
        C(g, [x, 1.23, .45], .05, .05, .014, P.cream).rotation.x = Math.PI / 2;
      }
      label(g, "DAKAR • VINYLES", [0, .65, .615], 1.8, .3, P.coral);
    }
    const deck = make("listening-and-dj-counter", 2.9, -2.8, 2.75, 1.1);
    cabinet(deck, 0, 0, 2.7, b.trim, .95);
    for (const x of [-.79, .79]) {
      B(deck, [x, 1.04, 0], [.85, .1, .72], P.metal);
      C(deck, [x, 1.105, 0], .3, .3, .02, "#1e2d31", 24);
      C(deck, [x, 1.12, 0], .08, .08, .012, "#c59861");
      kit.tube(deck, [[x + .32, 1.14, -.24], [x + .28, 1.15, .05], [x + .07, 1.15, .19]], .013, P.cream, 6);
    }
    B(deck, [0, 1.05, 0], [.42, .14, .72], "#2e4548");
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) C(deck, [-.12 + i * .12, 1.14, -.24 + j * .15], .026, .026, .04, P.cream, 8);
    bench(2.9, 2, -Math.PI / 2, b.trim, 2.2);
    wallArt(-2.8, back, "MBALAX", P.coral, "Dakar · sélection du jour");
    wallArt(2.8, back, "VINYLE 221", P.teal, "Écouter ensemble");
    plant(left, 4.1);
  }

  if (b.type === "garage") {
    const work = make("mechanic-workbench", -4.8, back + .5, 4, 1.1);
    cabinet(work, 0, 0, 4, b.trim, 1);
    B(work, [0, 1.81, -.43], [3.9, 1.45, .08], "#947e60");
    for (let i = 0; i < 8; i++) {
      const x = -1.45 + i * .42;
      B(work, [x, 1.83, -.365], [.045, .45 + (i % 3) * .08, .035], "#c2ccc3", .012);
      E(work, [x, 2.07 + (i % 3) * .04, -.36], [.08, .085, .025], "#c2ccc3");
    }
    B(work, [-1.2, 1.12, 0], [.75, .27, .42], P.coral);
    B(work, [-1.2, 1.28, 0], [.44, .025, .07], P.metal);
    for (const x of [2.7, 5.5]) {
      const rack = make("wheel-storage", x, back + .6, 1.8, 1.1);
      B(rack, [0, 1.1, -.45], [1.65, 2.2, .08], b.trim);
      for (const y of [.4, 1.25]) for (const xx of [-.42, .42]) {
        C(rack, [xx, y, 0], .34, .34, .3, "#283638", 24).rotation.x = Math.PI / 2;
        C(rack, [xx, y, .16], .2, .2, .025, "#8eaaa6").rotation.x = Math.PI / 2;
        C(rack, [xx, y, .18], .065, .065, .03, P.metal).rotation.x = Math.PI / 2;
      }
    }
    const trolley = make("rolling-tool-cabinet", -5.8, .3, 1.5, .8);
    cabinet(trolley, 0, 0, 1.45, "#a85545", .75);
    for (const y of [.25, .42, .59, .76]) {
      B(trolley, [0, y, .395], [1.3, .14, .03], P.coral);
      B(trolley, [0, y + .02, .42], [.55, .025, .025], P.metal, .005);
    }
    // Empty service bay keeps the sample's authored vehicle visible from the street.
    const bay = make("service-bay-lines", 3.8, 1.5);
    for (const x of [-1.55, 1.55]) B(bay, [x, .012, 0], [.075, .015, 6], "#dfc581", 0);
    for (const z of [-3, 3]) B(bay, [0, .012, z], [3.15, .015, .075], "#dfc581", 0);
    const jack = make("floor-jack", -4.5, 3, .65, 1.3);
    B(jack, [0, .15, 0], [.55, .19, 1.2], "#a85545");
    B(jack, [0, .32, -.2], [.21, .16, .65], P.metal).rotation.x = -.2;
    kit.tube(jack, [[0, .23, -.45], [0, .8, -.68], [0, 1.25, -.86]], .025, P.metal, 5);
    wallArt(-1.8, back, "MAMADOU", b.trim, "Entretien · mécanique");
  }

  if (b.type === "salon") {
    for (const side of [-1, 1]) {
      const g = make("styling-station", side * 3.15, -1.65, 2.1, 2.6);
      cabinet(g, 0, -.9, 1.8, b.trim, .45);
      B(g, [0, 1.84, -1.1], [1.5, 1.5, .09], "#ba9970", .09);
      B(g, [0, 1.84, -1.045], [1.33, 1.33, .025], "#a9c4c2", .07);
      C(g, [0, .08, .4], .4, .43, .15, P.metal, 24);
      C(g, [0, .35, .4], .085, .1, .5, "#b4c3b8");
      B(g, [0, .58, .4], [.8, .16, .8], b.trim, .1);
      B(g, [0, .98, .73], [.8, .7, .16], b.trim, .1);
      for (const x of [-.44, .44]) B(g, [x, .82, .4], [.11, .12, .76], P.wood, .045);
      B(g, [0, .25, -.05], [.6, .055, .35], P.metal);
      for (let i = 0; i < 4; i++) {
        C(g, [-.63 + i * .22, 1.09, -.86], .045, .05, .23, [P.coral, P.cream, P.teal, "#c8ac68"][i], 10);
        C(g, [-.63 + i * .22, 1.22, -.86], .031, .031, .04, P.metal, 10);
      }
    }
    bench(-3.15, 2.5, 0, P.coral, 2.1);
    const g = make("salon-reception", 3.25, 2.25, 2, .9);
    cabinet(g, 0, 0, 2, b.trim, .85);
    B(g, [0, 1.17, -.1], [.48, .38, .045], P.metal).rotation.x = -.12;
    wallArt(0, back, "MARIÈME", b.trim, "Tresses · style · quartier");
    plant(left, back + .05);
  }

  if (b.type === "studio") {
    const desk = make("recording-console", -3.05, -2.3, 2.6, 2.2);
    B(desk, [0, .82, 0], [2.6, .13, 1.15], P.wood);
    for (const x of [-1.06, 1.06]) B(desk, [x, .4, 0], [.15, .8, .95], P.metal);
    B(desk, [0, .95, .12], [1.8, .12, .77], P.metal).rotation.x = .12;
    for (let i = 0; i < 10; i++) {
      const x = -.77 + i * .17;
      B(desk, [x, 1.035, .2], [.025, .012, .34], "#849892", .003);
      B(desk, [x, 1.055, .12 + (i % 3) * .09], [.075, .035, .045], P.cream, .008);
      for (const z of [-.12, -.02]) C(desk, [x, 1.05, z], .026, .026, .045, i % 3 ? P.coral : P.teal, 8);
    }
    B(desk, [0, 1.47, -.36], [1.1, .64, .07], P.metal);
    B(desk, [0, 1.47, -.313], [.98, .52, .012], "#6e9b9b");
    for (let i = 0; i < 10; i++) B(desk, [-.4 + i * .09, 1.47, -.3], [.035, .1 + (i % 4) * .09, .008], "#d9bd75", .004);
    chair(desk, 0, .95, Math.PI, b.trim);
    for (const x of [-4.1, -1.9]) {
      const speaker = make("studio-monitor", x, back + .5, .7, .7);
      B(speaker, [0, 1.1, 0], [.68, 1.3, .65], "#293f44", .06);
      for (const y of [.85, 1.43]) {
        C(speaker, [0, y, .335], .19, .19, .025, "#152c31").rotation.x = Math.PI / 2;
        C(speaker, [0, y, .355], .08, .08, .03, "#8e9c92").rotation.x = Math.PI / 2;
      }
    }
    const booth = make("microphone-and-music-stand", 3, -1.3, 1.5, 1.5);
    C(booth, [0, .035, 0], .35, .35, .07, P.metal);
    C(booth, [0, .82, 0], .025, .035, 1.6, P.metal);
    kit.tube(booth, [[0, 1.59, 0], [0, 1.69, .25], [0, 1.69, .52]], .022, P.metal, 6);
    C(booth, [0, 1.7, .51], .065, .065, .26, "#b8bfb2").rotation.x = .35;
    C(booth, [0, 1.7, .7], .12, .12, .015, P.metal).rotation.x = Math.PI / 2;
    const panel = (x: number, z: number) => {
      const g = make("fabric-acoustic-panel", x, z);
      B(g, [0, 1.7, 0], [.85, 1.65, .12], P.wood, .02);
      B(g, [0, 1.7, .075], [.75, 1.55, .06], "#526d70", .03);
      for (let i = 0; i < 7; i++) B(g, [-.3 + i * .1, 1.7, .113], [.022, 1.42, .014], "#677f7b", .004);
    };
    for (const x of [1.8, 3, 4.2]) panel(x, back);
    bench(3, 2.7, 0, b.trim, 2.6);
    wallArt(-2.8, back, "STUDIO MBALAX", b.trim, "Enregistrement · Dakar 221");
    plant(left, 3.9);
  }

  if (b.type === "dance") {
    const drum = (g: THREE.Object3D, x: number, z: number, h: number, color: string) => {
      C(g, [x, h * .42, z], .27, .17, h * .84, color, 16);
      C(g, [x, h * .84, z], .31, .28, .06, P.darkWood);
      C(g, [x, h * .88, z], .29, .29, .035, "#e2cba0");
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        kit.tube(g, [[x + Math.sin(a) * .27, h * .8, z + Math.cos(a) * .27], [x + Math.sin(a) * .17, .11, z + Math.cos(a) * .17]], .012, P.cream, 3);
      }
    };
    const drums = make("sabar-drum-circle", -4.2, -3.1, 3.1, 2.2);
    drum(drums, -.85, 0, 1.1, P.coral); drum(drums, .2, -.4, .9, "#b59153"); drum(drums, .9, .55, .75, P.teal);
    for (const x of [-.75, .5]) {
      C(drums, [x, .43, 1], .26, .26, .1, P.wood);
      for (let i = 0; i < 3; i++) B(drums, [x + Math.sin(i * 2.09) * .17, .21, 1 + Math.cos(i * 2.09) * .17], [.05, .42, .05], P.darkWood);
    }
    const bar = make("practice-mirror-and-barre", 3.9, back + .12, 3.7, .65);
    B(bar, [0, 1.65, -.12], [3.7, 2.5, .09], P.wood);
    B(bar, [0, 1.65, -.06], [3.5, 2.3, .025], "#a5c0b9");
    for (const x of [-1.4, 1.4]) B(bar, [x, .83, .2], [.055, 1.65, .055], P.metal, .015);
    B(bar, [0, 1.18, .2], [3.6, .065, .065], P.wood, .025);
    bench(-4.3, 2.2, Math.PI / 2, b.trim, 3);
    bench(4.7, 2.2, -Math.PI / 2, b.trim, 3);
    const danceFloor = make("dance-floor-inlay", 0, 0);
    for (const x of [-1.9, 1.9]) B(danceFloor, [x, .012, 0], [.035, .014, 7], "#c99460", 0);
    for (const z of [-3.5, 3.5]) B(danceFloor, [0, .012, z], [3.8, .014, .035], "#c99460", 0);
    wallArt(-3.2, back, "SABAR", b.trim, "Le rythme nous rassemble");
    plant(left, 4.6, 1.5); plant(right, 4.6, 1.5);
  }

  return obstacles;
}
