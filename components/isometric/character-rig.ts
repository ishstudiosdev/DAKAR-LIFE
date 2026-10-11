import { Container, Graphics, Text } from "pixi.js";
import type { Player } from "../game-provider";
import { project, type Point } from "@/lib/isometric-world";

export type CharacterPose =
  "idle" | "walk" | "sleep" | "eat" | "wash" | "sit" | "dine";

// Geometry mirrors components/avatar/avatar.tsx (viewBox 100×170) scaled by
// S and anchored at the feet, so the in-world figure is a mini version of the
// Bitmoji built during character creation. Keep the two in sync.
const S = 0.59;
const ax = (x: number) => (x - 50) * S;
const ay = (y: number) => (y - 158) * S;
const COLLAR: Record<string, [string, number]> = {
  streetwear: ["#000000", 0.13],
  boubou: ["#ffffff", 0.19],
  business: ["#000000", 0.27],
  sport: ["#ffffff", 0.13],
};
const BRAIDS = [-27, -24, -21, 21, 24, 27];
const DREADS = [-22, -13, 13, 22];

// A retained rig: geometry is redrawn without recreating containers or text every frame.
export class CharacterRig extends Container {
  private body = new Container();
  private ink = new Graphics();
  private shadow = new Graphics();
  private lastTime = 0;
  private seatedBlend = 0;
  private caption = new Text({
    text: "",
    style: {
      fontFamily: "Arial",
      fontSize: 11,
      fontWeight: "600",
      fill: "#4f4839",
    },
  });
  constructor() {
    super();
    this.addChild(this.shadow, this.body, this.caption);
    this.body.addChild(this.ink);
    this.caption.anchor.set(0.5);
  }
  update(
    p: Point,
    angle: number,
    appearance: Partial<Player>,
    name: string,
    time: number,
    pose: CharacterPose,
    selected = false,
    facing: Point = { x: 0, y: 1 },
  ) {
    const dt = this.lastTime
      ? Math.min(0.1, Math.max(0, time - this.lastTime))
      : 0.05;
    this.lastTime = time;
    const seated = pose === "sit" || pose === "dine",
      eating = pose === "eat" || pose === "dine";
    this.seatedBlend +=
      ((seated ? 1 : 0) - this.seatedBlend) * Math.min(1, dt * 12);
    const q = project(p, angle);
    this.position.set(q.x, q.y);
    this.zIndex = q.y + 1;
    this.caption.text = name;
    this.caption.position.set(0, -108);
    this.shadow.clear();
    for (let i = 3; i > 0; i--)
      this.shadow
        .ellipse(2, 3, 12 + i * 3, 4 + i)
        .fill({ color: "#453a2c", alpha: 0.045 });
    if (selected)
      this.shadow.ellipse(0, 2, 20, 9).stroke({ width: 2, color: "#f5ce67" });
    const f = project(facing, angle),
      back = f.y < 0 && Math.abs(f.y * 2) >= Math.abs(f.x) * 0.7;
    const side = Math.abs(f.x) > Math.abs(f.y) * 1.25,
      sign = f.x < 0 ? -1 : 1;
    const skin = appearance.skinTone || "#9b5e3c",
      hair = appearance.hairColor || "#140c08",
      shirt = appearance.outfitColor || "#2d6a4f",
      outfit = appearance.outfit || "streetwear",
      accessory = appearance.accessory || "none";
    const style = appearance.hairStyle || "short",
      walk = pose === "walk",
      stride = walk ? Math.sin(time * 10) * 6 : 0;
    const bob = walk
      ? -Math.abs(Math.sin(time * 11)) * 2
      : Math.sin(time * 2) * 0.7;
    const g = this.ink;
    g.clear();
    this.body.position.set(0, bob);
    this.body.rotation = walk
      ? Math.sin(time * 10) * 0.025
      : seated
        ? -0.035 * sign
        : 0;
    if (pose === "sleep") {
      const bedAxis = project({ x: 0, y: -1 }, angle);
      this.body.rotation = Math.atan2(bedAxis.y, bedAxis.x) + Math.PI / 2;
      this.body.position.set(0, -24);
      this.zIndex = q.y + 90;
    }
    const build =
      appearance.bodyBuild === "large"
        ? 1.15
        : appearance.bodyBuild === "slim"
          ? 0.88
          : 1;
    this.body.scale.set(
      appearance.height === "tall"
        ? 1.08
        : appearance.height === "short"
          ? 0.92
          : 1,
    );
    const line = (
      x: number,
      y: number,
      tx: number,
      ty: number,
      color: string,
      w: number,
      alpha = 1,
    ) =>
      g
        .moveTo(x, y)
        .lineTo(tx, ty)
        .stroke({ color, width: w, alpha, cap: "round" });
    // Avatar landmarks in rig space.
    const headY = ay(38),
      headRx = 28 * S,
      headRy = 24 * S,
      bodyW = 19 * S * build,
      bodyTop = ay(76),
      bodyBottom = ay(124),
      hipY = ay(122),
      shoulderY = ay(84),
      armX = bodyW + 2.5;

    if (style === "afro") g.circle(0, ay(32), 34 * S).fill(hair);

    // Legs (skin, as on the avatar) with feet.
    const seat = this.seatedBlend;
    if (seat > 0.01) {
      this.body.position.y += 14 * seat;
      for (const x of [ax(41.5), ax(58.5)]) {
        const knee = x + sign * 18 * seat,
          kneeY = hipY + 7 - 7 * seat;
        line(x, hipY, knee, kneeY, skin, 6.5);
        line(knee, kneeY, knee + sign * 2 * seat, -3, skin, 6);
        g.ellipse(knee + sign * 2, -1, 4.7, 2.4).fill(skin);
      }
    } else
      for (const [x, s] of [
        [ax(41.5), 1],
        [ax(58.5), -1],
      ]) {
        const fx = x + s * stride * 0.3,
          fy = -3 + s * stride * 0.5;
        line(x, hipY, fx, fy, skin, 6.5);
        g.ellipse(fx, fy + 2, 4.7, 2.4).fill(skin);
      }

    // Arms sit behind the torso, as in the avatar; the eating arm comes forward.
    const sip = (Math.sin(time * 3.5) + 1) / 2,
      handX = eating ? 6 + sign * 4 : seated ? armX + sign * 8 : armX + 2,
      handY = eating ? -35 - sip * 22 : ay(116) + stride;
    line(
      -armX,
      shoulderY,
      seated ? -armX + sign * 10 : -armX - 2,
      ay(116) - stride,
      skin,
      8,
    );
    if (!eating) line(armX, shoulderY, handX, handY, skin, 8);

    // Torso, outfit details and neck.
    g.roundRect(-3.5, headY + headRy - 4, 7, bodyTop - headY - headRy + 8, 3).fill(
      skin,
    );
    if (outfit === "boubou")
      g.poly([
        -bodyW,
        bodyTop + 10,
        bodyW,
        bodyTop + 10,
        bodyW + 5,
        -9,
        -bodyW - 5,
        -9,
      ]).fill(shirt);
    g.roundRect(-bodyW, bodyTop, bodyW * 2, bodyBottom - bodyTop, 16 * S).fill(
      shirt,
    );
    const [collar, collarAlpha] = COLLAR[outfit] ?? COLLAR.streetwear;
    if (!back)
      g.roundRect(ax(40), bodyTop, 20 * S, 8 * S, 4 * S).fill({
        color: collar,
        alpha: collarAlpha,
      });
    if (outfit === "business" && !back) {
      g.poly([-5, bodyTop, 0, bodyTop + 9, 5, bodyTop]).fill("#fff5df");
      line(0, bodyTop + 5, 0, bodyTop + 19, "#2a1810", 3);
    }
    if (outfit === "sport")
      for (const x of [-bodyW + 2.5, bodyW - 2.5])
        line(x, bodyTop + 4, x, bodyBottom - 4, "#ffffff", 1.6, 0.55);
    if (accessory === "chain" && !back)
      g.moveTo(ax(38), ay(96))
        .quadraticCurveTo(0, ay(104), ax(62), ay(96))
        .stroke({ color: "#ffd34d", width: 1.6, cap: "round" });
    if (eating) line(armX, shoulderY, handX, handY, skin, 8);

    // Head.
    g.ellipse(0, headY, headRx, headRy).fill(skin);
    const shortHair = () =>
      g
        .moveTo(ax(22), ay(30))
        .quadraticCurveTo(0, ay(2), ax(78), ay(30))
        .lineTo(ax(78), ay(20))
        .quadraticCurveTo(0, ay(-6), ax(22), ay(20))
        .closePath()
        .fill(hair);
    const strands = () => {
      const list = style === "braids" ? BRAIDS : style === "dreads" ? DREADS : [];
      const w = style === "dreads" ? 8 * S : 5 * S;
      for (const dx of list)
        g.roundRect(
          ax(50 + dx) - w / 2,
          ay(style === "dreads" ? 28 : 30),
          w,
          38 * S + Math.sin(time * 2 + dx) * 0.8,
          w / 2,
        ).fill(hair);
    };
    if (back) {
      if (style !== "bald")
        g.ellipse(0, headY - 2, headRx, headRy * 0.85).fill(hair);
      strands();
    } else {
      if (style === "short") shortHair();
      strands();
      // Side views slide the face toward the facing direction.
      const shift = side ? sign * 5 : 0;
      const eyes = side ? [sign * 6.5 + shift * 0.4] : [ax(39), ax(61)];
      for (const x of side ? [ax(70) * sign + shift * 0.2] : [ax(30), ax(70)])
        g.circle(x, ay(46), 5 * S).fill({ color: "#ff9a9a", alpha: 0.45 });
      const blink = pose === "sleep" || Math.sin(time * 0.7) > 0.995;
      const eyeRx = (appearance.eyeShape === "almond" ? 7 : 8) * S,
        eyeRy = (appearance.eyeShape === "almond" ? 5 : 8) * S;
      for (const x of eyes) {
        g.ellipse(x, ay(36), eyeRx, blink ? 0.8 : eyeRy).fill("#ffffff");
        if (!blink)
          g.circle(x + (side ? sign * 1.2 : 0), ay(36), 3.2 * S).fill("#2a1810");
        g.moveTo(x - 4, ay(25))
          .quadraticCurveTo(x, ay(22), x + 4, ay(25))
          .stroke({ color: hair, width: 2.4 * S * 1.4, cap: "round" });
      }
      g.circle(shift * 1.4, ay(44), 1.6 * S).fill({
        color: "#000000",
        alpha: 0.13,
      });
      g.moveTo(ax(43) + shift, ay(50))
        .quadraticCurveTo(shift, ay(55), ax(57) + shift, ay(50))
        .stroke({ color: "#2a1810", width: 2.2 * S * 1.3, cap: "round" });
      if (accessory === "glasses") {
        for (const x of eyes)
          g.circle(x, ay(36), 9 * S).stroke({ color: "#2a1810", width: 1.3 });
        if (!side) line(ax(48), ay(36), ax(52), ay(36), "#2a1810", 1.3);
      }
    }
    if (accessory === "earrings")
      for (const x of side ? [-sign * ax(77)] : [ax(23), ax(77)])
        g.circle(x, ay(42), 2.4 * S).fill("#ffd34d");
    if (accessory === "cap") {
      g.moveTo(ax(18), ay(24))
        .quadraticCurveTo(0, ay(-2), ax(82), ay(24))
        .lineTo(ax(82), ay(16))
        .quadraticCurveTo(0, ay(-10), ax(18), ay(16))
        .closePath()
        .fill("#2a1810");
      if (side) g.roundRect(sign > 0 ? 6 : -20, ay(22), 14, 3, 1.5).fill("#2a1810");
    }
    if (eating) {
      g.roundRect(handX - 4, handY - 7, 10, 11, 2).fill("#e8bd6a");
      g.ellipse(handX + 1, handY - 7, 5, 2).fill("#765342");
      g.ellipse(handX + 7, handY - 2, 3, 3).stroke({
        color: "#e8bd6a",
        width: 2,
      });
    }
    if (pose === "wash")
      for (let i = 0; i < 12; i++) {
        const y = -100 + ((time * 70 + i * 13) % 100);
        line(-20 + i * 3, y, -21 + i * 3, y + 7, "#8dd6de", 2);
      }
    if (pose === "sleep") {
      this.caption.text = "z z z";
      this.caption.position.set(4, -35 - Math.sin(time * 2) * 3);
    }
  }
}
