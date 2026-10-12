import { Container, Graphics } from "pixi.js";
import { project, type Point, type Footprint } from "@/lib/isometric-world";
import { footprint, type FurniturePlacement } from "@/lib/home-layout";
import type { HomeTheme, WindowView } from "@/lib/home-theme";

// Retained, code-native artwork. Rebuilt only with the room/camera, never per frame.
type Plane = (u: number, v: number) => Point;
function patch(
  g: Graphics,
  plane: Plane,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha = 1,
) {
  const points = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ].map(([u, v]) => plane(u, v));
  g.poly(points.flatMap((p) => [p.x, p.y])).fill({ color, alpha });
}
function line(
  g: Graphics,
  plane: Plane,
  x: number,
  y: number,
  tx: number,
  ty: number,
  color: string,
  width = 1,
  alpha = 1,
) {
  const a = plane(x, y),
    b = plane(tx, ty);
  g.moveTo(a.x, a.y)
    .lineTo(b.x, b.y)
    .stroke({ color, width, alpha, cap: "round" });
}
function diamond(
  g: Graphics,
  plane: Plane,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  g.poly(
    [
      [x, y - size],
      [x + size, y],
      [x, y + size],
      [x - size, y],
    ].flatMap(([u, v]) => {
      const p = plane(u, v);
      return [p.x, p.y];
    }),
  ).fill(color);
}
export function roomFloorArt(layer: Container, angle: number, theme: HomeTheme) {
  const g = new Graphics();
  layer.addChild(g);
  const plane: Plane = (x, y) => project({ x, y }, angle);
  const c = theme.floorColors;
  if (theme.floor === "cement") {
    // Poured cement: uneven grey patches, trowel arcs and a few hairline cracks.
    for (let x = 0; x < 10; x++)
      for (let y = 0; y < 10; y++)
        patch(g, plane, x, y, 1, 1, c[(x * 3 + y * 7) % c.length]);
    for (let x = 0; x < 10; x++)
      for (let y = 0; y < 10; y++) {
        if ((x * 5 + y * 3) % 7 === 0)
          line(g, plane, x + 0.2, y + 0.7, x + 0.75, y + 0.25, "#8f8a80", 0.6, 0.35);
        if ((x * 11 + y * 13) % 5 === 0)
          diamond(g, plane, x + 0.5, y + 0.5, 0.04, "#9c978d");
      }
    line(g, plane, 6.2, 2.1, 6.8, 2.9, "#8a857b", 0.7, 0.4);
    line(g, plane, 6.8, 2.9, 7.0, 3.8, "#8a857b", 0.7, 0.4);
  } else if (theme.floor === "tiles") {
    for (let x = 0; x < 10; x++)
      for (let y = 0; y < 10; y++) patch(g, plane, x, y, 1, 1, c[(x + y) % 2]);
    for (let i = 0; i <= 10; i++) {
      line(g, plane, i, 0, i, 10, theme.grout, 1.1, 0.9);
      line(g, plane, 0, i, 10, i, theme.grout, 1.1, 0.9);
    }
  } else if (theme.floor === "planks") {
    // Planks run along x, three per tile row, with staggered butt joints.
    const W = 1 / 3;
    for (let k = 0; k < 30; k++) {
      const y = k * W,
        offset = (k * 0.83) % 2.5;
      for (let i = 0, x = -offset; x < 10; i++, x += 2.5) {
        const x0 = Math.max(0, x),
          x1 = Math.min(10, x + 2.5);
        patch(g, plane, x0, y, x1 - x0, W, c[(k + i) % c.length]);
        if (x > 0) line(g, plane, x, y, x, y + W, theme.grout, 0.9, 0.6);
        // Grain.
        line(g, plane, x0 + 0.2, y + W * 0.45, x1 - 0.3, y + W * 0.5, "#7a5233", 0.5, 0.2);
      }
      line(g, plane, 0, y, 10, y, theme.grout, 0.8, 0.55);
    }
  } else {
    // Marble: large 2×2 slabs with soft grey veining.
    for (let x = 0; x < 10; x += 2)
      for (let y = 0; y < 10; y += 2) {
        patch(g, plane, x, y, 2, 2, c[(x / 2 + y / 2) % 2]);
        const s = x * 3 + y * 5;
        const vein = [
          [x + 0.2, y + 0.3 + (s % 5) * 0.2],
          [x + 0.8, y + 0.9 + (s % 3) * 0.15],
          [x + 1.3, y + 0.7 + (s % 4) * 0.2],
          [x + 1.85, y + 1.5],
        ];
        for (let i = 1; i < vein.length; i++)
          line(g, plane, vein[i - 1][0], vein[i - 1][1], vein[i][0], vein[i][1], "#b4ada1", 0.8, 0.45);
      }
    for (let i = 0; i <= 10; i += 2) {
      line(g, plane, i, 0, i, 10, theme.grout, 1, 0.8);
      line(g, plane, 0, i, 10, i, theme.grout, 1, 0.8);
    }
  }
  if (theme.mat === "natte") {
    // Woven straw natte with coloured border stripes.
    patch(g, plane, 3.02, 3.08, 3.05, 4.05, "#72523a", 0.12);
    patch(g, plane, 3, 3, 3, 4, "#d8bf86");
    for (let i = 0; i < 20; i++)
      line(g, plane, 3.05, 3.1 + i * 0.19, 5.95, 3.1 + i * 0.19, i % 2 ? "#c2a46a" : "#e6cf98", 1.3, 0.8);
    for (const y of [3.25, 6.75]) {
      line(g, plane, 3.05, y, 5.95, y, "#b8433a", 2.2);
      line(g, plane, 3.05, y + 0.12, 5.95, y + 0.12, "#3e7a5c", 1.6);
    }
  } else {
    patch(g, plane, 3.02, 3.08, 3.05, 4.05, "#72523a", 0.15);
    patch(g, plane, 3, 3, 3, 4, "#8c4837");
    patch(g, plane, 3.08, 3.08, 2.84, 3.84, "#dfb778");
    patch(g, plane, 3.18, 3.18, 2.64, 3.64, "#b96d4e");
    for (let i = 0; i < 18; i++) {
      line(g, plane, 3.2, 3.24 + i * 0.2, 5.8, 3.24 + i * 0.2, "#efc893", 0.8, 0.18);
      line(g, plane, 3.08 + i * 0.16, 2.9, 3.08 + i * 0.16, 3, "#d6b47c", 1.2);
      line(g, plane, 3.08 + i * 0.16, 7, 3.08 + i * 0.16, 7.12, "#d6b47c", 1.2);
    }
    for (let y = 3.65; y < 6.8; y += 0.9) {
      diamond(g, plane, 4.5, y, 0.34, "#eed1a0");
      diamond(g, plane, 4.5, y, 0.19, "#557c73");
      diamond(g, plane, 3.5, y, 0.09, "#ebc99b");
      diamond(g, plane, 5.5, y, 0.09, "#ebc99b");
    }
  }
  // Doormat inside the front door.
  patch(g, plane, 4.55, 9.15, 1.1, 0.7, "#6d4f35");
  patch(g, plane, 4.62, 9.22, 0.96, 0.56, "#a37a4f");
  for (let i = 0; i < 5; i++)
    line(g, plane, 4.66, 9.3 + i * 0.1, 5.54, 9.3 + i * 0.1, "#c9a06c", 1, 0.7);
}
export function wallArt(
  layer: Container,
  angle: number,
  wall: Footprint,
  theme: HomeTheme,
  view: WindowView,
) {
  const g = new Graphics();
  layer.addChild(g);
  const alongX = wall.w > wall.d;
  const plane: Plane = (u, v) => {
    const p = project(
      alongX ? { x: u, y: wall.y + 0.075 } : { x: wall.x + 0.075, y: u },
      angle,
    );
    return { x: p.x, y: p.y - v };
  };
  if (theme.wainscot) {
    patch(g, plane, 0.15, 0, 9.7, 38, theme.wainscot);
    line(g, plane, 0.15, 38, 9.85, 38, theme.skirting, 2.4);
    for (let u = 0.9; u < 9.6; u += 1.6) patch(g, plane, u, 12, 1.1, 20, "#ffffff", 0.12);
  }
  // Skirting, cornice and fine plaster lines share the actual wall projection.
  patch(g, plane, 0.15, 0, 9.7, 7, theme.skirting);
  line(g, plane, 0.15, 8, 9.85, 8, "#f7e8c9", 1.6);
  line(g, plane, 0.15, 95, 9.85, 95, "#fff0d3", 2);
  const windowWall = alongX ? wall.y < 1 : wall.x > 9;
  const doorWall = alongX && wall.y > 9;
  if (windowWall) {
    patch(g, plane, 3.4, 27, 2.9, 61, "#94714e");
    patch(g, plane, 3.52, 30, 2.66, 55, "#dce5d5");
    // The view out: your own district.
    patch(g, plane, 3.65, 34, 2.4, 47, view.sky[0]);
    patch(g, plane, 3.65, 34, 2.4, 22, view.sky[1]);
    if (view.stars)
      for (const [su, sv] of [[3.85, 76], [4.3, 70], [4.7, 78], [5.3, 72], [5.8, 77], [4.05, 66], [5.55, 64]])
        patch(g, plane, su, sv, 0.04, 1.4, "#fff6d8");
    if (view.sea) {
      patch(g, plane, 3.65, 44, 2.4, 6, "#5fa8c4");
      line(g, plane, 3.8, 47, 4.5, 47, "#d8eef2", 1, 0.7);
      line(g, plane, 5.0, 45.5, 5.8, 45.5, "#d8eef2", 1, 0.7);
    }
    view.buildings.slice(0, 6).forEach((color, i) => {
      const h = 7 + ((i * 7) % 5) * 3;
      patch(g, plane, 3.7 + i * 0.39, 37, 0.34, h, color);
      patch(g, plane, 3.75 + i * 0.39, 37 + h - 3, 0.08, 1.6, "#fff3c4", 0.8);
    });
    patch(g, plane, 3.65, 34, 2.4, 4, view.ground);
    if (view.palms) {
      line(g, plane, 5.6, 37, 5.66, 52, "#7a5a3a", 2);
      for (const [du, dv] of [[-0.25, -4], [0.25, -4], [-0.18, 2], [0.2, 2]] as const)
        line(g, plane, 5.66, 52, 5.66 + du, 52 + dv, "#4f7d4a", 2.2);
    }
    line(g, plane, 4.85, 34, 4.85, 81, "#fff2d5", 2.6);
    line(g, plane, 3.65, 57, 6.05, 57, "#fff2d5", 2.4);
    line(g, plane, 3.55, 31, 6.18, 31, "#eddbb6", 4);
    line(g, plane, 3.1, 91, 6.6, 91, "#826448", 3);
    for (const x of [3.17, 5.85]) {
      patch(g, plane, x, 26, 0.65, 62, "#728e7a");
      for (let i = 0; i < 5; i++)
        line(g, plane, x + i * 0.13, 28, x + i * 0.13, 86, i % 2 ? "#a6b5a0" : "#4f7464", 1.5, 0.65);
      patch(g, plane, x, 48, 0.65, 3, "#d8b36f");
    }
  } else if (doorWall) {
    // Coat hooks with a bag, and a wall calendar beside the door.
    line(g, plane, 6.6, 64, 7.6, 64, "#6d4f35", 2.2);
    patch(g, plane, 6.9, 46, 0.45, 16, "#b8433a");
    line(g, plane, 7.0, 62, 7.25, 64, "#6d4f35", 1.2);
    patch(g, plane, 2.4, 44, 0.9, 26, "#fffaf0");
    patch(g, plane, 2.4, 64, 0.9, 6, "#c0392b");
    for (let r = 0; r < 4; r++)
      line(g, plane, 2.5, 50 + r * 3.5, 3.2, 50 + r * 3.5, "#9c9488", 0.7, 0.8);
  } else {
    // Shelf above the bed: books and a radio.
    patch(g, plane, 0.9, 60, 2.1, 2.2, "#7a5233");
    ["#b8433a", "#3e7a5c", "#d6a341", "#2f5d8a", "#8c5a8c"].forEach((color, i) =>
      patch(g, plane, 1.0 + i * 0.16, 62.2, 0.13, 7 + (i % 3) * 1.5, color),
    );
    patch(g, plane, 2.0, 62.2, 0.85, 7, "#3b3530");
    const speaker = plane(2.25, 65.5);
    g.circle(speaker.x, speaker.y, 2.2).fill("#9c948a");
    line(g, plane, 2.6, 69.2, 2.75, 74, "#3b3530", 0.8);
    // Wall clock.
    const clock = plane(8.4, 72);
    g.circle(clock.x, clock.y, 6).fill("#fffaf0").stroke({ color: "#6d4f35", width: 1.4 });
    g.moveTo(clock.x, clock.y).lineTo(clock.x, clock.y - 4).stroke({ color: "#2a1810", width: 1 });
    g.moveTo(clock.x, clock.y).lineTo(clock.x + 3, clock.y + 1).stroke({ color: "#2a1810", width: 1 });
    if (theme.tv) {
      // Flat-screen TV on the wall.
      patch(g, plane, 3.9, 38, 2.4, 26, "#1f2326");
      patch(g, plane, 4.0, 40, 2.2, 22, "#2f3a44");
      patch(g, plane, 4.0, 52, 0.9, 10, "#ffffff", 0.06);
      patch(g, plane, 4.9, 34, 0.6, 3, "#1f2326");
    } else {
      // Two original geometric prints: a sun over the ocean and woven diamonds.
      for (let i = 0; i < 2; i++) {
        const x = 3.7 + i * 1.55;
        patch(g, plane, x - 0.06, 32, 1.36, 49, "#9c7a56", 0.35);
        patch(g, plane, x, 34, 1.2, 47, "#76543d");
        patch(g, plane, x + 0.1, 38, 1, 39, "#f0d9ae");
        if (i === 0) {
          patch(g, plane, x + 0.15, 40, 0.9, 12, "#668e87");
          patch(g, plane, x + 0.15, 52, 0.9, 4, "#97b1a0");
          const p = plane(x + 0.62, 65);
          g.ellipse(p.x, p.y, 6, 7).fill("#cb8551");
        } else {
          for (let k = 0; k < 3; k++) {
            const center = plane(x + 0.6, 46 + k * 10);
            g.poly([
              center.x,
              center.y - 5,
              center.x + 6,
              center.y,
              center.x,
              center.y + 5,
              center.x - 6,
              center.y,
            ]).fill(k % 2 ? "#c58751" : "#688572");
          }
        }
      }
    }
  }
}
/**
 * The front door on the y = 10 wall at x ≈ 5. Drawn on its own so it stays
 * visible (and faded) when the camera cuts that wall away.
 */
