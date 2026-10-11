import { Container, Graphics, Text } from "pixi.js";
import type { Player } from "../game-provider";
import { project, type Point } from "@/lib/isometric-world";

export type CharacterPose =
  "idle" | "walk" | "sleep" | "eat" | "wash" | "sit" | "dine";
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
    this.caption.position.set(0, -96);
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
      hair = appearance.hairColor || "#24150f",
      shirt = appearance.outfitColor || "#4a8470";
    const style = appearance.hairStyle || "short",
      walk = pose === "walk",
      stride = walk ? Math.sin(time * 10) * 7 : 0;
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
    const width =
      appearance.bodyBuild === "large"
        ? 15
        : appearance.bodyBuild === "slim"
          ? 10
          : 12;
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
    const seat = this.seatedBlend;
    if (seat > 0.01) {
      this.body.position.y += 14 * seat;
      for (const x of [-7, 7]) {
        const knee = x + sign * 18 * seat,
          kneeY = -14 - 7 * seat;
        line(x, -24, knee, kneeY, "#3b5262", 8);
        line(knee, kneeY, knee + sign * 2 * seat, -3, "#3b5262", 7);
        g.roundRect(knee - 4, -4, 12, 5, 2).fill("#f7eedb");
      }
    } else {
      line(-7, -24, -8 - stride * 0.3, -5 + stride, "#3b5262", 8);
      line(7, -24, 8 + stride * 0.3, -5 - stride, "#3b5262", 8);
      g.roundRect(-13 - stride * 0.3, -6 + stride, 12, 5, 2).fill("#f7eedb");
      g.roundRect(4 + stride * 0.3, -6 - stride, 12, 5, 2).fill("#f7eedb");
    }
    line(
      -width - 2,
      -46,
      seated ? -width + sign * 12 : -width - 3,
      -24 - stride,
      skin,
      7,
    );
    g.roundRect(-width, -50, width * 2, 29, 8).fill(shirt);
    g.roundRect(-width, -47, 4, 22, 2).fill({ color: "#253b33", alpha: 0.12 });
    line(-width + 4, -48, width - 4, -48, "#fff4d4", 1, 0.3);
    if (appearance.outfit === "boubou")
      g.poly([-width, -40, width, -40, width + 5, -15, -width - 5, -15]).fill(
        shirt,
      );
    if (appearance.outfit === "business") {
      g.poly([-8, -50, 0, -39, 8, -50]).fill("#fff5df");
      line(0, -46, 0, -30, "#ba7953", 3);
    }
    const sip = (Math.sin(time * 3.5) + 1) / 2,
      handX = eating ? 6 + sign * 4 : seated ? width + sign * 8 : width + 3,
      handY = eating ? -35 - sip * 22 : -24 + stride;
    line(width + 2, -45, handX, handY, skin, 7);
    g.roundRect(-5, -58, 10, 12, 4).fill(skin);
    if (style === "afro") g.ellipse(0, -73, 21, 22).fill(hair);
    const faceWidth =
      appearance.faceShape === "round"
        ? 18
        : appearance.faceShape === "square"
          ? 17
          : 16;
    g.roundRect(
      -faceWidth,
      -87,
      faceWidth * 2,
      34,
      appearance.faceShape === "square" ? 9 : 15,
    ).fill(skin);
    g.circle(-faceWidth, -69, 4).fill(skin);
    g.circle(faceWidth, -69, 4).fill(skin);
    if (back) {
      if (style !== "bald")
        g.roundRect(-faceWidth, -88, faceWidth * 2, 31, 12).fill(hair);
    } else {
      const eyes = side ? [sign * 7] : [-7, 7];
      for (const x of eyes) {
        const blink = pose === "sleep" || Math.sin(time * 0.7) > 0.995;
        g.ellipse(
          x,
          -72,
          4.7,
          blink ? 1 : appearance.eyeShape === "almond" ? 3.5 : 5,
        ).fill("#fff8ea");
        if (!blink) {
          g.ellipse(x + sign * 0.5, -71.5, 2, 2.9).fill("#382619");
          g.circle(x + sign * 0.5 - 0.5, -73, 0.85).fill("#fff9ec");
        }
        line(x - 4, -80, x + 3, -81, hair, 2);
      }
      const nose = side ? sign * 16 : 1;
      g.moveTo(nose, -72)
        .lineTo(nose + sign * 3, -66)
        .lineTo(nose - 1, -65)
        .stroke({ color: "#774632", alpha: 0.6, width: 1.5 });
      g.moveTo(side ? sign * 5 : -5, -60)
        .quadraticCurveTo(side ? sign * 8 : 0, -56, side ? sign * 11 : 5, -60)
        .stroke({ color: "#69392d", width: 1.8 });
      if (style !== "bald") g.ellipse(-2, -87, 17, 7).fill(hair);
      if (appearance.accessory === "glasses")
        for (const x of eyes)
          g.circle(x, -72, 6).stroke({ color: hair, width: 1.5 });
    }
    if (style === "braids" || style === "dreads")
      for (const x of [-17, -13, 13, 17])
        line(
          x,
          -82,
          x,
          -51 + Math.sin(time * 2 + x) * 2,
          hair,
          style === "dreads" ? 5 : 3,
        );
    if (appearance.accessory === "cap") {
      g.ellipse(0, -88, 18, 8).fill("#cc9354");
      g.roundRect(side ? sign * 10 : -18, -88, 24, 4, 2).fill("#916135");
    }
    if (appearance.accessory === "earrings") {
      g.circle(-18, -66, 2.5).fill("#f0c660");
      g.circle(18, -66, 2.5).fill("#f0c660");
    }
    if (appearance.accessory === "chain")
      g.moveTo(-8, -47)
        .quadraticCurveTo(0, -36, 8, -47)
        .stroke({ color: "#edc760", width: 2 });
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
