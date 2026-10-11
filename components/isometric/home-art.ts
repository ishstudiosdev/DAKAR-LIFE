import { Container, Graphics } from "pixi.js";
import { project, type Point, type Footprint } from "@/lib/isometric-world";
import { footprint, type FurniturePlacement } from "@/lib/home-layout";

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
export function roomFloorArt(layer: Container, angle: number) {
  const g = new Graphics();
  layer.addChild(g);
  const plane: Plane = (x, y) => project({ x, y }, angle);
  // Fine grout and restrained stone variation give the floor scale without noise textures.
  for (let i = 0; i <= 10; i++) {
    line(g, plane, i, 0, i, 10, "#fff3d5", 0.7, 0.26);
    line(g, plane, 0, i, 10, i, "#fff3d5", 0.7, 0.26);
  }
  for (let x = 0; x < 10; x++)
    for (let y = 0; y < 10; y++) {
      if ((x * 7 + y * 3) % 4 === 0)
        line(
          g,
          plane,
          x + 0.22,
          y + 0.38,
          x + 0.55,
          y + 0.38,
          "#967a58",
          0.65,
          0.14,
        );
    }
  patch(g, plane, 3.02, 3.08, 3.05, 4.05, "#72523a", 0.15);
  patch(g, plane, 3, 3, 3, 4, "#8c4837");
  patch(g, plane, 3.08, 3.08, 2.84, 3.84, "#dfb778");
  patch(g, plane, 3.18, 3.18, 2.64, 3.64, "#b96d4e");
  for (let i = 0; i < 18; i++) {
    line(
      g,
      plane,
      3.2,
      3.24 + i * 0.2,
      5.8,
      3.24 + i * 0.2,
      "#efc893",
      0.8,
      0.18,
    );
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
export function wallArt(layer: Container, angle: number, wall: Footprint) {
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
  // Skirting, cornice and fine plaster lines share the actual wall projection.
  patch(g, plane, 0.15, 0, 9.7, 7, "#aa8d69");
  line(g, plane, 0.15, 8, 9.85, 8, "#f7e8c9", 1.6);
  line(g, plane, 0.15, 95, 9.85, 95, "#fff0d3", 2);
  const windowWall = alongX ? wall.y < 1 : wall.x > 9;
  if (windowWall) {
    patch(g, plane, 3.4, 27, 2.9, 61, "#94714e");
    patch(g, plane, 3.52, 30, 2.66, 55, "#dce5d5");
    patch(g, plane, 3.65, 34, 2.4, 47, "#a2c9c3");
    patch(g, plane, 3.65, 34, 2.4, 16, "#e2c49a");
    for (let i = 0; i < 6; i++)
      patch(
        g,
        plane,
        3.7 + i * 0.39,
        35,
        0.3,
        8 + (i % 3) * 4,
        i % 2 ? "#bf9e79" : "#d8b188",
      );
    line(g, plane, 4.85, 34, 4.85, 81, "#fff2d5", 2.6);
    line(g, plane, 3.65, 57, 6.05, 57, "#fff2d5", 2.4);
    line(g, plane, 3.55, 31, 6.18, 31, "#eddbb6", 4);
    line(g, plane, 3.1, 91, 6.6, 91, "#826448", 3);
    for (const x of [3.17, 5.85]) {
      patch(g, plane, x, 26, 0.65, 62, "#728e7a");
      for (let i = 0; i < 5; i++)
        line(
          g,
          plane,
          x + i * 0.13,
          28,
          x + i * 0.13,
          86,
          i % 2 ? "#a6b5a0" : "#4f7464",
          1.5,
          0.65,
        );
      patch(g, plane, x, 48, 0.65, 3, "#d8b36f");
    }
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