export function doorArt(layer: Container, angle: number, theme: HomeTheme, front: boolean) {
  const g = new Graphics();
  layer.addChild(g);
  const plane: Plane = (u, v) => {
    const p = project({ x: u, y: 9.93 }, angle);
    return { x: p.x, y: p.y - v };
  };
  patch(g, plane, 4.35, 0, 0.12, 84, "#f3e6cc");
  patch(g, plane, 5.63, 0, 0.12, 84, "#f3e6cc");
  patch(g, plane, 4.35, 78, 1.4, 6, "#f3e6cc");
  patch(g, plane, 4.47, 0, 1.16, 78, theme.door);
  patch(g, plane, 4.6, 44, 0.9, 28, "#ffffff", 0.1);
  patch(g, plane, 4.6, 8, 0.9, 30, "#ffffff", 0.1);
  const knob = plane(5.48, 38);
  g.circle(knob.x, knob.y, 2).fill("#e8c66d");
  g.alpha = front ? 0.55 : 1;
  g.zIndex = project({ x: 5, y: 9.95 }, angle).y;
  return g;
}
export function contactShadow(
  layer: Container,
  angle: number,
  rect: Footprint,
) {
  const g = new Graphics();
  layer.addChild(g);
  const plane: Plane = (x, y) => project({ x, y }, angle);
  for (let i = 3; i > 0; i--)
    patch(
      g,
      plane,
      rect.x - 0.035 * i,
      rect.y + 0.03 * i,
      rect.w + 0.07 * i,
      rect.d + 0.07 * i,
      "#594735",
      0.035,
    );
}
export function bedLinen(layer: Container, angle: number) {
  const g = new Graphics();
  layer.addChild(g);
  const plane: Plane = (x, y) => {
    const p = project({ x, y }, angle);
    return { x: p.x, y: p.y - 21 };
  };
  // Surface decoration must clear every separately sorted bed mesh at all angles.
  g.zIndex =
    Math.max(
      ...[
        { x: 0.4, y: 0.5 },
        { x: 2.4, y: 0.5 },
        { x: 2.4, y: 3.5 },
        { x: 0.4, y: 3.5 },
      ].map((p) => project(p, angle).y),
    ) + 0.1;
  patch(g, plane, 0.52, 2.65, 1.76, 0.52, "#d9b778");
  for (let x = 0.6; x < 2.2; x += 0.16)
    line(g, plane, x, 2.66, x, 3.16, "#f4dbab", 1);
  line(g, plane, 0.55, 1.6, 2.24, 1.6, "#b1cab0", 2);
  line(g, plane, 0.6, 1.7, 0.6, 2.57, "#b1cab0", 1, 0.7);
}
export function sofaTextiles(
  layer: Container,
  angle: number,
  item: FurniturePlacement,
) {
  const g = new Graphics();
  layer.addChild(g);
  // Canonical 2x3 footprint; matches the existing rotated backrest.
  const local = (u: number, v: number): Point => {
    switch (item.rotation % 4) {
      case 1:
        return { x: item.x + v, y: item.y + 2 - u };
      case 2:
        return { x: item.x + 2 - u, y: item.y + 3 - v };
      case 3:
        return { x: item.x + 3 - v, y: item.y + u };
      default:
        return { x: item.x + u, y: item.y + v };
    }
  };
  const plane: Plane = (u, v) => {
    const p = project(local(u, v), angle);
    return { x: p.x, y: p.y - 23 };
  };
  // Separate seat pads, piping and a striped throw retain a warm fabric palette.
  for (const x of [0.32, 1.03]) {
    patch(g, plane, x, 0.4, 0.65, 2.18, "#edbc7c");
    line(g, plane, x, 0.43, x + 0.65, 0.43, "#ffe0a7", 1.1);
    line(g, plane, x + 0.65, 0.43, x + 0.65, 2.55, "#ae784b", 0.85, 0.6);
  }
  patch(g, plane, 0.35, 1.9, 0.54, 0.76, "#698a7b");
  for (let i = 0; i < 5; i++)
    line(
      g,
      plane,
      0.37,
      1.96 + i * 0.14,
      0.86,
      1.96 + i * 0.14,
      "#d9d2a4",
      1.2,
    );
  // Cushions are shallow upholstered forms rather than another solid block.
  for (const [u, color] of [
    [0.57, "#557f75"],
    [1.43, "#b76d50"],
  ] as const) {
    const p = project(local(u, 0.58), angle);
    g.roundRect(p.x - 11, p.y - 42, 22, 20, 5).fill({
      color: "#7b4f34",
      alpha: 0.22,
    });
    g.roundRect(p.x - 12, p.y - 44, 22, 19, 5)
      .fill(color)
      .stroke({ color: "#f2d2a0", width: 0.8, alpha: 0.55 });
    g.poly([
      p.x - 2,
      p.y - 41,
      p.x + 4,
      p.y - 35,
      p.x - 2,
      p.y - 29,
      p.x - 8,
      p.y - 35,
    ]).stroke({ color: "#e6c797", width: 1.1 });
  }
}
export function tableFinish(
  layer: Container,
  angle: number,
  item: FurniturePlacement,
) {
  const r = footprint(item),
    g = new Graphics();
  layer.addChild(g);
  const plane: Plane = (x, y) => {
    const p = project({ x, y }, angle);
    return { x: p.x, y: p.y - 31.5 };
  };
  for (let i = 0; i < 7; i++) {
    const y = r.y + 0.22 + i * 0.24;
    line(g, plane, r.x + 0.18, y, r.x + r.w - 0.18, y, "#a1774c", 0.8, 0.4);
  }
  patch(g, plane, r.x + 0.65, r.y + 0.1, 0.6, r.d - 0.2, "#69867a");
  for (let i = 0; i < 6; i++)
    line(
      g,
      plane,
      r.x + 0.69,
      r.y + 0.2 + i * 0.3,
      r.x + 1.2,
      r.y + 0.2 + i * 0.3,
      "#cfd2ac",
      0.8,
      0.8,
    );
  const p = plane(r.x + 1.55, r.y + 0.35);
  g.ellipse(p.x, p.y - 2, 6, 3).fill("#744d35");
  g.roundRect(p.x - 5, p.y - 12, 10, 10, 2).fill("#d4a064");
  g.ellipse(p.x, p.y - 12, 5, 2.5).fill("#eee0ba");
  g.ellipse(p.x, p.y - 13, 3, 1.5).fill("#71513c");
}
